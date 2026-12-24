<script lang="ts">
  import { supabase } from '$lib/supabase';

  let email = '';
  let loading = false;
  let errorMsg = '';
  let sent = false;

  async function handleReset() {
    errorMsg = '';
    loading = true;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`
      });
      if (error) throw error;
      sent = true;
    } catch (err: any) {
      errorMsg = err.message || 'Could not send reset email.';
    } finally {
      loading = false;
    }
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-slate-50 p-6">
  <div class="w-full max-w-md">
    <h1 class="text-2xl font-bold text-slate-900">Reset your password</h1>
    <p class="mt-1.5 text-sm text-slate-600">
      Enter your account email and we will send a recovery link.
    </p>

    <form on:submit|preventDefault={handleReset} class="card mt-6 p-6 space-y-4">
      {#if errorMsg}
        <div class="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {errorMsg}
        </div>
      {/if}
      {#if sent}
        <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          Recovery link sent to <strong>{email}</strong>. Check your inbox.
        </div>
      {/if}

      <div>
        <label for="email" class="label">Email address</label>
        <input id="email" type="email" required bind:value={email} class="input" />
      </div>

      <button type="submit" disabled={loading} class="btn-primary w-full">
        {loading ? 'Sending...' : 'Send Recovery Link'}
      </button>
    </form>

    <p class="mt-5 text-center text-sm text-slate-600">
      <a href="/login" class="font-semibold text-[#0D7377] hover:underline">Back to Sign In</a>
    </p>
  </div>
</div>
