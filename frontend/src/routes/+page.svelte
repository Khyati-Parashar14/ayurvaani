<script lang="ts">
  import {
    ArrowRight,
    ArrowDown,
    Star,
    Stethoscope,
    ShieldCheck,
    Mic,
    Ticket,
    FileUp,
    Sparkles,
    UserCheck,
    Container,
    ChevronDown,
  } from 'lucide-svelte';

  let openFaq = $state<number | null>(0);

  const FAQS = [
    {
      q: 'How does voice-first patient intake work?',
      a: 'Patients can speak their symptoms in English (en-IN) or Hindi (hi-IN) using the browser Web Speech API, or use hands-free voice commands like "next", "previous", "clear", "repeat", and "submit".',
    },
    {
      q: 'What is the AV-Token generated after intake?',
      a: 'Upon completing intake, PostgreSQL atomically assigns a unique daily queue token (e.g. AV-20261224-0001) so patients and doctors can track and look up each encounter without collisions.',
    },
    {
      q: 'Does AyurVaani diagnose patients automatically?',
      a: 'No. Gemini AI only organizes patient-reported symptoms into a structured clinical documentation draft. Every summary carries a non-diagnostic disclaimer and requires review by an admin-approved doctor.',
    },
  ];
</script>

<!-- Full-Bleed Hero matching MediKiosk -->
<section class="hero-backdrop">
  <div class="container hero-stage">
    <div class="hero-kiosk-col">
      <img
        src="/opd-kiosk.jpg"
        alt="AyurVaani OPD Kiosk"
        class="kiosk-photo"
        onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
      />
    </div>

    <div class="hero-card">
      <div class="hero-pill">
        <Star size={13} />
        <span>AyurVaani · Voice-First Healthcare Platform</span>
      </div>

      <h1 class="hero-title">
        <span class="navy">AI-Powered</span>
        <span class="saffron-wrap"><span class="saffron">Patient Intake</span></span>
        <span class="navy">for Indian OPDs</span>
      </h1>

      <p class="hero-desc">
        A voice-first platform for structured medical interviews, visit token
        generation, report uploads, and physician-reviewed summaries—designed
        for high-footfall Indian outpatient departments.
      </p>

      <div class="hero-btns">
        <a href="/patient" class="btn">
          <ArrowRight size={15} />
          <span>Patient Kiosk</span>
        </a>
        <a href="/doctor" class="btn btn-secondary">
          <Stethoscope size={15} />
          <span>Doctor Portal</span>
        </a>
        <a href="/patient?triage=emergency" class="btn btn-danger">
          <ShieldCheck size={15} />
          <span>Emergency Triage Desk</span>
        </a>
      </div>

      <div class="hero-stats">
        <div>
          <strong>Voice + Touch</strong>
          <span>ACCESSIBLE INPUT</span>
        </div>
        <div>
          <strong>AV-Token</strong>
          <span>QUEUE TRACKING</span>
        </div>
        <div>
          <strong>24/7</strong>
          <span>KIOSK MODE</span>
        </div>
      </div>
    </div>
  </div>

  <a href="#workflow" class="scroll-pill">
    <ArrowDown size={14} />
    <span>Scroll to explore</span>
  </a>
</section>

<!-- Workflow Section -->
<section id="workflow" class="section">
  <div class="container">
    <div class="section-head">
      <span class="section-eyebrow">END-TO-END WORKFLOW</span>
      <h2>From Kiosk Check-In to Physician Review</h2>
      <p>Structured pre-consultation documentation that keeps clinicians in full control.</p>
    </div>

    <div class="grid-3">
      <div class="card step-card">
        <div class="step-num">01</div>
        <h3>Voice or Touch Intake</h3>
        <p>
          Patients tap common symptoms or speak naturally in English or Hindi.
          Voice commands (<code>next</code>, <code>clear</code>,
          <code>repeat</code>, <code>submit</code>) enable hands-free navigation.
        </p>
      </div>
      <div class="card step-card">
        <div class="step-num">02</div>
        <h3>Atomic Token &amp; Report Vault</h3>
        <p>
          Submitting intake generates a unique daily token
          (<code>AV-YYYYMMDD-NNNN</code>). Lab reports (PDF/images) are stored
          in private Supabase Storage.
        </p>
      </div>
      <div class="card step-card">
        <div class="step-num">03</div>
        <h3>Approved Doctor Triage</h3>
        <p>
          Admin-verified doctors search by visit token, inspect raw patient
          answers, review Gemini AI drafts, and record clinical notes.
        </p>
      </div>
    </div>
  </div>
