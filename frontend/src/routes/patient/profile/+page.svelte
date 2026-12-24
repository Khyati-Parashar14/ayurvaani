<script lang="ts">
  import { onMount } from 'svelte';
  import { apiFetch } from '$lib/api';
  import type { Profile } from '$lib/types';

  let form = {
    full_name: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    medical_history: '',
    allergies: '',
    current_medications: ''
  };
  let loading = true;
  let saving = false;
  let message = '';
  let errorMsg = '';

  onMount(async () => {
    try {
      const p = await apiFetch<Profile>('/profiles/me');
      form = {
        full_name: p.full_name || '',
        phone: p.phone || '',
        date_of_birth: p.date_of_birth || '',
        gender: p.gender || '',
        medical_history: p.medical_history || '',
        allergies: p.allergies || '',
        current_medications: p.current_medications || ''
      };
    } catch (err: any) {
      errorMsg = err.message || 'Failed to load profile.';
    } finally {
      loading = false;
    }
  });

  async function saveProfile() {
    saving = true;
    message = '';
    errorMsg = '';
    try {
      const payload = {
        ...form,
        date_of_birth: form.date_of_birth || undefined
      };
      await apiFetch('/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      message = 'Medical profile updated successfully.';
    } catch (err: any) {
      errorMsg = err.message || 'Failed to update profile.';
    } finally {
      saving = false;
    }
  }
</script>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6">
  <div class="flex items-center justify-between mb-6">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Digital Medical Profile</h1>
      <p class="mt-1 text-sm text-slate-600">
        Keep your medical history, allergies, and medications up to date for your doctor.
      </p>
    </div>
    <a href="/patient" class="btn-secondary !py-1.5">Back</a>
  </div>

  {#if loading}
    <div class="card p-8 text-center text-sm text-slate-500">Loading profile...</div>
  {:else}
    <form on:submit|preventDefault={saveProfile} class="card p-6 sm:p-8 space-y-5">
      {#if errorMsg}
        <div class="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {errorMsg}
        </div>
      {/if}
      {#if message}
        <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          {message}
        </div>
      {/if}

      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label for="name" class="label">Full Name</label>
          <input id="name" type="text" required bind:value={form.full_name} class="input" />
        </div>
        <div>
          <label for="phone" class="label">Phone Number</label>
          <input id="phone" type="text" bind:value={form.phone} class="input" placeholder="+91-9876543210" />
        </div>
        <div>
          <label for="dob" class="label">Date of Birth</label>
          <input id="dob" type="date" bind:value={form.date_of_birth} class="input" />
        </div>
        <div>
          <label for="gender" class="label">Gender</label>
          <select id="gender" bind:value={form.gender} class="input">
            <option value="">Select</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>
        </div>
      </div>

      <div>
        <label for="history" class="label">Medical History (past conditions, surgeries)</label>
        <textarea
          id="history"
          rows="3"
          bind:value={form.medical_history}
          class="input"
          placeholder="e.g., Mild seasonal asthma, hypertension since 2021"
        ></textarea>
      </div>

      <div>
        <label for="allergies" class="label">Allergies (medications, food, environmental)</label>
        <textarea
          id="allergies"
          rows="2"
          bind:value={form.allergies}
          class="input"
          placeholder="e.g., Penicillin, Sulfa drugs"
        ></textarea>
      </div>

      <div>
        <label for="meds" class="label">Current Medications</label>
        <textarea
          id="meds"
          rows="2"
          bind:value={form.current_medications}
          class="input"
          placeholder="e.g., Salbutamol inhaler PRN, Vitamin D3 weekly"
        ></textarea>
      </div>

      <div class="flex justify-end gap-2.5 pt-2">
        <a href="/patient" class="btn-secondary">Cancel</a>
        <button type="submit" disabled={saving} class="btn-primary">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </form>
  {/if}
</div>
