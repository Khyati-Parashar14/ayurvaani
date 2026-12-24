<script lang="ts">
  import { goto } from '$app/navigation';
  import { supabase } from '$lib/supabase';
  import { apiRequest } from '$lib/api';
  import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Mic,
    Ticket,
    ShieldCheck,
    KeyRound,
  } from 'lucide-svelte';

  let email = $state('');
  let password = $state('');
  let showPassword = $state(false);
  let loading = $state(false);
  let errorMsg = $state('');
  let infoMsg = $state('');

  async function handleLogin(e: SubmitEvent) {
    e.preventDefault();
    loading = true;
    errorMsg = '';
    infoMsg = '';

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      const profile = await apiRequest('/auth/me');
      if (profile.role === 'doctor') goto('/doctor');
      else if (profile.role === 'admin') goto('/admin');
      else goto('/patient');
    } catch (err: any) {
      errorMsg = err?.message || 'Sign in failed.';
    } finally {
      loading = false;
    }
  }

  async function handleResetPassword() {
    if (!email.trim()) {
      errorMsg = 'Enter your email address first to receive a password reset link.';
      return;
    }
    errorMsg = '';
    infoMsg = '';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      errorMsg = error.message;
    } else {
      infoMsg = 'Password recovery email sent if an account exists for that address.';
    }
  }
</script>

<div class="auth-split">
  <!-- Left: Clinical Context Panel -->
  <aside class="auth-brand-panel">
    <div class="panel-top">
      <div class="panel-badge">
        <ShieldCheck size={14} />
        <span>AyurVaani OPD Platform</span>
      </div>
      <h2>Voice-first intake &amp; clinician triage.</h2>
      <p>
        Sign in to access your patient intake kiosk, review queue tokens, or
        verify clinical documentation drafts.
      </p>
    </div>

    <div class="panel-features">
      <div class="pf-item">
        <div class="pf-icon"><Mic size={16} /></div>
        <div>
          <strong>Bilingual Voice Intake</strong>
          <span>Speak symptoms in English or Hindi with hands-free commands.</span>
        </div>
      </div>
      <div class="pf-item">
        <div class="pf-icon"><Ticket size={16} /></div>
        <div>
          <strong>Instant Visit Tokens</strong>
          <span>Atomic <code>AV-YYYYMMDD-NNNN</code> queue tracking per visit.</span>
        </div>
      </div>
      <div class="pf-item">
        <div class="pf-icon"><ShieldCheck size={16} /></div>
        <div>
          <strong>Role-Isolated Records</strong>
          <span>Supabase RLS + private signed-URL medical report storage.</span>
        </div>
      </div>
    </div>

    <div class="panel-foot">
      <span>Protected by Supabase Auth · Non-diagnostic AI documentation</span>
    </div>
  </aside>

  <!-- Right: Sign In Form -->
  <section class="auth-form-panel">
    <div class="form-head">
      <h1>Welcome back</h1>
      <p>Sign in to your patient, doctor, or administrator account.</p>
    </div>

    {#if errorMsg}
      <div class="alert alert-error">{errorMsg}</div>
    {/if}
    {#if infoMsg}
      <div class="alert alert-info">{infoMsg}</div>
    {/if}

    <form onsubmit={handleLogin}>
      <label for="email">Email address</label>
      <div class="input-wrap">
        <Mail size={16} class="input-icon" />
        <input
          id="email"
          type="email"
          bind:value={email}
          placeholder="you@clinic.org"
          required
        />
      </div>

      <label for="password">Password</label>
      <div class="input-wrap">
        <Lock size={16} class="input-icon" />
        <input
          id="password"
          type={showPassword ? 'text' : 'password'}
          bind:value={password}
          placeholder="Enter your password"
          required
        />
        <button
          type="button"
          class="eye-btn"
          aria-label="Toggle password visibility"
          onclick={() => (showPassword = !showPassword)}
        >
          {#if showPassword}
            <EyeOff size={16} />
          {:else}
            <Eye size={16} />
          {/if}
        </button>
      </div>

      <div class="auth-actions">
        <button class="btn btn-full" type="submit" disabled={loading}>
          <span>{loading ? 'Signing in...' : 'Sign in to Portal'}</span>
          <ArrowRight size={16} />
        </button>
        <button
          type="button"
          class="btn btn-secondary btn-full"
          onclick={handleResetPassword}
        >
          <KeyRound size={15} />
          <span>Send password reset link</span>
        </button>
      </div>
    </form>
  </section>
</div>

<style>
  .auth-split {
    display: grid;
    grid-template-columns: 1fr 1.05fr;
    max-width: 960px;
    margin: 1.75rem auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: var(--shadow-md);
  }
  @media (max-width: 820px) {
    .auth-split {
      grid-template-columns: 1fr;
    }
  }
  .auth-brand-panel {
    background: linear-gradient(155deg, #0a2540 0%, #133b66 100%);
    color: #fff;
    padding: 2.25rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 2rem;
  }
  .panel-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.28rem 0.7rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    margin-bottom: 1rem;
  }
  .auth-brand-panel h2 {
    color: #fff;
    font-size: 1.6rem;
    line-height: 1.2;
    margin-bottom: 0.6rem;
  }
  .panel-top p {
    margin: 0;
    font-size: 0.9rem;
    color: rgba(255, 255, 255, 0.82);
  }
  .panel-features {
    display: grid;
    gap: 1rem;
  }
  .pf-item {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
  }
  .pf-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.14);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .pf-item strong {
    display: block;
    font-size: 0.88rem;
  }
  .pf-item span {
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.78);
  }
  .pf-item code {
    font-family: var(--font-mono);
    font-size: 0.74rem;
    background: rgba(255, 255, 255, 0.15);
    padding: 0.05rem 0.3rem;
    border-radius: 4px;
  }
  .panel-foot {
    font-size: 0.76rem;
    color: rgba(255, 255, 255, 0.65);
    border-top: 1px solid rgba(255, 255, 255, 0.15);
    padding-top: 0.9rem;
  }

  .auth-form-panel {
    padding: 2.25rem;
  }
  .form-head h1 {
    font-size: 1.55rem;
    margin-bottom: 0.25rem;
  }
  .form-head p {
    margin: 0 0 1.4rem;
    font-size: 0.9rem;
    color: var(--text-secondary);
  }
  .input-wrap {
    position: relative;
    margin-bottom: 0.95rem;
  }
  .input-wrap :global(.input-icon) {
    position: absolute;
    left: 0.8rem;
    top: 50%;
    transform: translateY(-50%);
    color: var(--text-muted);
    pointer-events: none;
  }
  .input-wrap input {
    padding-left: 2.45rem;
    padding-right: 2.45rem;
    margin-bottom: 0;
  }
  .eye-btn {
    position: absolute;
    right: 0.65rem;
    top: 50%;
    transform: translateY(-50%);
    border: 0;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    padding: 0.2rem;
    display: inline-flex;
  }
  .auth-actions {
    display: grid;
    gap: 0.65rem;
    margin-top: 1.25rem;
  }
  .btn-full {
    width: 100%;
    padding: 0.68rem 1rem;
  }
  .footer-link {
    margin-top: 1.25rem;
    margin-bottom: 0;
    font-size: 0.88rem;
    color: var(--text-secondary);
    text-align: center;
  }
  .footer-link a {
    color: var(--primary);
    font-weight: 600;
    text-decoration: none;
  }
  .footer-link a:hover {
    text-decoration: underline;
  }
</style>