</section>

<!-- Capabilities Section -->
<section id="capabilities" class="section alt-bg">
  <div class="container">
    <div class="section-head">
      <span class="section-eyebrow">PLATFORM CAPABILITIES</span>
      <h2>Built for Clinical Safety &amp; Speed</h2>
      <p>Every layer is containerized and protected with role-based access control.</p>
    </div>

    <div class="grid-3">
      <div class="card cap-card">
        <div class="cap-icon"><Mic size={18} /></div>
        <h3>Bilingual Voice Commands</h3>
        <p>Web Speech API (<code>en-IN</code> / <code>hi-IN</code>) with automatic mic pause during question readback.</p>
      </div>
      <div class="card cap-card">
        <div class="cap-icon"><Ticket size={18} /></div>
        <h3>Daily OPD Queue Tokens</h3>
        <p>Advisory-locked PostgreSQL trigger assigns collision-free visit tokens on intake completion.</p>
      </div>
      <div class="card cap-card">
        <div class="cap-icon"><FileUp size={18} /></div>
        <h3>Private Medical Storage</h3>
        <p>Reports are stored in a private Supabase bucket and accessed via 5-minute signed URLs.</p>
      </div>
      <div class="card cap-card">
        <div class="cap-icon"><Sparkles size={18} /></div>
        <h3>Physician-in-Control AI</h3>
        <p>Server-side Gemini summarization organizes symptoms into structured drafts—never autonomous diagnoses.</p>
      </div>
      <div class="card cap-card">
        <div class="cap-icon"><UserCheck size={18} /></div>
        <h3>Doctor Credentialing</h3>
        <p>New clinician registrations remain pending until approved by an administrator.</p>
      </div>
      <div class="card cap-card">
        <div class="cap-icon"><Container size={18} /></div>
        <h3>Dockerized Architecture</h3>
        <p>SvelteKit frontend and NestJS backend packaged with Docker Compose for local or cloud deployment.</p>
      </div>
    </div>
  </div>
</section>

