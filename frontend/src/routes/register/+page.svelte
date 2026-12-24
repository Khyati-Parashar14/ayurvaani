<script lang="ts">
  import { goto } from '$app/navigation';
  import { supabase } from '$lib/supabase';
  import { apiRequest } from '$lib/api';
  import {
    User,
    Stethoscope,
    Mail,
    Phone,
    Lock,
    Award,
    ArrowRight,
    ShieldCheck,
  } from 'lucide-svelte';

  let fullName = $state('');
  let email = $state('');
  let password = $state('');
  let phone = $state('');
  let role = $state<'patient' | 'doctor'>('patient');
  let specialization = $state('');
  let licenseNumber = $state('');
  let loading = $state(false);
  let errorMsg = $state('');
  let infoMsg = $state('');

  async function handleRegister(e: SubmitEvent) {
    e.preventDefault();
    loading = true;
    errorMsg = '';
    infoMsg = '';

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      });
      if (error) throw error;

      if (data.session) {
        await apiRequest('/auth/bootstrap', {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName.trim(),
            requested_role: role,
            phone: phone.trim(),
            specialization: role === 'doctor' ? specialization.trim() : undefined,
            license_number: role === 'doctor' ? licenseNumber.trim() : undefined,
          }),
        });
        goto(role === 'doctor' ? '/doctor' : '/patient');
      } else {
        infoMsg =
          'Account created. Please check your email to confirm your address before signing in.';
      }
    } catch (err: any) {
      errorMsg = err?.message || 'Registration failed.';
    } finally {
      loading = false;
    }
  }
</script>

<div class="auth-split">
  <aside class="auth-brand-panel">
    <div>
      <div class="panel-badge">
        <ShieldCheck size={14} />
        <span>AyurVaani Registration</span>
      </div>
      <h2>Join the connected OPD workflow.</h2>
      <p>
        Patients get instant voice-guided intake and visit tokens. Doctors
        submit credentials for administrator verification before reviewing
        records.
      </p>
    </div>

    <div class="role-preview">
      <div class="rp-card {role === 'patient' ? 'active' : ''}">
        <User size={18} />
        <div>
          <strong>Patient Account</strong>
          <span>Submit symptoms by voice or touch, upload lab reports, and get an <code>AV-Token</code>.</span>
        </div>
      </div>
      <div class="rp-card {role === 'doctor' ? 'active' : ''}">
        <Stethoscope size={18} />
        <div>
          <strong>Clinician Account</strong>
          <span>Search encounters by token, review AI drafts, and sign clinical notes after approval.</span>
        </div>
      </div>
    </div>

    <div class="panel-foot">
      <span>Protected by Supabase Auth &amp; Row-Level Security</span>
    </div>
  </aside>

  <section class="auth-form-panel">
    <div class="form-head">
      <h1>Create account</h1>
      <p>Choose your role and enter your details below.</p>
    </div>

    {#if errorMsg}
      <div class="alert alert-error">{errorMsg}</div>
    {/if}
    {#if infoMsg}
      <div class="alert alert-info">{infoMsg}</div>
    {/if}

    <form onsubmit={handleRegister}>
      <label>Account type</label>
      <div class="role-toggle">
        <button
          type="button"
          class="role-btn {role === 'patient' ? 'active' : ''}"
          onclick={() => (role = 'patient')}
        >
          <User size={16} />
          <span>Patient</span>
        </button>
        <button
          type="button"
          class="role-btn {role === 'doctor' ? 'active' : ''}"
          onclick={() => (role = 'doctor')}
        >
          <Stethoscope size={16} />
          <span>Doctor</span>
        </button>
      </div>

      <label for="fullName">Full name</label>
      <div class="input-wrap">
        <User size={16} class="input-icon" />
        <input id="fullName" type="text" bind:value={fullName} placeholder="Dr. / Patient Name" required />
      </div>

      <div class="two-col">
        <div>
          <label for="email">Email address</label>
          <div class="input-wrap">
            <Mail size={16} class="input-icon" />
            <input id="email" type="email" bind:value={email} placeholder="you@clinic.org" required />
          </div>
        </div>
        <div>
          <label for="phone">Phone</label>
          <div class="input-wrap">
            <Phone size={16} class="input-icon" />
            <input id="phone" type="tel" bind:value={phone} placeholder="+91..." />
          </div>
        </div>
      </div>

      <label for="password">Password (minimum 6 characters)</label>
      <div class="input-wrap">
        <Lock size={16} class="input-icon" />
        <input
          id="password"
          type="password"
          bind:value={password}
          minlength="6"
          placeholder="Create a strong password"
          required
        />
      </div>

      {#if role === 'doctor'}
        <div class="two-col">
          <div>
            <label for="specialization">Specialization</label>
            <div class="input-wrap">
              <Stethoscope size={16} class="input-icon" />
              <input
                id="specialization"
                type="text"
                bind:value={specialization}
                placeholder="General Medicine"
                required
              />
            </div>
          </div>
          <div>
            <label for="license">Medical License No.</label>
            <div class="input-wrap">
              <Award size={16} class="input-icon" />
              <input
                id="license"
                type="text"
                bind:value={licenseNumber}
                placeholder="NMC / State Reg."
                required
              />
            </div>
          </div>
        </div>
      {/if}

      <button class="btn btn-full" type="submit" disabled={loading}>
        <span>{loading ? 'Creating account...' : 'Create Account'}</span>
        <ArrowRight size={16} />
      </button>
    </form>

    <p class="footer-link">
      Already registered? <a href="/login">Sign in</a>
    </p>
  </section>
</div>

<style>
  .auth-split {
    display: grid;
    grid-template-columns: 0.95fr 1.15fr;
    max-width: 980px;
    margin: 1.5rem auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: var(--shadow-md);
  }
  @media (max-width: 840px) {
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
    gap: 1.75rem;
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
    margin-bottom: 1rem;
  }
  .auth-brand-panel h2 {
    color: #fff;
    font-size: 1.55rem;
    line-height: 1.2;
    margin-bottom: 0.6rem;
  }
  .auth-brand-panel p {
    margin: 0;
    font-size: 0.9rem;
    color: rgba(255, 255, 255, 0.82);
  }
  .role-preview {
    display: grid;
    gap: 0.75rem;
  }
  .rp-card {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.85rem;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.12);
    transition: all 0.15s ease;
  }
  .rp-card.active {
    background: rgba(255, 255, 255, 0.18);
    border-color: rgba(255, 255, 255, 0.45);
  }
  .rp-card strong {
    display: block;
    font-size: 0.86rem;
  }
  .rp-card span {
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.8);
  }
  .rp-card code {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    background: rgba(255, 255, 255, 0.18);
    padding: 0.05rem 0.25rem;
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
    margin: 0 0 1.25rem;
    font-size: 0.9rem;
    color: var(--text-secondary);
  }
  .role-toggle {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
    margin-bottom: 1rem;
  }
  .role-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    padding: 0.6rem;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: var(--surface-subtle);
    color: var(--text-secondary);
    font-family: inherit;
    font-weight: 600;
    font-size: 0.88rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .role-btn.active {
    background: var(--primary-soft);
    border-color: var(--primary);
    color: var(--primary);
  }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  @media (max-width: 560px) {
    .two-col {
      grid-template-columns: 1fr;
    }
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
    margin-bottom: 0;
  }
  .btn-full {
    width: 100%;
    padding: 0.7rem 1rem;
    margin-top: 0.4rem;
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
</style>
