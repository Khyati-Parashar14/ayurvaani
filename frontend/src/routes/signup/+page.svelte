<script lang="ts">
  import { goto } from '$app/navigation';
  import { supabase } from '$lib/supabase';

  let fullName = '';
  let email = '';
  let password = '';
  let role: 'patient' | 'doctor' = 'patient';
  let specialization = '';
  let licenseNumber = '';
  let loading = false;
  let errorMsg = '';
  let successMsg = '';

  async function handleSignup() {
    errorMsg = '';
    successMsg = '';
    loading = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role,
            ...(role === 'doctor'
              ? { specialization, license_number: licenseNumber }
              : {})
          }
        }
      });
      if (error) throw error;

      if (data.session) {
        goto(role === 'doctor' ? '/doctor' : '/patient');
      } else {
        successMsg =
          'Account created! Please confirm your email if required, then sign in.';
      }
    } catch (err: any) {
      errorMsg = err.message || 'Unable to create account.';
    } finally {
      loading = false;
    }
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-slate-50 p-6">
  <div class="w-full max-w-lg">
    <div class="mb-6 text-center">
      <a href="/" class="inline-flex items-center gap-2 text-[#0D7377] font-bold text-lg">
        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D7377] text-white text-xs">
          AV
        </span>
        AyurVaani
      </a>
      <h1 class="mt-4 text-2xl font-bold text-slate-900">Create your account</h1>
      <p class="mt-1 text-sm text-slate-600">
        Doctor accounts require administrator approval before accessing patient records.
      </p>
    </div>

    <form on:submit|preventDefault={handleSignup} class="card p-6 sm:p-7 space-y-4">
      {#if errorMsg}
        <div class="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {errorMsg}
        </div>
      {/if}
      {#if successMsg}
        <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          {successMsg}
        </div>
      {/if}

      <div>
        <span class="label">I am registering as a</span>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            on:click={() => (role = 'patient')}
            class="rounded-xl border px-3 py-2.5 text-sm font-semibold transition cursor-pointer {role ===
            'patient'
              ? 'border-[#0D7377] bg-[#E6F4F4] text-[#0D7377]'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}"
          >
            Patient
          </button>
          <button
            type="button"
            on:click={() => (role = 'doctor')}
            class="rounded-xl border px-3 py-2.5 text-sm font-semibold transition cursor-pointer {role ===
            'doctor'
              ? 'border-[#0D7377] bg-[#E6F4F4] text-[#0D7377]'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}"
          >
            Doctor
          </button>
        </div>
      </div>

      <div>
        <label for="fullName" class="label">Full name</label>
        <input id="fullName" type="text" required bind:value={fullName} class="input" placeholder="Dr. Priya Verma / Aarav Sharma" />
      </div>

      <div>
        <label for="email" class="label">Email address</label>
        <input id="email" type="email" required bind:value={email} class="input" placeholder="you@ayurvaani.test" />
      </div>

      <div>
        <label for="password" class="label">Password (min 6 characters)</label>
        <input id="password" type="password" minlength="6" required bind:value={password} class="input" />
      </div>

      {#if role === 'doctor'}
        <div class="grid sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
          <div>
            <label for="spec" class="label">Specialization</label>
            <input id="spec" type="text" required bind:value={specialization} class="input" placeholder="Internal Medicine" />
          </div>
          <div>
            <label for="license" class="label">License Number</label>
            <input id="license" type="text" required bind:value={licenseNumber} class="input" placeholder="MCI-2026-0042" />
          </div>
        </div>
      {/if}

      <button type="submit" disabled={loading} class="btn-primary w-full !py-2.5 mt-2">
        {loading ? 'Creating account...' : 'Create Account'}
      </button>
    </form>

    <p class="mt-5 text-center text-sm text-slate-600">
      Already have an account?
      <a href="/login" class="font-semibold text-[#0D7377] hover:underline">Sign in</a>
    </p>
  </div>
</div>