<!-- FAQ Section -->
<section id="faq" class="section">
  <div class="container faq-wrap">
    <div class="section-head">
      <span class="section-eyebrow">FREQUENTLY ASKED QUESTIONS</span>
      <h2>Clinical &amp; Technical Overview</h2>
    </div>

    {#each FAQS as item, idx}
      <div class="card faq-item">
        <button
          type="button"
          class="faq-trigger"
          onclick={() => (openFaq = openFaq === idx ? null : idx)}
        >
          <span>{item.q}</span>
          <ChevronDown
            size={18}
            style="transform: rotate({openFaq === idx ? 180 : 0}deg); transition: transform 0.2s;"
          />
        </button>
        {#if openFaq === idx}
          <p class="faq-answer">{item.a}</p>
        {/if}
      </div>
    {/each}
  </div>
</section>

<footer class="site-footer">
  <div class="container footer-inner">
    <span><strong>AyurVaani</strong> · AI-Assisted Healthcare Intake Platform</span>
    <span>SvelteKit · NestJS · Supabase · Google Gemini · Docker</span>
  </div>
</footer>

<style>
  .hero-backdrop {
    position: relative;
    min-height: calc(100vh - 70px);
    display: flex;
    flex-direction: column;
    justify-content: center;
    background-image:
      linear-gradient(90deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.25) 100%),
      url('/opd-lobby-bg.jpg'),
      linear-gradient(125deg, #e2ecf5 0%, #eff6ff 50%, #f8fafc 100%);
    background-size: cover;
    background-position: center;
    padding: 2rem 0 4.5rem;
  }
  .hero-stage {
    display: grid;
    grid-template-columns: 0.78fr 1.22fr;
    align-items: center;
    gap: 2.25rem;
    width: 100%;
  }
  .hero-kiosk-col {
    display: flex;
    justify-content: center;
  }
  .kiosk-photo {
    width: 100%;
    max-width: 440px;
    height: 480px;
    object-fit: cover;
    object-position: left center;
    border-radius: 18px;
    box-shadow: 0 24px 48px -12px rgba(10, 37, 64, 0.25);
    border: 1px solid rgba(255, 255, 255, 0.8);
  }
  @media (max-width: 960px) {
    .hero-stage {
      grid-template-columns: 1fr;
    }
    .hero-kiosk-col {
      order: 2;
    }
  }
  .hero-card {
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(14px);
    border: 1px solid rgba(255, 255, 255, 0.9);
    border-radius: 20px;
    padding: 2.4rem;
    box-shadow: 0 24px 50px -12px rgba(10, 37, 64, 0.18);
  }
  .hero-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.35rem 0.85rem;
    border-radius: 999px;
    background: var(--accent-soft);
    border: 1px solid var(--accent-border);
    color: #9a3412;
    font-size: 0.78rem;
    font-weight: 700;
    margin-bottom: 1.25rem;
  }
  .hero-title {
    display: flex;
    flex-direction: column;
    font-size: clamp(2.1rem, 4vw, 3.1rem);
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -0.03em;
    margin-bottom: 1.1rem;
  }
  .hero-title .navy {
    color: var(--text);
  }
  .hero-title .saffron-wrap {
    display: block;
  }
  .hero-title .saffron {
    color: var(--accent);
    background: linear-gradient(180deg, transparent 62%, rgba(234, 122, 31, 0.2) 62%);
    padding: 0 0.15rem;
    border-radius: 4px;
  }
  .hero-desc {
    font-size: 1.02rem;
    color: var(--text-secondary);
    margin: 0 0 1.65rem;
    max-width: 540px;
  }
  .hero-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem;
    margin-bottom: 2rem;
  }
  .hero-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1rem;
    padding-top: 1.35rem;
    border-top: 1px solid var(--border);
  }
  .hero-stats > div + div {
    border-left: 1px solid var(--border);
    padding-left: 1rem;
  }
  @media (max-width: 600px) {
    .hero-stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .hero-stats strong {
    display: block;
    font-size: 1.15rem;
    font-weight: 800;
    color: var(--text);
  }
  .hero-stats span {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }
  .scroll-pill {
    position: absolute;
    bottom: 1.25rem;
    left: 50%;
    transform: translateX(-50%);
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.5rem 1.1rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid var(--border);
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: none;
    box-shadow: var(--shadow-sm);
  }

  /* Lower Sections */
  .section {
    padding: 3.5rem 0;
  }
  .alt-bg {
    background: #ffffff;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  .section-head {
    margin-bottom: 1.75rem;
  }
  .section-eyebrow {
    display: block;
    font-size: 0.74rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: var(--accent);
    margin-bottom: 0.35rem;
  }
  .section-head h2 {
    font-size: 1.65rem;
    margin-bottom: 0.35rem;
  }
  .section-head p {
    margin: 0;
    color: var(--text-secondary);
  }
  .grid-3 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1.25rem;
  }
  .step-card,
  .cap-card {
    margin-bottom: 0;
  }
  .step-num {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--accent);
    margin-bottom: 0.5rem;
  }
  .cap-icon {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: var(--primary-soft);
    color: var(--brand-blue);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.8rem;
  }
  .step-card p,
  .cap-card p {
    margin: 0;
    font-size: 0.9rem;
    color: var(--text-secondary);
  }
  code {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    padding: 0.05rem 0.3rem;
    border-radius: 4px;
  }
  .faq-wrap {
    max-width: 820px;
  }
  .faq-item {
    padding: 1rem 1.25rem;
    margin-bottom: 0.75rem;
  }
  .faq-trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    border: 0;
    background: transparent;
    padding: 0;
    font-family: inherit;
    font-size: 0.96rem;
    font-weight: 700;
    color: var(--text);
    cursor: pointer;
    text-align: left;
  }
  .faq-answer {
    margin: 0.75rem 0 0;
    font-size: 0.9rem;
    color: var(--text-secondary);
  }
  .site-footer {
    border-top: 1px solid var(--border);
    background: #fff;
    padding: 1.25rem 0;
    font-size: 0.84rem;
    color: var(--text-secondary);
  }
  .footer-inner {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
</style>
