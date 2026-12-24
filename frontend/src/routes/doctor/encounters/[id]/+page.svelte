<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { apiFetch } from '$lib/api';
  import type { Encounter } from '$lib/types';
  import StatusBadge from '$lib/components/StatusBadge.svelte';
  import AiDisclaimerBanner from '$lib/components/AiDisclaimerBanner.svelte';
  import { AlertTriangle, FileText, Sparkles, ExternalLink, CheckCircle2 } from 'lucide-svelte';

  let encounter: Encounter | null = null;
  let doctorNotes = '';
  let loading = true;
  let generatingAi = false;
  let savingReview = false;
  let message = '';
  let errorMsg = '';

  $: id = $page.params.id;

  async function loadEncounter() {
    loading = true;
    errorMsg = '';
    try {
      encounter = await apiFetch<Encounter>(`/encounters/${id}`);
      doctorNotes = encounter.doctor_notes || '';
    } catch (err: any) {
      errorMsg = err.message || 'Unable to load encounter.';
    } finally {
      loading = false;
    }
  }

  onMount(loadEncounter);

  async function generateSummary() {
    generatingAi = true;
    errorMsg = '';
    message = '';
    try {
      const updated = await apiFetch<Encounter>(`/encounters/${id}/summarize`, {
        method: 'POST'
      });
      if (encounter) {
        encounter = {
          ...encounter,
          ai_summary: updated.ai_summary,
          ai_generated_at: updated.ai_generated_at,
          status: updated.status
        };
      }
      message = 'AI-assisted summary generated.';
    } catch (err: any) {
      errorMsg = err.message || 'Failed to generate AI summary.';
    } finally {
      generatingAi = false;
    }
  }

  async function openReport(reportId: string) {
    try {
      const res = await apiFetch<{ signed_url: string }>(`/reports/${reportId}/signed-url`);
      window.open(res.signed_url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      errorMsg = err.message || 'Unable to open medical report.';
    }
  }

  async function saveReview() {
    savingReview = true;
    errorMsg = '';
    message = '';
    try {
      const updated = await apiFetch<Encounter>(`/encounters/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ doctor_notes: doctorNotes })
      });
      if (encounter) {
        encounter = {
          ...encounter,
          doctor_notes: updated.doctor_notes,
          reviewed_at: updated.reviewed_at,
          status: updated.status
        };
      }
      message = 'Encounter marked as reviewed.';
    } catch (err: any) {
      errorMsg = err.message || 'Failed to save review.';
    } finally {
      savingReview = false;
    }
  }
</script>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
  <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
    <div>
      <a href="/doctor" class="text-xs font-semibold text-[#0D7377] hover:underline">
        &larr; Back to Review Queue
      </a>
      <h1 class="mt-1 text-2xl font-bold text-slate-900">
        {encounter?.chief_complaint || 'Case Review'}
      </h1>
    </div>
    {#if encounter}
      <StatusBadge status={encounter.status} />
    {/if}
  </div>

  {#if errorMsg}
    <div class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      {errorMsg}
    </div>
  {/if}
  {#if message}
    <div class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center gap-1.5">
      <CheckCircle2 class="h-4 w-4" />
      <span>{message}</span>
    </div>
  {/if}

  {#if loading}
    <div class="card p-10 text-center text-sm text-slate-500">Loading patient record...</div>
  {:else if encounter}
    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Left Pane: Patient Info, Original Submission & Reports -->
      <div class="space-y-6">
        <div class="card p-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Patient Background
          </h2>
          <p class="mt-2 text-lg font-bold text-slate-900">
            {encounter.patient?.full_name || 'Patient'}
          </p>
          <p class="text-xs text-slate-500">{encounter.patient?.email || ''}</p>

          {#if encounter.patient?.allergies}
            <div class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle class="h-4 w-4 shrink-0 mt-0.5" />
              <span><strong>Allergies:</strong> {encounter.patient.allergies}</span>
            </div>
          {/if}

          <dl class="mt-4 grid gap-3 text-sm">
            <div>
              <dt class="text-xs font-medium text-slate-500">Medical History</dt>
              <dd class="text-slate-800 mt-0.5">
                {encounter.patient?.medical_history || 'None reported'}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Current Medications</dt>
              <dd class="text-slate-800 mt-0.5">
                {encounter.patient?.current_medications || 'None reported'}
              </dd>
            </div>
          </dl>
        </div>

        <div class="card p-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Original Patient Submission
          </h2>
          <div class="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
            <span class="rounded-full bg-slate-100 px-2.5 py-1">
              Duration: {encounter.symptom_duration || 'Not specified'}
            </span>
            <span class="rounded-full bg-slate-100 px-2.5 py-1">
              Severity: {encounter.severity ? `${encounter.severity}/10` : 'N/A'}
            </span>
            <span class="rounded-full bg-slate-100 px-2.5 py-1 uppercase">
              {encounter.input_method} ({encounter.input_language})
            </span>
          </div>
          <p class="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {encounter.symptoms_text}
          </p>
        </div>

        <div class="card p-6">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
            <FileText class="h-4 w-4 text-[#0D7377]" />
            Uploaded Medical Reports
          </h2>
          {#if !encounter.reports || encounter.reports.length === 0}
            <p class="mt-3 text-sm text-slate-500">No reports uploaded for this encounter.</p>
          {:else}
            <ul class="mt-3 space-y-2">
              {#each encounter.reports as report}
                <li class="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm">
                  <div>
                    <p class="font-medium text-slate-800">{report.file_name}</p>
                    <p class="text-[11px] text-slate-500">
                      {(report.file_size_bytes / 1024).toFixed(0)} KB • Private Signed Access
                    </p>
                  </div>
                  <button
                    type="button"
                    on:click={() => openReport(report.id)}
                    class="btn-secondary !py-1 !px-2.5 !text-xs"
                  >
                    <span>Open</span>
                    <ExternalLink class="h-3 w-3" />
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      </div>

      <!-- Right Pane: AI Summary + Doctor Review Notes -->
      <div class="space-y-6">
        <div class="card p-6 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-semibold uppercase tracking-wide text-[#0D7377] flex items-center gap-1.5">
              <Sparkles class="h-4 w-4" />
              AI-Assisted Summary
            </h2>
            <button
              type="button"
              disabled={generatingAi}
              on:click={generateSummary}
              class="btn-primary !py-1.5 !px-3 !text-xs"
            >
              {generatingAi
                ? 'Generating...'
                : encounter.ai_summary
                  ? 'Regenerate Summary'
                  : 'Generate Summary'}
            </button>
          </div>

          <AiDisclaimerBanner />

          {#if encounter.ai_summary}
            <div class="space-y-4 text-sm">
              <div>
                <h3 class="text-xs font-semibold text-slate-500 uppercase">Chief Complaint</h3>
                <p class="mt-1 text-slate-900 font-medium">
                  {encounter.ai_summary.chief_complaint_summary}
                </p>
              </div>

              {#if encounter.ai_summary.symptom_highlights?.length}
                <div>
                  <h3 class="text-xs font-semibold text-slate-500 uppercase">Key Highlights</h3>
                  <ul class="mt-1 list-disc pl-5 space-y-1 text-slate-800">
                    {#each encounter.ai_summary.symptom_highlights as bullet}
                      <li>{bullet}</li>
                    {/each}
                  </ul>
                </div>
              {/if}

              <div>
                <h3 class="text-xs font-semibold text-slate-500 uppercase">Timeline & Severity</h3>
                <p class="mt-1 text-slate-800">{encounter.ai_summary.timeline_and_severity}</p>
              </div>

              {#if encounter.ai_summary.red_flags_to_verify?.length}
                <div class="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <h3 class="text-xs font-semibold text-amber-900 uppercase">
                    Potential Red Flags to Verify
                  </h3>
                  <ul class="mt-1 list-disc pl-5 text-xs text-amber-900 space-y-0.5">
                    {#each encounter.ai_summary.red_flags_to_verify as rf}
                      <li>{rf}</li>
                    {/each}
                  </ul>
                </div>
              {/if}

              {#if encounter.ai_summary.suggested_clarifying_questions?.length}
                <div>
                  <h3 class="text-xs font-semibold text-slate-500 uppercase">
                    Suggested Clarifying Questions
                  </h3>
                  <ul class="mt-1 list-disc pl-5 space-y-1 text-slate-700">
                    {#each encounter.ai_summary.suggested_clarifying_questions as q}
                      <li>{q}</li>
                    {/each}
                  </ul>
                </div>
              {/if}
            </div>
          {:else}
            <p class="py-6 text-center text-sm text-slate-500">
              No AI summary generated yet. Click <strong>Generate Summary</strong> to organize this intake with Google Gemini.
            </p>
          {/if}
        </div>

        <form on:submit|preventDefault={saveReview} class="card p-6 space-y-4">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Doctor Review Notes
          </h2>
          <textarea
            rows="4"
            required
            bind:value={doctorNotes}
            placeholder="Record your clinical assessment, follow-up plan, or notes after verifying the patient record and reports..."
            class="input"
          ></textarea>
          <div class="flex justify-end">
            <button type="submit" disabled={savingReview} class="btn-primary">
              {savingReview ? 'Saving...' : 'Save & Mark Reviewed'}
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}
</div>
