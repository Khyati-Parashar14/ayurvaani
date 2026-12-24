<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { apiRequest } from '$lib/api';
  import { supabase } from '$lib/supabase';
  import { CheckCircle2, XCircle } from 'lucide-svelte';

  let loading = $state(true);
  let doctors = $state<any[]>([]);
  let errorMsg = $state('');
  let successMsg = $state('');

  onMount(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      goto('/login');
      return;
    }

    try {
      const me = await apiRequest('/auth/me');
      if (me.role !== 'admin') {
        goto('/');
        return;
      }
      await loadDoctors();
    } catch (err: any) {
      errorMsg = err?.message || 'Access denied.';
    } finally {
      loading = false;
    }
  });

  async function loadDoctors() {
    doctors = await apiRequest('/admin/doctors');
  }

  function countStatus(st: string) {
    return doctors.filter((d) => d.approval_status === st).length;
  }

  async function setApproval(
    doctorId: string,
    approval_status: 'approved' | 'rejected' | 'pending',
  ) {
    errorMsg = '';
    successMsg = '';
    try {
      await apiRequest(`/admin/doctors/${doctorId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approval_status }),
      });
      successMsg = `Doctor status updated to ${approval_status}.`;
      await loadDoctors();
    } catch (err: any) {
      errorMsg = err?.message || 'Failed to update approval status.';
    }
  }
</script>

<div class="page-head">
  <div>
    <h1>Doctor Credentialing</h1>
    <p class="page-sub">Review and approve clinician registrations before granting patient record access.</p>
  </div>
</div>

{#if errorMsg}
  <div class="alert alert-error">{errorMsg}</div>
{/if}
{#if successMsg}
  <div class="alert alert-info">{successMsg}</div>
{/if}

{#if loading}
  <div class="card">Loading doctor registrations...</div>
{:else}
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Total Clinicians</div>
      <div class="kpi-value">{doctors.length}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Pending Approval</div>
      <div class="kpi-value">{countStatus('pending')}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Approved</div>
      <div class="kpi-value">{countStatus('approved')}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Rejected</div>
      <div class="kpi-value">{countStatus('rejected')}</div>
    </div>
  </div>

  <section class="card table-wrap">
    {#if doctors.length === 0}
      <p class="muted">No doctor registrations found.</p>
    {:else}
      <table>
        <thead>
          <tr>
            <th>Clinician</th>
            <th>Email</th>
            <th>Specialization</th>
            <th>License No.</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {#each doctors as doc}
            <tr>
              <td><strong>{doc.full_name}</strong></td>
              <td>{doc.email}</td>
              <td>{doc.specialization || '—'}</td>
              <td class="mono">{doc.license_number || '—'}</td>
              <td>
                <span
                  class="badge {doc.approval_status === 'approved'
                    ? 'badge-success'
                    : doc.approval_status === 'rejected'
                      ? 'badge-danger'
                      : 'badge-warning'}"
                >
                  {doc.approval_status}
                </span>
              </td>
              <td class="actions">
                <button
                  class="btn btn-sm"
                  disabled={doc.approval_status === 'approved'}
                  onclick={() => setApproval(doc.id, 'approved')}
                >
                  <CheckCircle2 size={14} />
                  Approve
                </button>
                <button
                  class="btn btn-danger btn-sm"
                  disabled={doc.approval_status === 'rejected'}
                  onclick={() => setApproval(doc.id, 'rejected')}
                >
                  <XCircle size={14} />
                  Reject
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>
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
  .table-wrap {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }
  th {
    text-align: left;
    font-size: 0.76rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
    padding: 0.65rem 0.5rem;
    border-bottom: 1px solid var(--border-strong);
  }
  td {
    text-align: left;
    padding: 0.75rem 0.5rem;
    border-bottom: 1px solid var(--border);
  }
  .mono {
    font-family: var(--font-mono);
  }
  .actions {
    display: flex;
    gap: 0.5rem;
  }
  .muted {
    color: var(--text-muted);
    margin: 0;
  }
</style>
