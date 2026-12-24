<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { apiRequest } from '$lib/api';
  import { supabase } from '$lib/supabase';
  import {
    Search,
    Sparkles,
    FileText,
    CheckCircle2,
    AlertTriangle,
  } from 'lucide-svelte';

  let loading = $state(true);
  let authenticated = $state(false);
  let loginEmail = $state('');
  let loginPassword = $state('');
  let loggingIn = $state(false);
  let profile = $state<any>(null);
  let intakes = $state<any[]>([]);
  let selected = $state<any>(null);
  let tokenSearch = $state('');
  let statusFilter = $state('');
  let triageFilter = $state('');
  let doctorNotes = $state('');
  let errorMsg = $state('');
  let successMsg = $state('');
  let savingReview = $state(false);
  let summarizing = $state(false);

  async function initDoctorPortal() {
    loading = true;
    errorMsg = '';
    if (typeof window !== 'undefined') {
      const urlTriage = new URLSearchParams(window.location.search).get('triage');
      if (urlTriage) triageFilter = urlTriage;
    }
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      authenticated = false;
      loading = false;
      return;
    }

    authenticated = true;
    try {
      profile = await apiRequest('/auth/me');
      if (profile.role !== 'doctor' && profile.role !== 'admin') {
        errorMsg = `Signed in as "${profile.role}". Please sign out and sign in with a Doctor account.`;
        loading = false;
        return;
      }
      if (profile.approval_status === 'approved' || profile.role === 'admin') {
        await fetchIntakes();
      }
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to load clinician queue.';
    } finally {
      loading = false;
    }
  }

  onMount(initDoctorPortal);

  async function handleDoctorLogin(e: SubmitEvent) {
    e.preventDefault();
    loggingIn = true;
    errorMsg = '';
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) throw error;
      await initDoctorPortal();
    } catch (err: any) {
      errorMsg = err?.message || 'Invalid email or password.';
    } finally {
      loggingIn = false;
    }
  }

  async function fetchIntakes() {
    errorMsg = '';
    const params = new URLSearchParams();
    if (tokenSearch.trim()) params.set('token', tokenSearch.trim());
    if (statusFilter) params.set('status', statusFilter);
    if (triageFilter) params.set('triage', triageFilter);
    const qs = params.toString();
    intakes = await apiRequest(`/doctor/intakes${qs ? `?${qs}` : ''}`);
    if (selected) {
      const updated = intakes.find((i) => i.id === selected.id);
      if (updated) selected = updated;
    }
  }

  function selectEncounter(enc: any) {
    selected = enc;
    doctorNotes = enc.doctor_notes || '';
    successMsg = '';
  }

  function countByStatus(st: string) {
    return intakes.filter((i) => i.status === st).length;
  }

  async function generateSummary(encounterId: string) {
    summarizing = true;
    errorMsg = '';
    try {
      await apiRequest(`/intakes/${encounterId}/summarize`, { method: 'POST' });
      successMsg = 'AI-assisted summary generated.';
      await fetchIntakes();
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to summarize.';
    } finally {
      summarizing = false;
    }
  }

  async function saveReview(e: SubmitEvent) {
    e.preventDefault();
    if (!selected) return;
    savingReview = true;
    errorMsg = '';
    successMsg = '';
    try {
      await apiRequest(`/doctor/intakes/${selected.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          doctor_notes: doctorNotes,
          status: 'reviewed',
        }),
      });
      successMsg = `Encounter ${selected.token_code} marked as reviewed.`;
      await fetchIntakes();
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to save review.';
    } finally {
      savingReview = false;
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
</script>

<div class="page-head">
  <div>
    <h1>Clinician Queue</h1>
    <p class="page-sub">Search by visit token, inspect patient history, and review AI documentation aids.</p>
  </div>
</div>

{#if errorMsg}
  <div class="alert alert-error">{errorMsg}</div>
{/if}
{#if successMsg}
  <div class="alert alert-info">{successMsg}</div>
{/if}

{#if loading}
  <div class="card">Loading clinician workspace...</div>
{:else if !authenticated}
  <div class="physician-auth-card">
    <div class="physician-auth-head">
      <div class="pa-emblem" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path d="M10 3h8v7h7v8h-7v7h-8v-7H3v-8h7V3z" fill="#ffffff" />
        </svg>
      </div>
      <h2>Physician Dashboard</h2>
      <p>Sign in to review patient summaries</p>
    </div>

    <form class="physician-auth-body" onsubmit={handleDoctorLogin}>
      {#if errorMsg}
        <div class="alert alert-error">{errorMsg}</div>
      {/if}

      <label for="docEmail">Email</label>
      <input
        id="docEmail"
        type="email"
        bind:value={loginEmail}
        placeholder="doctor@hospital.in"
        required
      />

      <label for="docPass">Password</label>
      <input
        id="docPass"
        type="password"
        bind:value={loginPassword}
        placeholder="••••••••"
        required
      />

      <button class="btn pa-submit" type="submit" disabled={loggingIn}>
        {loggingIn ? 'Signing in...' : 'Sign in'}
      </button>

      <div class="pa-foot">
        Clinical staff accounts are provisioned by the hospital administrator.
      </div>
    </form>
  </div>
{:else if profile?.role === 'doctor' && profile?.approval_status !== 'approved'}
  <div class="card alert alert-warning">
    <AlertTriangle size={18} />
    <div>
      <strong>Pending Administrator Approval</strong>
      <p style="margin:0.25rem 0 0;">
        Current status: <strong>{profile.approval_status}</strong>. Once an
        administrator verifies your medical registration, patient intakes and
        reports will appear here.
      </p>
    </div>
  </div>
{:else}
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Emergency Triage</div>
      <div class="kpi-value" style="color:#b91c1c;">{intakes.filter((i) => i.is_emergency || i.triage_level === 'emergency').length}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Encounters</div>
      <div class="kpi-value">{intakes.length}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Awaiting Review</div>
      <div class="kpi-value">{countByStatus('submitted')}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Reviewed</div>
      <div class="kpi-value">{countByStatus('reviewed')}</div>
    </div>
  </div>

  <section class="card search-bar">
    <input
      type="text"
      bind:value={tokenSearch}
      placeholder="Search by token (e.g., AV-20261223-0002)"
    />
    <select bind:value={triageFilter} onchange={fetchIntakes}>
      <option value="">All Triage Levels</option>
      <option value="emergency">Emergency Triage Desk</option>
      <option value="urgent">Urgent</option>
      <option value="normal">Normal</option>
    </select>
    <select bind:value={statusFilter} onchange={fetchIntakes}>
      <option value="">All statuses</option>
      <option value="submitted">Submitted</option>
      <option value="summarized">Summarized</option>
      <option value="reviewed">Reviewed</option>
    </select>
    <button class="btn" onclick={fetchIntakes}>
      <Search size={15} />
      Search
    </button>
  </section>

  <div class="workbench">
    <section class="card">
      <h2>Queue ({intakes.length})</h2>
      {#if intakes.length === 0}
        <p class="muted">No matching patient intakes found.</p>
      {:else}
        {#each intakes as enc}
          <button
            type="button"
            class="queue-item {selected?.id === enc.id ? 'active' : ''} {enc.is_emergency || enc.triage_level === 'emergency' ? 'emergency-item' : ''}"
            onclick={() => selectEncounter(enc)}
          >
            <div class="row">
              <strong class="token-mono">{enc.token_code}</strong>
              <div style="display:flex;gap:0.35rem;align-items:center;">
                {#if enc.is_emergency || enc.triage_level === 'emergency'}
                  <span class="badge badge-danger">EMERGENCY</span>
                {:else if enc.triage_level === 'urgent'}
                  <span class="badge badge-warning">URGENT</span>
                {/if}
                <span class="badge">{enc.status}</span>
              </div>
            </div>
            <div class="q-title">{enc.patient?.full_name || 'Patient'} — {enc.chief_complaint}</div>
            <small class="muted">{new Date(enc.created_at).toLocaleString()}</small>
          </button>
        {/each}
      {/if}
    </section>

    <section class="card">
      {#if !selected}
        <p class="muted">Select an encounter from the queue to inspect the patient chart, attached reports, and AI summary.</p>
      {:else}
        <div class="row chart-head">
          <h2 class="token-mono">Token {selected.token_code}</h2>
          <span class="badge">{selected.status}</span>
        </div>

        {#if selected.patient?.allergies}
          <div class="alert alert-warning" style="margin-top:0.85rem;">
            <AlertTriangle size={16} />
            <div><strong>Reported Allergies:</strong> {selected.patient.allergies}</div>
          </div>
        {/if}

        <div class="patient-strip">
          <div><strong>Patient:</strong> {selected.patient?.full_name} ({selected.patient?.gender || 'N/A'})</div>
          <div><strong>Medications:</strong> {selected.patient?.current_medications || 'None reported'}</div>
          <div><strong>History:</strong> {selected.patient?.medical_history || 'None reported'}</div>
        </div>

        <hr />
        <p><strong>Chief Complaint:</strong> {selected.chief_complaint}</p>
        <p><strong>Symptoms:</strong> {selected.symptoms_text}</p>
        <p class="muted meta-line">
          Duration: {selected.symptom_duration || 'N/A'} ·
          Severity: {selected.severity ?? 'N/A'}/10 ·
          Input: {selected.input_method} ({selected.input_language})
        </p>

        <div class="actions-row">
          <button
            class="btn btn-secondary btn-sm"
            disabled={summarizing}
            onclick={() => generateSummary(selected.id)}
          >
            <Sparkles size={14} />
            {summarizing
              ? 'Generating...'
              : selected.ai_summary
                ? 'Regenerate AI Summary'
                : 'Generate AI Summary'}
          </button>
        </div>

        {#if selected.ai_summary}
          <div class="ai-box">
            <span class="badge badge-warning">
              <Sparkles size={11} />
              AI Documentation Aid — Verify Clinically
            </span>
            <p class="ai-text">{selected.ai_summary.summary_overview}</p>
            {#if selected.ai_summary.suggested_doctor_questions?.length}
              <strong class="subhead">Suggested follow-up questions</strong>
              <ul class="q-list">
                {#each selected.ai_summary.suggested_doctor_questions as q}
                  <li>{q}</li>
                {/each}
              </ul>
            {/if}
            <small class="muted">{selected.ai_summary.disclaimer}</small>
          </div>
        {/if}

        {#if selected.medical_reports?.length}
          <div class="reports">
            <strong>Attached Reports:</strong>
            {#each selected.medical_reports as rep}
              <button
                class="btn btn-secondary btn-sm"
                onclick={() => openReport(rep.id)}
              >
                <FileText size={13} />
                {rep.file_name}
              </button>
            {/each}
          </div>
        {/if}

        <form onsubmit={saveReview} class="review-form">
          <label for="docNotes">Clinician Review Notes</label>
          <textarea
            id="docNotes"
            rows="3"
            bind:value={doctorNotes}
            placeholder="Record assessment or consultation notes..."
          ></textarea>
          <button class="btn" type="submit" disabled={savingReview}>
            <CheckCircle2 size={15} />
            {savingReview ? 'Saving...' : 'Mark as Reviewed'}
          </button>
        </form>
      {/if}
    </section>
  </div>
{/if}

<style>
  .page-head {
    margin-bottom: 1rem;
  }
  .page-head h1 {
    margin-bottom: 0.2rem;
  }
  .page-sub {
    margin: 0;
    font-size: 0.9rem;
    color: var(--text-secondary);
  }
  .search-bar {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr auto;
    gap: 0.75rem;
    align-items: start;
  }
  .queue-item.emergency-item {
    border-left: 4px solid #dc2626;
    background: #fef2f2;
  }
  .search-bar input,
  .search-bar select {
    margin-bottom: 0;
  }
  .workbench {
    display: grid;
    grid-template-columns: minmax(280px, 1fr) minmax(360px, 1.5fr);
    gap: 1.25rem;
    align-items: start;
  }
  @media (max-width: 820px) {
    .workbench {
      grid-template-columns: 1fr;
    }
  }
  .queue-item {
    display: block;
    width: 100%;
    text-align: left;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.85rem;
    margin-bottom: 0.6rem;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }
  .queue-item:hover {
    border-color: var(--border-strong);
  }
  .queue-item.active {
    border-color: var(--primary);
    background: var(--primary-soft);
  }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
  }
  .chart-head h2 {
    margin-bottom: 0;
  }
  .token-mono {
    font-family: var(--font-mono);
  }
  .q-title {
    margin: 0.3rem 0 0.15rem;
    font-size: 0.9rem;
    font-weight: 600;
  }
  .muted {
    color: var(--text-muted);
  }
  .patient-strip {
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.8rem 0.95rem;
    margin-top: 0.85rem;
    font-size: 0.88rem;
    display: grid;
    gap: 0.25rem;
  }
  .meta-line {
    font-size: 0.84rem;
  }
  .actions-row,
  .reports {
    margin: 0.85rem 0;
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    align-items: center;
  }
  .ai-box {
    padding: 0.95rem 1rem;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    margin: 0.85rem 0;
  }
  .ai-text {
    margin: 0.5rem 0;
    font-size: 0.92rem;
  }
  .subhead {
    font-size: 0.84rem;
  }
  .q-list {
    margin: 0.35rem 0 0.5rem;
    padding-left: 1.15rem;
    font-size: 0.88rem;
  }
  .review-form {
    margin-top: 1rem;
  }
  .physician-auth-card {
    max-width: 440px;
    margin: 2.25rem auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: var(--shadow-md);
  }
  .physician-auth-head {
    background: linear-gradient(135deg, #062852 0%, #0d4a8a 100%);
    color: #fff;
    padding: 1.65rem 1.5rem;
    text-align: center;
  }
  .pa-emblem {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.14);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.65rem;
  }
  .physician-auth-head h2 {
    color: #fff;
    margin: 0 0 0.2rem;
    font-size: 1.25rem;
  }
  .physician-auth-head p {
    margin: 0;
    font-size: 0.85rem;
    color: rgba(255, 255, 255, 0.82);
  }
  .physician-auth-body {
    padding: 1.65rem;
  }
  .pa-submit {
    width: 100%;
    padding: 0.7rem 1rem;
    margin-top: 0.25rem;
  }
  .pa-foot {
    margin-top: 1.25rem;
    padding-top: 1rem;
    border-top: 1px solid var(--border);
    text-align: center;
    font-size: 0.78rem;
    color: var(--text-muted);
  }
</style>
