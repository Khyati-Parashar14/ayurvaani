<script lang="ts">
  import { goto } from '$app/navigation';
  import { apiFetch } from '$lib/api';
  import VoiceInput from '$lib/components/VoiceInput.svelte';
  import AiDisclaimerBanner from '$lib/components/AiDisclaimerBanner.svelte';
  import type { Encounter } from '$lib/types';
  import { Upload, CheckCircle2 } from 'lucide-svelte';

  let chiefComplaint = '';
  let symptomsText = '';
  let symptomDuration = '';
  let severity = 5;
  let lang: 'en-IN' | 'hi-IN' = 'en-IN';
  let usedVoice = false;
  let selectedFiles: File[] = [];
  let generateAiNow = true;

  let submitting = false;
  let statusText = '';
  let errorMsg = '';

  function handleFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      selectedFiles = Array.from(input.files);
    }
  }

  async function submitIntake() {
    errorMsg = '';
    submitting = true;
    statusText = 'Saving symptom intake...';

    try {
      const encounter = await apiFetch<Encounter>('/encounters', {
        method: 'POST',
        body: JSON.stringify({
          chief_complaint: chiefComplaint,
          symptoms_text: symptomsText,
          symptom_duration: symptomDuration || undefined,
          severity: Number(severity),
          input_language: lang,
          input_method: usedVoice ? 'mixed' : 'text'
        })
      });

      for (const file of selectedFiles) {
        statusText = `Uploading ${file.name}...`;
        const formData = new FormData();
        formData.append('file', file);
        await apiFetch(`/reports/${encounter.id}`, {
          method: 'POST',
          body: formData
        });
      }

      if (generateAiNow) {
        statusText = 'Generating AI-assisted documentation summary...';
        await apiFetch(`/encounters/${encounter.id}/summarize`, {
          method: 'POST'
        }).catch(() => {
          // Non-fatal: doctor can trigger summarization later
        });
      }

      goto('/patient');
    } catch (err: any) {
      errorMsg = err.message || 'Failed to submit intake.';
    } finally {
      submitting = false;
      statusText = '';
    }
  }
</script>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6">
  <div class="flex items-center justify-between mb-6">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Smart Patient Intake</h1>
      <p class="mt-1 text-sm text-slate-600">
        Type or dictate your symptoms in English or Hindi, and attach relevant medical reports.
      </p>
    </div>
    <a href="/patient" class="btn-secondary !py-1.5">Back</a>
  </div>

  <form on:submit|preventDefault={submitIntake} class="card p-6 sm:p-8 space-y-6">
    {#if errorMsg}
      <div class="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
        {errorMsg}
      </div>
    {/if}

    <div>
      <label for="complaint" class="label">Chief Complaint</label>
      <input
        id="complaint"
        type="text"
        required
        bind:value={chiefComplaint}
        placeholder="e.g., Persistent dry cough and mild fever"
        class="input"
      />
    </div>

    <div>
      <label for="symptoms" class="label">Describe Your Symptoms</label>
      <textarea
        id="symptoms"
        rows="5"
        required
        bind:value={symptomsText}
        placeholder="Describe when it started, what makes it better or worse, and any other symptoms..."
        class="input"
      ></textarea>
      <VoiceInput
        bind:value={symptomsText}
        bind:lang
        onUsedVoice={() => (usedVoice = true)}
      />
      {#if usedVoice}
        <p class="mt-1.5 text-xs text-emerald-700 flex items-center gap-1">
          <CheckCircle2 class="h-3.5 w-3.5" />
          Voice transcript added ({lang})
        </p>
      {/if}
    </div>

    <div class="grid sm:grid-cols-2 gap-4">
      <div>
        <label for="duration" class="label">Duration</label>
        <input
          id="duration"
          type="text"
          bind:value={symptomDuration}
          placeholder="e.g., 4 days, 2 weeks"
          class="input"
        />
      </div>
      <div>
        <label for="severity" class="label">Severity: {severity} / 10</label>
        <input
          id="severity"
          type="range"
          min="1"
          max="10"
          bind:value={severity}
          class="mt-2.5 w-full accent-[#0D7377]"
        />
        <div class="flex justify-between text-[11px] text-slate-500 mt-1">
          <span>Mild (1)</span>
          <span>Moderate (5)</span>
          <span>Severe (10)</span>
        </div>
      </div>
    </div>

    <div>
      <label for="reports" class="label">Upload Medical Reports (optional — PDF, PNG, JPEG, max 10 MB each)</label>
      <label
        for="reports"
        class="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center cursor-pointer hover:border-[#0D7377] transition"
      >
        <Upload class="h-6 w-6 text-[#0D7377]" />
        <span class="mt-2 text-sm font-medium text-slate-700">
          Click to choose lab reports or prescriptions
        </span>
        <span class="mt-1 text-xs text-slate-500">
          Stored privately in Supabase Storage with controlled doctor access
        </span>
        <input
          id="reports"
          type="file"
          multiple
          accept=".pdf,image/png,image/jpeg"
          on:change={handleFileChange}
          class="hidden"
        />
      </label>

      {#if selectedFiles.length > 0}
        <ul class="mt-2.5 space-y-1 text-xs text-slate-700">
          {#each selectedFiles as f}
            <li class="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-1.5">
              <span>{f.name}</span>
              <span class="text-slate-500">{(f.size / 1024).toFixed(0)} KB</span>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <div class="space-y-3">
      <label class="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
        <input type="checkbox" bind:checked={generateAiNow} class="accent-[#0D7377]" />
        <span>Generate an AI-assisted structured summary for doctor review on submit</span>
      </label>
      <AiDisclaimerBanner />
    </div>

    <div class="flex items-center justify-between pt-2">
      <span class="text-xs text-[#0D7377] font-medium">{statusText}</span>
      <div class="flex gap-2.5">
        <a href="/patient" class="btn-secondary">Cancel</a>
        <button type="submit" disabled={submitting} class="btn-primary">
          {submitting ? 'Submitting...' : 'Submit Intake'}
        </button>
      </div>
    </div>
  </form>
</div>
