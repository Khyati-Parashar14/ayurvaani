<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { apiRequest } from '$lib/api';
  import { supabase } from '$lib/supabase';
  import {
    VoiceIntakeController,
    isSpeechSupported,
    type VoiceCommandAction,
    type VoiceLanguage,
  } from '$lib/voice/speechController';
  import {
    Mic,
    MicOff,
    Volume2,
    Copy,
    Check,
    Sparkles,
    Upload,
    FileText,
    ArrowRight,
    ArrowLeft,
    CheckCircle2,
    Languages,
    ShieldCheck,
    History,
    Building2,
    UserCheck,
  } from 'lucide-svelte';

  const WIZARD_STEPS = [
    { id: 1, en: 'Language', hi: 'भाषा' },
    { id: 2, en: 'Login', hi: 'लॉगिन' },
    { id: 3, en: 'Profile', hi: 'प्रोफ़ाइल' },
    { id: 4, en: 'Interview', hi: 'लक्षण' },
    { id: 5, en: 'Documents', hi: 'दस्तावेज़' },
    { id: 6, en: 'Summary', hi: 'सारांश' },
    { id: 7, en: 'Done', hi: 'पूर्ण' },
  ] as const;

  const INTERVIEW_QUESTIONS = [
    {
      key: 'chief_complaint',
      titleEn: 'Chief Complaint',
      titleHi: 'मुख्य समस्या',
      questionEn: 'What is the main health concern or symptom bringing you in today?',
      questionHi: 'आज आपकी मुख्य स्वास्थ्य समस्या या लक्षण क्या है?',
      placeholderEn: 'e.g., Persistent fever and sore throat since yesterday',
      placeholderHi: 'जैसे: कल से लगातार बुखार और गले में खराश',
    },
    {
      key: 'symptoms_text',
      titleEn: 'Detailed Symptoms',
      titleHi: 'विस्तृत लक्षण',
      questionEn:
        'Please describe all your symptoms in detail, including any triggers or discomfort.',
      questionHi: 'कृपया अपने सभी लक्षणों का विस्तार से वर्णन करें।',
      placeholderEn: 'e.g., Mild chills, body ache, dry cough at night',
      placeholderHi: 'जैसे: हल्की ठंड, बदन दर्द, रात में सूखी खांसी',
    },
    {
      key: 'symptom_duration',
      titleEn: 'Duration & Severity',
      titleHi: 'अवधि और गंभीरता',
      questionEn: 'How long have you had these symptoms, and how severe are they?',
      questionHi: 'ये लक्षण कब से हैं और इनकी गंभीरता कितनी है?',
      placeholderEn: 'e.g., 3 days',
      placeholderHi: 'जैसे: 3 दिन से',
    },
    {
      key: 'additional_notes',
      titleEn: 'Additional Context',
      titleHi: 'अतिरिक्त जानकारी',
      questionEn:
        'Have you taken any home remedies or medicines, or noticed anything else important?',
      questionHi:
        'क्या आपने कोई दवा या घरेलू उपाय लिया है, या कुछ और बताना चाहते हैं?',
      placeholderEn: 'e.g., Took paracetamol 500mg last night',
      placeholderHi: 'जैसे: कल रात पेरासिटामोल 500mg ली थी',
    },
  ] as const;

  const QUICK_CHIPS = {
    'en-IN': ['Fever', 'Cough & Cold', 'Headache', 'Body Ache', 'Stomach Pain', 'Fatigue'],
    'hi-IN': ['बुखार', 'खांसी-जुकाम', 'सिरदर्द', 'बदन दर्द', 'पेट दर्द', 'कमजोरी'],
  } as const;

  let loading = $state(true);
  let errorMsg = $state('');
  let successMsg = $state('');

  // 7-step Kiosk Wizard state (Step 1 = Login/Register, Step 2 = Language, ...)
  let wizardStep = $state(1);
  let authenticated = $state(false);
  let authMode = $state<'choose' | 'new' | 'returning'>('choose');
  let regName = $state('');
  let regPhone = $state('');
  let authEmail = $state('');
  let authPassword = $state('');
  let authLoading = $state(false);

  let voiceLang = $state<VoiceLanguage>('en-IN');
  let consentGiven = $state(true);
  let showHistory = $state(false);

  // Profile state
  let profile = $state({
    full_name: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    medical_history: '',
    allergies: '',
    current_medications: '',
  });
  let savingProfile = $state(false);

  // Interview state
  let questionIndex = $state(0);
  let answers = $state<Record<string, string>>({
    chief_complaint: '',
    symptoms_text: '',
    symptom_duration: '',
    additional_notes: '',
  });
  let severity = $state(5);
  let triageLevel = $state<'normal' | 'urgent' | 'emergency'>('normal');
  let speechSupported = $state(false);
  let isListening = $state(false);
  let interimText = $state('');
  let usedVoice = $state(false);
  let lastVoiceCommand = $state('');
  let submittingIntake = $state(false);

  // Token, Documents, Summary state
  let activeEncounter = $state<any>(null);
  let copiedToken = $state(false);
  let reportFile = $state<File | null>(null);
  let uploadingReport = $state(false);
  let summarizing = $state(false);
  let encounters = $state<any[]>([]);

  let voiceController: VoiceIntakeController | null = null;

  function isHindi() {
    return voiceLang === 'hi-IN';
  }

  function activeQ() {
    return INTERVIEW_QUESTIONS[questionIndex];
  }

  function selectLanguage(lang: VoiceLanguage) {
    voiceLang = lang;
    voiceController?.setLanguage(lang);
    wizardStep = authenticated ? 3 : 2;
  }

  function addQuickSymptom(label: string) {
    const cur = answers.chief_complaint.trim();
    answers.chief_complaint = cur ? `${cur}, ${label}` : label;
  }

  async function copyToken(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      copiedToken = true;
      setTimeout(() => (copiedToken = false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  function handleVoiceCommand(cmd: VoiceCommandAction, rawPhrase: string) {
    lastVoiceCommand = `Voice command: "${cmd}" (heard "${rawPhrase}")`;
    if (cmd === 'next') {
      if (questionIndex < INTERVIEW_QUESTIONS.length - 1) questionIndex += 1;
    } else if (cmd === 'previous') {
      if (questionIndex > 0) questionIndex -= 1;
    } else if (cmd === 'clear') {
      answers[activeQ().key] = '';
    } else if (cmd === 'repeat') {
      const q = activeQ();
      voiceController?.speakSafely(
        isHindi() ? q.questionHi : q.questionEn,
        voiceLang,
      );
    } else if (cmd === 'submit') {
      submitIntakeAndAdvance();
    }
  }

  onMount(async () => {
    if (typeof window !== 'undefined') {
      const urlTriage = new URLSearchParams(window.location.search).get('triage');
      if (urlTriage === 'emergency') {
        triageLevel = 'emergency';
        severity = 9;
      }
    }

    speechSupported = isSpeechSupported();
    voiceController = new VoiceIntakeController({
      onTranscript: (text, isFinal) => {
        usedVoice = true;
        if (isFinal) {
          const key = activeQ().key;
          answers[key] = answers[key] ? `${answers[key]} ${text}` : text;
          interimText = '';
        } else {
          interimText = text;
        }
      },
      onCommand: handleVoiceCommand,
      onStateChange: (listening) => {
        isListening = listening;
        if (!listening) interimText = '';
      },
      onError: (msg) => {
        errorMsg = msg;
      },
    });

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      authenticated = false;
      wizardStep = triageLevel === 'emergency' ? 2 : 1;
      loading = false;
      return;
    }

    authenticated = true;
    await loadData();
    wizardStep = triageLevel === 'emergency' ? 4 : 1;
  });

  function normalizePhoneDigits(raw: string): string {
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits.slice(2);
    }
    return digits;
  }

  function resolveLoginIdentifier(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed.includes('@')) return trimmed;
    const digits = normalizePhoneDigits(trimmed);
    return `patient.${digits}@kiosk.ayurvaani.in`;
  }

  async function handleReturningLogin(e: SubmitEvent) {
    e.preventDefault();
    authLoading = true;
    errorMsg = '';
    successMsg = '';
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: resolveLoginIdentifier(authEmail),
        password: authPassword,
      });
      if (error) throw error;
      authenticated = true;
      const token = data.session?.access_token;
      await loadData(token);
      wizardStep = triageLevel === 'emergency' ? 4 : 3;
    } catch (err: any) {
      errorMsg = err?.message || 'Sign in failed.';
    } finally {
      authLoading = false;
    }
  }

  async function handleNewPatientRegister(e: SubmitEvent) {
    e.preventDefault();
    authLoading = true;
    errorMsg = '';
    successMsg = '';
    const digits = normalizePhoneDigits(regPhone);
    if (!authEmail.trim() && digits.length < 10) {
      errorMsg = isHindi()
        ? 'कृपया कम से कम 10 अंकों का वैध फ़ोन नंबर दर्ज करें।'
        : 'Please enter a valid 10-digit phone number.';
      authLoading = false;
      return;
    }

    const effectiveEmail =
      authEmail.trim() || `patient.${digits || Date.now()}@kiosk.ayurvaani.in`;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: effectiveEmail,
        password: authPassword,
        options: {
          data: {
            full_name: regName.trim(),
            role: 'patient',
          },
        },
      });
      if (error) {
        if (/already registered/i.test(error.message)) {
          authEmail = authEmail.trim() || digits;
          authMode = 'returning';
          errorMsg = isHindi()
            ? 'यह फ़ोन/ईमेल पहले से पंजीकृत है। कृपया साइन इन करें।'
            : 'This phone number or email is already registered. Please sign in below.';
          return;
        }
        throw error;
      }

      if (data.session) {
        const token = data.session.access_token;
        authenticated = true;
        profile.full_name = regName.trim();
        profile.phone = regPhone.trim();

        // Sync phone/name via backend using the fresh token directly (avoids getSession race)
        await apiRequest(
          '/auth/bootstrap',
          {
            method: 'POST',
            body: JSON.stringify({
              full_name: regName.trim(),
              requested_role: 'patient',
              phone: regPhone.trim(),
            }),
          },
          token,
        ).catch(() => {
          // Non-fatal: Step 3 Profile form will save these details as well
        });

        await loadData(token);
        wizardStep = triageLevel === 'emergency' ? 4 : 3;
      } else {
        successMsg = isHindi()
          ? 'खाता बन गया! कृपया ईमेल सत्यापित करके साइन इन करें।'
          : 'Account created! Please confirm your email, then sign in as Returning Patient.';
        authMode = 'returning';
      }
    } catch (err: any) {
      errorMsg = err?.message || 'Registration failed.';
    } finally {
      authLoading = false;
    }
  }

  onDestroy(() => {
    voiceController?.stop();
  });

  async function loadData(tokenOverride?: string) {
    loading = true;
    errorMsg = '';
    try {
      const me = await apiRequest('/auth/me', {}, tokenOverride);
      if (me.role !== 'patient') {
        errorMsg = `You are currently signed in as "${me.role}" (${me.email}). Click Sign out in the top bar and sign in with a Patient account to use the Patient Kiosk.`;
        loading = false;
        return;
      }

      const [prof, myIntakes] = await Promise.all([
        apiRequest('/patients/profile', {}, tokenOverride),
        apiRequest('/intakes/my', {}, tokenOverride),
      ]);
      profile = {
        full_name: prof.full_name || '',
        phone: prof.phone || '',
        date_of_birth: prof.date_of_birth || '',
        gender: prof.gender || '',
        medical_history: prof.medical_history || '',
        allergies: prof.allergies || '',
        current_medications: prof.current_medications || '',
      };
      encounters = myIntakes;
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to load patient data.';
    } finally {
      loading = false;
    }
  }

  async function saveProfileAndAdvance(e: SubmitEvent) {
    e.preventDefault();
    if (!consentGiven) {
      errorMsg = isHindi()
        ? 'आगे बढ़ने के लिए कृपया सहमति स्वीकार करें।'
        : 'Please accept consent to continue.';
      return;
    }
    savingProfile = true;
    errorMsg = '';
    successMsg = '';
    try {
      await apiRequest('/patients/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      wizardStep = 4;
    } catch (err: any) {
      errorMsg = err?.message || 'Could not save profile.';
    } finally {
      savingProfile = false;
    }
  }

  async function submitIntakeAndAdvance() {
    if (!answers.chief_complaint.trim() || !answers.symptoms_text.trim()) {
      errorMsg = isHindi()
        ? 'कृपया मुख्य समस्या और विस्तृत लक्षण भरें।'
        : 'Please complete Chief Complaint and Detailed Symptoms before continuing.';
      return;
    }
    voiceController?.stop();
    submittingIntake = true;
    errorMsg = '';
    successMsg = '';
    try {
      const created = await apiRequest('/intakes', {
        method: 'POST',
        body: JSON.stringify({
          chief_complaint: answers.chief_complaint,
          symptoms_text: answers.symptoms_text,
          symptom_duration: answers.symptom_duration || undefined,
          severity: Number(severity),
          input_language: voiceLang,
          input_method: usedVoice ? 'mixed' : 'text',
          is_emergency: triageLevel === 'emergency',
          triage_level: triageLevel,
          responses: {
            additional_notes: answers.additional_notes,
            answered_via_voice: usedVoice,
          },
        }),
      });
      activeEncounter = created;
      encounters = await apiRequest('/intakes/my');
      wizardStep = 5;
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to submit intake.';
    } finally {
      submittingIntake = false;
    }
  }

  async function uploadReport() {
    if (!reportFile || !activeEncounter) return;
    uploadingReport = true;
    errorMsg = '';
    try {
      const formData = new FormData();
      formData.append('file', reportFile);
      await apiRequest(`/intakes/${activeEncounter.id}/reports`, {
        method: 'POST',
        body: formData,
      });
      reportFile = null;
      successMsg = isHindi()
        ? 'मेडिकल रिपोर्ट सुरक्षित रूप से अपलोड हो गई।'
        : 'Medical report uploaded securely.';
      encounters = await apiRequest('/intakes/my');
      const refreshed = encounters.find((e) => e.id === activeEncounter.id);
      if (refreshed) activeEncounter = refreshed;
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to upload report.';
    } finally {
      uploadingReport = false;
    }
  }

  async function generateSummaryAndAdvance() {
    if (!activeEncounter) return;
    summarizing = true;
    errorMsg = '';
    try {
      const updated = await apiRequest(
        `/intakes/${activeEncounter.id}/summarize`,
        { method: 'POST' },
      );
      activeEncounter = updated;
      encounters = await apiRequest('/intakes/my');
      wizardStep = 6;
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to generate AI summary.';
    } finally {
      summarizing = false;
    }
  }

  async function openReport(reportId: string) {
    try {
      const res = await apiRequest(`/reports/${reportId}/url`);
      window.open(res.signed_url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      errorMsg = err?.message || 'Could not open report.';
    }
  }

  function startNewIntake() {
    answers = {
      chief_complaint: '',
      symptoms_text: '',
      symptom_duration: '',
      additional_notes: '',
    };
    questionIndex = 0;
    severity = 5;
    usedVoice = false;
    activeEncounter = null;
    lastVoiceCommand = '';
    errorMsg = '';
    successMsg = '';
    wizardStep = authenticated ? 2 : 1;
  }
</script>

<!-- Top Numbered Stepper (like Ayushman Bharat / MediKiosk Kiosk Flow) -->
<nav class="kiosk-stepper" aria-label="Intake progress">
  {#each WIZARD_STEPS as step, idx}
    <button
      type="button"
      class="k-step {wizardStep === step.id ? 'current' : ''} {wizardStep > step.id ? 'done' : ''}"
      onclick={() => {
        if (step.id <= wizardStep || (step.id <= 3 && wizardStep <= 3)) {
          wizardStep = step.id;
        }
      }}
    >
      <span class="k-circle">
        {#if wizardStep > step.id}
          <Check size={13} />
        {:else}
          {step.id}
        {/if}
      </span>
      <span class="k-label">{isHindi() ? step.hi : step.en}</span>
    </button>
    {#if idx < WIZARD_STEPS.length - 1}
      <div class="k-line {wizardStep > step.id ? 'done' : ''}"></div>
    {/if}
  {/each}
</nav>

<!-- Deep Navy Kiosk Banner -->
<section class="kiosk-banner">
  <div class="kb-cross" aria-hidden="true">
    <svg width="32" height="32" viewBox="0 0 28 28" fill="none">
      <path d="M10 3h8v7h7v8h-7v7h-8v-7H3v-8h7V3z" fill="#ffffff" />
    </svg>
  </div>
  <div class="kb-title">आयुर्वाणी · AyurVaani</div>
  <div class="kb-sub">
    {isHindi()
      ? 'एआई-सहायता प्राप्त रोगी प्रवेश कियोस्क — आसान चरण-दर-चरण प्रक्रिया'
      : 'AI-Assisted Patient Intake Kiosk — Guided Step-by-Step Check-In'}
  </div>
</section>

{#if triageLevel === 'emergency'}
  <div class="alert alert-error" style="max-width:820px;margin:0 auto 1rem;font-weight:600;">
    EMERGENCY TRIAGE DESK ACTIVE — Your intake will be flagged as Priority Emergency at the top of the Doctor's queue.
  </div>
{/if}

{#if errorMsg}
  <div class="alert alert-error">{errorMsg}</div>
{/if}
{#if successMsg}
  <div class="alert alert-info">{successMsg}</div>
{/if}

{#if loading}
  <div class="card center-box">Loading patient kiosk...</div>
{:else}
  <!-- STEP 1: Choose Language (English & Hindi Only) -->
  {#if wizardStep === 1}
    <section class="step-stage">
      <div class="stage-icon"><Languages size={24} /></div>
      <h2>{isHindi() ? 'अपनी भाषा चुनें' : 'Choose your language'}</h2>
      <p class="stage-sub">
        {isHindi()
          ? 'वह भाषा चुनें जिसमें आप बोलने या टाइप करने में सबसे सहज हैं'
          : 'Select the language you are most comfortable speaking or typing'}
      </p>

      <div class="lang-cards">
        <button
          type="button"
          class="lang-card {voiceLang === 'en-IN' ? 'selected' : ''}"
          onclick={() => selectLanguage('en-IN')}
        >
          <span class="lang-badge">E</span>
          <strong>English</strong>
          <span>(English)</span>
        </button>

        <button
          type="button"
          class="lang-card {voiceLang === 'hi-IN' ? 'selected' : ''}"
          onclick={() => selectLanguage('hi-IN')}
        >
          <span class="lang-badge">ह</span>
          <strong>हिन्दी</strong>
          <span>(Hindi)</span>
        </button>
      </div>
    </section>

  <!-- STEP 2: Welcome — New Patient vs Returning Patient -->
  {:else if wizardStep === 2}
    <section class="step-stage">
      <h2>{isHindi() ? 'आयुर्वाणी में आपका स्वागत है' : 'Welcome to AyurVaani'}</h2>
      <p class="stage-sub">
        {isHindi()
          ? 'क्या आप पहली बार आए हैं, या पहले से पंजीकृत हैं?'
          : 'Are you visiting for the first time, or have you been here before?'}
      </p>

      {#if authMode === 'choose'}
        <div class="lang-cards">
          <button
            type="button"
            class="lang-card"
            onclick={() => {
              errorMsg = '';
              authMode = 'new';
            }}
          >
            <span class="lang-badge"><Building2 size={22} /></span>
            <strong>{isHindi() ? 'नया रोगी' : 'New Patient'}</strong>
            <span>{isHindi() ? 'पहली बार आए हैं? अभी पंजीकरण करें।' : 'First time here? Register now.'}</span>
          </button>

          <button
            type="button"
            class="lang-card"
            onclick={() => {
              errorMsg = '';
              authMode = 'returning';
            }}
          >
            <span class="lang-badge"><UserCheck size={22} /></span>
            <strong>{isHindi() ? 'पुराना रोगी' : 'Returning Patient'}</strong>
            <span>{isHindi() ? 'पहले से पंजीकृत हैं? साइन इन करें।' : 'Already registered? Welcome back.'}</span>
          </button>
        </div>
      {:else if authMode === 'new'}
        <div class="card wizard-card" style="text-align:left;max-width:480px;">
          <div class="header-row">
            <h2>{isHindi() ? 'नया रोगी पंजीकरण' : 'New Patient Registration'}</h2>
            <button type="button" class="btn btn-secondary btn-sm" onclick={() => (authMode = 'choose')}>
              {isHindi() ? 'पीछे' : 'Back'}
            </button>
          </div>
          <form onsubmit={handleNewPatientRegister}>
            <label for="regName">{isHindi() ? 'पूरा नाम' : 'Full Name'}</label>
            <input id="regName" type="text" bind:value={regName} required />

            <label for="regPhone">{isHindi() ? 'फ़ोन नंबर' : 'Phone Number'}</label>
            <input id="regPhone" type="tel" bind:value={regPhone} placeholder="+91 98765 43210" required />

            <label for="regEmail">{isHindi() ? 'ईमेल आईडी (वैकल्पिक)' : 'Email ID (Optional)'}</label>
            <input id="regEmail" type="email" bind:value={authEmail} placeholder={isHindi() ? 'वैकल्पिक — फ़ोन से जारी रखने के लिए खाली छोड़ें' : 'Optional — leave blank to use phone'} />

            <label for="regPass">{isHindi() ? 'पासवर्ड (कम से कम 6 अक्षर)' : 'Password (min 6 characters)'}</label>
            <input id="regPass" type="password" bind:value={authPassword} minlength="6" required />

            <button class="btn" style="width:100%;" type="submit" disabled={authLoading}>
              {authLoading ? 'Registering...' : isHindi() ? 'पंजीकरण करें और आगे बढ़ें' : 'Register & Continue'}
            </button>
          </form>
        </div>
      {:else}
        <div class="card wizard-card" style="text-align:left;max-width:460px;">
          <div class="header-row">
            <h2>{isHindi() ? 'रोगी साइन इन' : 'Returning Patient Sign In'}</h2>
            <button type="button" class="btn btn-secondary btn-sm" onclick={() => (authMode = 'choose')}>
              {isHindi() ? 'पीछे' : 'Back'}
            </button>
          </div>
          <form onsubmit={handleReturningLogin}>
            <label for="retEmail">{isHindi() ? 'ईमेल या फ़ोन नंबर' : 'Email ID or Phone Number'}</label>
            <input id="retEmail" type="text" bind:value={authEmail} placeholder="you@example.com or 9876543210" required />

            <label for="retPass">{isHindi() ? 'पासवर्ड' : 'Password'}</label>
            <input id="retPass" type="password" bind:value={authPassword} required />

            <button class="btn" style="width:100%;" type="submit" disabled={authLoading}>
              {authLoading ? 'Signing in...' : isHindi() ? 'साइन इन करें और आगे बढ़ें' : 'Sign In & Continue'}
            </button>
          </form>
        </div>
      {/if}
    </section>

  <!-- STEP 3: Patient Profile & Consent -->
  {:else if wizardStep === 3}
    <section class="card wizard-card">
      <div class="header-row">
        <h2>{isHindi() ? 'रोगी प्रोफ़ाइल और सहमति' : 'Patient Profile & Consent'}</h2>
        <span class="badge">{isHindi() ? 'चरण 3 / 7' : 'Step 3 of 7'}</span>
      </div>

      <form onsubmit={saveProfileAndAdvance}>
        <div class="grid-2">
          <div>
            <label for="pName">{isHindi() ? 'पूरा नाम' : 'Full Name'}</label>
            <input id="pName" type="text" bind:value={profile.full_name} required />
          </div>
          <div>
            <label for="pPhone">{isHindi() ? 'फ़ोन नंबर' : 'Phone Number'}</label>
            <input id="pPhone" type="text" bind:value={profile.phone} />
          </div>
        </div>

        <div class="grid-2">
          <div>
            <label for="pDob">{isHindi() ? 'जन्म तिथि' : 'Date of Birth'}</label>
            <input id="pDob" type="date" bind:value={profile.date_of_birth} />
          </div>
          <div>
            <label for="pGender">{isHindi() ? 'लिंग' : 'Gender'}</label>
            <select id="pGender" bind:value={profile.gender}>
              <option value="">{isHindi() ? 'चुनें' : 'Select'}</option>
              <option value="Female">{isHindi() ? 'महिला' : 'Female'}</option>
              <option value="Male">{isHindi() ? 'पुरुष' : 'Male'}</option>
              <option value="Other">{isHindi() ? 'अन्य' : 'Other'}</option>
            </select>
          </div>
        </div>

        <div class="grid-2">
          <div>
            <label for="pAllergies">{isHindi() ? 'एलर्जी (यदि कोई हो)' : 'Allergies'}</label>
            <input
              id="pAllergies"
              type="text"
              bind:value={profile.allergies}
              placeholder={isHindi() ? 'जैसे: पेनिसिलिन, मूंगफली' : 'e.g., Penicillin, Peanuts'}
            />
          </div>
          <div>
            <label for="pMeds">{isHindi() ? 'वर्तमान दवाइयाँ' : 'Current Medications'}</label>
            <input
              id="pMeds"
              type="text"
              bind:value={profile.current_medications}
              placeholder={isHindi() ? 'जैसे: मेटफॉर्मिन 500mg' : 'e.g., Metformin 500mg'}
            />
          </div>
        </div>

        <label for="pHistory">{isHindi() ? 'चिकित्सा इतिहास' : 'Medical History'}</label>
        <textarea
          id="pHistory"
          rows="2"
          bind:value={profile.medical_history}
          placeholder={isHindi() ? 'पुरानी बीमारियाँ या सर्जरी...' : 'Past surgeries or chronic conditions...'}
        ></textarea>

        <label class="consent-box">
          <input type="checkbox" bind:checked={consentGiven} />
          <span>
            <ShieldCheck size={15} style="display:inline;vertical-align:text-bottom;" />
            {isHindi()
              ? 'मैं डॉक्टर की समीक्षा के लिए अपने लक्षण और रिपोर्ट साझा करने की सहमति देता/देती हूँ। AI सारांश केवल दस्तावेज़ीकरण सहायता है।'
              : 'I consent to share my intake symptoms and reports with an approved doctor. AI summaries are documentation aids only, not a diagnosis.'}
          </span>
        </label>

        <div class="wizard-nav">
          <button type="button" class="btn btn-secondary" onclick={() => (wizardStep = 1)}>
            <ArrowLeft size={15} />
            {isHindi() ? 'पिछला' : 'Back'}
          </button>
          <button type="submit" class="btn" disabled={savingProfile}>
            <span>{savingProfile ? 'Saving...' : isHindi() ? 'आगे बढ़ें' : 'Continue to Interview'}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </form>
    </section>

  <!-- STEP 4: Voice & Touch Symptom Interview -->
  {:else if wizardStep === 4}
    <section class="card wizard-card">
      <div class="header-row">
        <h2>{isHindi() ? activeQ().titleHi : activeQ().titleEn}</h2>
        <span class="badge">
          {isHindi() ? `प्रश्न ${questionIndex + 1} / ${INTERVIEW_QUESTIONS.length}` : `Question ${questionIndex + 1} of ${INTERVIEW_QUESTIONS.length}`}
        </span>
      </div>

      <div class="voice-panel {isListening ? 'listening' : ''}">
        <div class="voice-controls">
          <div class="voice-buttons">
            <button
              type="button"
              class="btn {isListening ? 'btn-danger' : ''}"
              disabled={!speechSupported}
              onclick={() => voiceController?.toggle()}
            >
              {#if isListening}
                <MicOff size={16} />
                <span>{isHindi() ? 'माइक बंद करें' : 'Stop Voice'}</span>
                <span class="eq-bars" aria-hidden="true">
                  <span></span><span></span><span></span><span></span>
                </span>
              {:else}
                <Mic size={16} />
                <span>{isHindi() ? 'बोलकर उत्तर दें' : 'Start Voice'}</span>
              {/if}
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              onclick={() =>
                voiceController?.speakSafely(
                  isHindi() ? activeQ().questionHi : activeQ().questionEn,
                  voiceLang,
                )}
            >
              <Volume2 size={16} />
              <span>{isHindi() ? 'प्रश्न सुनें' : 'Read Question'}</span>
            </button>
          </div>
          <span class="lang-tag">
            {isHindi() ? 'भाषा: हिन्दी (hi-IN)' : 'Language: English (en-IN)'}
          </span>
        </div>

        {#if !speechSupported}
          <p class="voice-hint">
            {isHindi()
              ? 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया नीचे टाइप करें।'
              : 'Voice input is unavailable in this browser. Please type your answer below.'}
          </p>
        {:else}
          <p class="voice-hint">
            {isHindi()
              ? 'कमांड बोलें: "अगला", "पिछला", "साफ करो", "दोहराओ", "जमा करो"'
              : 'Voice commands: "next", "previous", "clear", "repeat", "submit"'}
          </p>
        {/if}
      </div>

      {#if lastVoiceCommand}
        <div class="alert alert-info">{lastVoiceCommand}</div>
      {/if}

      <p class="question-text">
        {isHindi() ? activeQ().questionHi : activeQ().questionEn}
      </p>

      <textarea
        rows="4"
        bind:value={answers[activeQ().key]}
        placeholder={isHindi() ? activeQ().placeholderHi : activeQ().placeholderEn}
      ></textarea>

      {#if activeQ().key === 'chief_complaint'}
        <div class="quick-chips">
          <span class="chips-label">{isHindi() ? 'त्वरित चयन:' : 'Quick tap:'}</span>
          {#each QUICK_CHIPS[voiceLang] as chip}
            <button type="button" class="chip-btn" onclick={() => addQuickSymptom(chip)}>
              + {chip}
            </button>
          {/each}
        </div>
      {/if}

      {#if interimText}
        <p class="interim">
          <span class="eq-bars" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </span>
          <em>{interimText}</em>
        </p>
      {/if}

      {#if activeQ().key === 'symptom_duration'}
        <label for="severity">
          {isHindi() ? `गंभीरता (1 = हल्का, 10 = गंभीर): ${severity}/10` : `Severity (1 = mild, 10 = severe): ${severity}/10`}
        </label>
        <input id="severity" type="range" min="1" max="10" bind:value={severity} />

        <div class="triage-select-box">
          <label for="triageSelect">
            {isHindi() ? 'ट्रायेज प्राथमिकता (आपातकालीन स्थिति)' : 'Triage Desk Priority'}
          </label>
          <select id="triageSelect" bind:value={triageLevel}>
            <option value="normal">{isHindi() ? 'सामान्य (Normal OPD)' : 'Normal (Standard OPD Queue)'}</option>
            <option value="urgent">{isHindi() ? 'तत्काल (Urgent)' : 'Urgent (Prompt Review)'}</option>
            <option value="emergency">{isHindi() ? 'आपातकालीन (Emergency Triage Desk)' : 'Emergency (Priority Triage Desk)'}</option>
          </select>
        </div>
      {/if}

      <div class="wizard-nav">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => {
            if (questionIndex > 0) questionIndex -= 1;
            else wizardStep = 3;
          }}
        >
          <ArrowLeft size={15} />
          {isHindi() ? 'पिछला' : 'Previous'}
        </button>

        {#if questionIndex < INTERVIEW_QUESTIONS.length - 1}
          <button type="button" class="btn" onclick={() => (questionIndex += 1)}>
            {isHindi() ? 'अगला प्रश्न' : 'Next Question'}
            <ArrowRight size={15} />
          </button>
        {:else}
          <button
            type="button"
            class="btn"
            disabled={submittingIntake}
            onclick={submitIntakeAndAdvance}
          >
            <CheckCircle2 size={15} />
            <span>
              {submittingIntake
                ? 'Submitting...'
                : isHindi()
                  ? 'जमा करें और टोकन प्राप्त करें'
                  : 'Submit & Get Visit Token'}
            </span>
          </button>
        {/if}
      </div>
    </section>

  <!-- STEP 5: Token Issued + Upload Medical Documents -->
  {:else if wizardStep === 5}
    <section class="card wizard-card">
      <div class="token-slip">
        <div>
          <div class="token-label">
            <CheckCircle2 size={14} />
            <span>{isHindi() ? 'विज़िट टोकन जारी किया गया' : 'Visit Token Issued'}</span>
          </div>
          <div class="token-code-lg">{activeEncounter?.token_code}</div>
        </div>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          onclick={() => copyToken(activeEncounter?.token_code)}
        >
          {#if copiedToken}
            <Check size={14} />
            {isHindi() ? 'कॉपी किया गया' : 'Copied'}
          {:else}
            <Copy size={14} />
            {isHindi() ? 'टोकन कॉपी करें' : 'Copy Token'}
          {/if}
        </button>
      </div>

      <h2 style="margin-top:1.25rem;">
        {isHindi() ? 'मेडिकल रिपोर्ट अपलोड करें (वैकल्पिक)' : 'Upload Medical Documents (Optional)'}
      </h2>
      <p class="stage-sub" style="text-align:left;margin-bottom:1rem;">
        {isHindi()
          ? 'पिछली लैब रिपोर्ट या प्रिस्क्रिप्शन (PDF, PNG, JPG) संलग्न करें।'
          : 'Attach prior lab reports or prescriptions (PDF, PNG, JPG).'}
      </p>

      <div class="upload-row">
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          onchange={(e) => {
            const files = (e.target as HTMLInputElement).files;
            reportFile = files?.[0] || null;
          }}
        />
        <button
          type="button"
          class="btn btn-secondary"
          disabled={!reportFile || uploadingReport}
          onclick={uploadReport}
        >
          <Upload size={15} />
          {uploadingReport ? 'Uploading...' : isHindi() ? 'रिपोर्ट अपलोड करें' : 'Upload Report'}
        </button>
      </div>

      {#if activeEncounter?.medical_reports?.length}
        <div class="reports-list">
          <strong>{isHindi() ? 'अपलोड की गई रिपोर्ट:' : 'Uploaded:'}</strong>
          {#each activeEncounter.medical_reports as rep}
            <button type="button" class="btn btn-secondary btn-sm" onclick={() => openReport(rep.id)}>
              <FileText size={13} />
              {rep.file_name}
            </button>
          {/each}
        </div>
      {/if}

      <div class="wizard-nav" style="margin-top:1.5rem;">
        <button type="button" class="btn btn-secondary" onclick={() => (wizardStep = 7)}>
          {isHindi() ? 'सीधे पूरा करें' : 'Skip to Done'}
        </button>
        <button
          type="button"
          class="btn"
          disabled={summarizing}
          onclick={generateSummaryAndAdvance}
        >
          <Sparkles size={15} />
          <span>
            {summarizing
              ? 'Generating...'
              : isHindi()
                ? 'AI सारांश बनाएं और आगे बढ़ें'
                : 'Generate AI Summary'}
          </span>
          <ArrowRight size={15} />
        </button>
      </div>
    </section>

  <!-- STEP 6: AI Summary Preview -->
  {:else if wizardStep === 6}
    <section class="card wizard-card">
      <div class="header-row">
        <h2>{isHindi() ? 'AI-सहायता प्राप्त सारांश' : 'AI-Assisted Summary'}</h2>
        <span class="badge badge-warning">
          <Sparkles size={12} />
          {isHindi() ? 'डॉक्टर समीक्षा के लिए' : 'For Clinician Review'}
        </span>
      </div>

      {#if activeEncounter?.ai_summary}
        <div class="ai-box">
          <p class="ai-body">{activeEncounter.ai_summary.summary_overview}</p>
          <small class="ai-disclaimer">{activeEncounter.ai_summary.disclaimer}</small>
        </div>
      {:else}
        <p>{isHindi() ? 'सारांश उपलब्ध नहीं है।' : 'No summary generated yet.'}</p>
      {/if}

      <div class="wizard-nav" style="margin-top:1.25rem;">
        <button type="button" class="btn btn-secondary" onclick={() => (wizardStep = 5)}>
          <ArrowLeft size={15} />
          {isHindi() ? 'पिछला' : 'Back'}
        </button>
        <button type="button" class="btn" onclick={() => (wizardStep = 7)}>
          <span>{isHindi() ? 'आगे बढ़ें' : 'Finish'}</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </section>

  <!-- STEP 7: Done & Token Confirmation -->
  {:else if wizardStep === 7}
    <section class="card wizard-card done-card">
      <div class="done-icon"><CheckCircle2 size={36} /></div>
      <h2>{isHindi() ? 'आपका प्रवेश पूर्ण हो गया है!' : 'Check-In Complete!'}</h2>
      <p class="stage-sub">
        {isHindi()
          ? 'कृपया डॉक्टर से परामर्श के लिए अपना विज़िट टोकन सुरक्षित रखें।'
          : 'Please keep your visit token ready when called by the clinician.'}
      </p>

      {#if activeEncounter}
        <div class="done-token-box">
          <span class="token-label">{isHindi() ? 'विज़िट टोकन' : 'VISIT TOKEN'}</span>
          <div class="token-code-lg">{activeEncounter.token_code}</div>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            onclick={() => copyToken(activeEncounter.token_code)}
          >
            {#if copiedToken}
              <Check size={14} />
              {isHindi() ? 'कॉपी किया गया' : 'Copied'}
            {:else}
              <Copy size={14} />
              {isHindi() ? 'कॉपी करें' : 'Copy Token'}
            {/if}
          </button>
        </div>
      {/if}

      <div class="done-actions">
        <button type="button" class="btn" onclick={startNewIntake}>
          {isHindi() ? 'नया प्रवेश शुरू करें' : 'Start New Intake'}
        </button>
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => (showHistory = !showHistory)}
        >
          <History size={15} />
          {showHistory
            ? isHindi() ? 'इतिहास छिपाएं' : 'Hide Past Submissions'
            : isHindi() ? 'पिछले टोकन देखें' : 'View Past Submissions'}
        </button>
      </div>
    </section>
  {/if}

  <!-- Collapsible Past Submissions Toggle -->
  <div class="history-toggle-row">
    <button
      type="button"
      class="btn btn-secondary btn-sm"
      onclick={() => (showHistory = !showHistory)}
    >
      <History size={14} />
      {showHistory
        ? isHindi() ? 'पिछले टोकन छिपाएं' : 'Hide Past Submissions'
        : `${isHindi() ? 'पिछले टोकन और रिपोर्ट देखें' : 'Past Submissions & Tokens'} (${encounters.length})`}
    </button>
  </div>

  {#if showHistory}
    <section class="card wizard-card" style="margin-top:0.75rem;">
      <h2>{isHindi() ? 'पिछले प्रवेश और टोकन' : 'Past Submissions & Tokens'}</h2>
      {#if encounters.length === 0}
        <p class="stage-sub" style="text-align:left;">No submissions yet.</p>
      {:else}
        {#each encounters as enc}
          <div class="encounter-row">
            <div class="header-row">
              <div class="token-row">
                <strong class="token-mono">{enc.token_code}</strong>
                <span class="badge">{enc.status}</span>
              </div>
              <small class="timestamp">{new Date(enc.created_at).toLocaleString()}</small>
            </div>
            <p class="enc-line"><strong>Chief Complaint:</strong> {enc.chief_complaint}</p>
            <p class="enc-line"><strong>Symptoms:</strong> {enc.symptoms_text}</p>
            {#if enc.medical_reports?.length}
              <div class="reports-list">
                {#each enc.medical_reports as rep}
                  <button class="btn btn-secondary btn-sm" onclick={() => openReport(rep.id)}>
                    <FileText size={13} />
                    {rep.file_name}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      {/if}
    </section>
  {/if}
{/if}

<a href="/" class="floating-home">
  <ArrowLeft size={15} />
  <span>{isHindi() ? 'होम' : 'Home'}</span>
</a>

<style>
  /* Top Numbered Stepper */
  .kiosk-stepper {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 820px;
    margin: 0.25rem auto 1.25rem;
    gap: 0.25rem;
    flex-wrap: wrap;
  }
  .k-step {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
    border: 0;
    background: transparent;
    cursor: pointer;
    padding: 0.2rem 0.35rem;
    font-family: inherit;
  }
  .k-circle {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    font-weight: 700;
    border: 1.5px solid var(--border-strong);
    background: #fff;
    color: var(--text-muted);
    transition: all 0.15s ease;
  }
  .k-step.current .k-circle {
    background: var(--primary);
    border-color: var(--primary);
    color: #fff;
    box-shadow: 0 0 0 4px rgba(10, 37, 64, 0.12);
  }
  .k-step.done .k-circle {
    background: var(--success-bg);
    border-color: var(--success-text);
    color: var(--success-text);
  }
  .k-label {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--text-muted);
  }
  .k-step.current .k-label {
    color: var(--text);
    font-weight: 700;
  }
  .k-line {
    height: 2px;
    width: 34px;
    background: var(--border-strong);
    margin-bottom: 1.1rem;
  }
  .k-line.done {
    background: var(--success-text);
  }

  /* Deep Navy Banner */
  .kiosk-banner {
    max-width: 820px;
    margin: 0 auto 1.5rem;
    background: linear-gradient(135deg, #062852 0%, #0d4a8a 100%);
    color: #fff;
    border-radius: 14px;
    padding: 1.75rem 1.5rem;
    text-align: center;
    box-shadow: var(--shadow-md);
  }
  .kb-cross {
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.14);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.65rem;
  }
  .kb-title {
    font-size: 1.25rem;
    font-weight: 800;
    letter-spacing: 0.01em;
  }
  .kb-sub {
    font-size: 0.86rem;
    color: rgba(255, 255, 255, 0.84);
    margin-top: 0.2rem;
  }

  /* Step 1 Language Selection */
  .step-stage {
    max-width: 720px;
    margin: 0 auto 1.5rem;
    text-align: center;
  }
  .stage-icon {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--primary-soft);
    color: var(--brand-blue);
    border: 1px solid var(--primary-border);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.75rem;
  }
  .step-stage h2 {
    font-size: 1.5rem;
    margin-bottom: 0.35rem;
  }
  .stage-sub {
    color: var(--text-secondary);
    font-size: 0.94rem;
    margin: 0 0 1.5rem;
    text-align: center;
  }
  .lang-cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(210px, 260px));
    justify-content: center;
    gap: 1.25rem;
  }
  @media (max-width: 540px) {
    .lang-cards {
      grid-template-columns: 1fr;
    }
  }
  .lang-card {
    background: #fff;
    border: 1.5px solid var(--border);
    border-radius: 14px;
    padding: 1.65rem 1.25rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    cursor: pointer;
    font-family: inherit;
    box-shadow: var(--shadow-sm);
    transition: all 0.15s ease;
  }
  .lang-card:hover {
    border-color: var(--brand-blue);
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }
  .lang-card.selected {
    border-color: var(--primary);
    background: var(--primary-soft);
  }
  .lang-badge {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--primary);
    color: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.15rem;
    font-weight: 800;
    margin-bottom: 0.35rem;
  }
  .lang-card strong {
    font-size: 1.1rem;
    color: var(--text);
  }
  .lang-card span {
    font-size: 0.82rem;
    color: var(--text-muted);
  }

  /* Wizard Card */
  .wizard-card {
    max-width: 820px;
    margin: 0 auto 1.25rem;
  }
  .center-box {
    max-width: 820px;
    margin: 0 auto;
    text-align: center;
  }
  .header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin-bottom: 0.9rem;
  }
  .consent-box {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.75rem 0.9rem;
    margin: 0.5rem 0 1.25rem;
    font-weight: 500;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .consent-box input[type='checkbox'] {
    width: auto;
    margin: 0.2rem 0 0;
  }

  /* Voice Panel */
  .voice-panel {
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.9rem 1rem;
    margin-bottom: 1rem;
  }
  .voice-panel.listening {
    border-color: #dc2626;
    box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
  }
  .voice-controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .voice-buttons {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .lang-tag {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .voice-hint {
    font-size: 0.8rem;
    color: var(--text-muted);
    margin: 0.6rem 0 0;
  }
  .question-text {
    font-size: 1.02rem;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 0.65rem;
  }
  .quick-chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    margin: -0.35rem 0 0.85rem;
  }
  .chips-label {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--text-muted);
  }
  .chip-btn {
    border: 1px solid var(--border-strong);
    background: var(--surface-subtle);
    color: var(--text);
    border-radius: 999px;
    padding: 0.3rem 0.75rem;
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .chip-btn:hover {
    border-color: var(--brand-blue);
    background: var(--primary-soft);
    color: var(--brand-blue);
  }
  .interim {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--brand-blue);
    font-size: 0.85rem;
    margin-top: -0.4rem;
  }
  .wizard-nav {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
    margin-top: 0.75rem;
  }

  /* Token, Upload, Done */
  .token-slip {
    border: 1px dashed var(--border-strong);
    background: var(--surface-subtle);
    border-radius: 10px;
    padding: 1rem 1.15rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .token-label {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.74rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--brand-blue);
  }
  .token-code-lg {
    font-family: var(--font-mono);
    font-size: 1.55rem;
    font-weight: 800;
    color: var(--text);
    margin-top: 0.2rem;
  }
  .upload-row {
    display: flex;
    gap: 0.65rem;
    align-items: center;
    flex-wrap: wrap;
  }
  .upload-row input[type='file'] {
    width: auto;
    margin-bottom: 0;
  }
  .reports-list {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
    margin-top: 0.85rem;
  }
  .ai-box {
    padding: 1rem;
    border-radius: 8px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
  }
  .ai-body {
    margin: 0 0 0.5rem;
    font-size: 0.94rem;
  }
  .ai-disclaimer {
    color: var(--text-muted);
    font-size: 0.78rem;
  }
  .done-card {
    text-align: center;
    padding: 2rem 1.5rem;
  }
  .done-icon {
    color: var(--success-text);
    margin-bottom: 0.5rem;
  }
  .done-token-box {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 1.1rem 2rem;
    border-radius: 12px;
    background: var(--surface-subtle);
    border: 1.5px dashed var(--border-strong);
    margin: 0.5rem 0 1.25rem;
  }
  .done-actions {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .history-toggle-row {
    max-width: 820px;
    margin: 0 auto;
    display: flex;
    justify-content: flex-end;
  }
  .encounter-row {
    border-top: 1px solid var(--border);
    padding: 1rem 0;
  }
  .encounter-row:first-of-type {
    border-top: 0;
  }
  .token-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .token-mono {
    font-family: var(--font-mono);
  }
  .timestamp {
    color: var(--text-muted);
    font-size: 0.8rem;
  }
  .enc-line {
    margin: 0.3rem 0;
    font-size: 0.9rem;
  }
  .floating-home {
    position: fixed;
    left: 1.25rem;
    bottom: 1.25rem;
    z-index: 25;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.55rem 1.05rem;
    border-radius: 999px;
    background: #ffffff;
    border: 1px solid var(--border-strong);
    color: var(--text);
    font-size: 0.86rem;
    font-weight: 600;
    text-decoration: none;
    box-shadow: var(--shadow-md);
    transition: all 0.15s ease;
  }
  .floating-home:hover {
    background: var(--surface-subtle);
    border-color: var(--primary);
    transform: translateY(-1px);
  }
</style>
