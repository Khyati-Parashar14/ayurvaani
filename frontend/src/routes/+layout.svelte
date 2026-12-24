<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { supabase } from '$lib/supabase';
  import { apiRequest } from '$lib/api';
  import { LogOut, Stethoscope, ClipboardList, ShieldCheck } from 'lucide-svelte';

  let { children } = $props();

  let userEmail = $state<string | null>(null);
  let userRole = $state<string | null>(null);

  async function syncUser(sessionOverride?: any) {
    let session = sessionOverride;
    if (session === undefined) {
      const { data } = await supabase.auth.getSession();
      session = data.session;
    }
    if (!session) {
      userEmail = null;
      userRole = null;
      return;
    }
    userEmail = session.user.email || null;
    try {
      const profile = await apiRequest('/auth/me', {}, session.access_token);
      userRole = profile.role;
    } catch {
      userRole = null;
    }
  }

  onMount(() => {
    syncUser();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncUser(session);
    });
    return () => subscription.unsubscribe();
  });

  async function handleSignOut() {
    await supabase.auth.signOut();
    userEmail = null;
    userRole = null;
    goto('/login');
  }

  const isHome = $derived($page.url.pathname === '/');
</script>

<header class="topbar">
  <div class="container topbar-inner">
    <a href="/" class="brand">
      <span class="brand-cross" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path d="M10 3h8v7h7v8h-7v7h-8v-7H3v-8h7V3z" fill="#1e56a0" />
          <path d="M10 10h8v8h-8v-8z" fill="#0a2540" opacity="0.22" />
        </svg>
      </span>
      <div class="brand-text">
        <span class="brand-name">AYURVAANI</span>
        <span class="brand-sub">PATIENT INTAKE PLATFORM</span>
      </div>
    </a>

    <nav class="nav">
      {#if userEmail}
        {#if userRole === 'patient'}
          <a href="/patient" class="nav-link">
            <ClipboardList size={15} />
            Patient Kiosk
          </a>
        {:else if userRole === 'doctor'}
          <a href="/doctor" class="nav-link">
            <Stethoscope size={15} />
            Doctor Portal
          </a>
        {:else if userRole === 'admin'}
          <a href="/doctor" class="nav-link">
            <Stethoscope size={15} />
            Doctor Portal
          </a>
        {/if}

        <div class="user-pill">
          <span class="user-email">{userEmail}</span>
          {#if userRole}
            <span class="badge">{userRole}</span>
          {/if}
        </div>

        <button class="btn btn-secondary btn-sm" onclick={handleSignOut}>
          <LogOut size={14} />
          Sign out
        </button>
      {:else}
        <a href="/#workflow" class="nav-link">Workflow</a>
        <a href="/#capabilities" class="nav-link">Capabilities</a>
        <a href="/#faq" class="nav-link">FAQ</a>
      {/if}
    </nav>
  </div>
</header>

{#if isHome}
  <main>
    {@render children()}
  </main>
{:else}
  <main class="container">
    {@render children()}
  </main>
{/if}

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border);
  }
  .topbar-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 0.7rem;
    padding-bottom: 0.7rem;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.65rem;
    text-decoration: none;
    color: var(--text);
  }
  .brand-cross {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.1;
  }
  .brand-name {
    font-weight: 800;
    font-size: 1rem;
    letter-spacing: 0.04em;
    color: var(--text);
  }
  .brand-sub {
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--text-muted);
    margin-top: 2px;
  }
  .nav {
    display: flex;
    align-items: center;
    gap: 1.2rem;
    flex-wrap: wrap;
  }
  .nav-link {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--text-secondary);
    text-decoration: none;
    font-weight: 600;
    font-size: 0.86rem;
    transition: color 0.15s ease;
  }
  .nav-link:hover {
    color: var(--text);
  }
  .user-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.55rem;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 999px;
  }
  .user-email {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--text-secondary);
  }
</style>
