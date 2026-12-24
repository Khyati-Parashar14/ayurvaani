<script lang="ts">
  import { Mic, Square } from 'lucide-svelte';

  export let value = '';
  export let lang: 'en-IN' | 'hi-IN' = 'en-IN';
  export let onUsedVoice: () => void = () => {};

  let listening = false;
  let errorMsg = '';
  let recognition: any = null;

  const isSupported = () =>
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  function toggleVoice() {
    errorMsg = '';
    if (!isSupported()) {
      errorMsg = 'Voice input is not supported in this browser. Please use Chrome or Edge.';
      return;
    }

    if (listening && recognition) {
      recognition.stop();
      listening = false;
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.continuous = true;

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += `${event.results[i][0].transcript} `;
        }
      }
      const trimmed = transcript.trim();
      if (trimmed) {
        value = `${value}${value ? ' ' : ''}${trimmed}`;
        onUsedVoice();
      }
    };

    recognition.onerror = (event: any) => {
      errorMsg = `Microphone error: ${event.error}`;
      listening = false;
    };

    recognition.onend = () => {
      listening = false;
    };

    recognition.start();
    listening = true;
  }
</script>

<div class="mt-2.5 flex flex-wrap items-center gap-2">
  <select
    bind:value={lang}
    aria-label="Voice input language"
    class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
  >
    <option value="en-IN">English (IN)</option>
    <option value="hi-IN">हिन्दी (Hindi)</option>
  </select>

  <button
    type="button"
    on:click={toggleVoice}
    class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer {listening
      ? 'bg-rose-600 text-white hover:bg-rose-700'
      : 'bg-[#E6F4F4] text-[#0D7377] hover:bg-[#d2ecec]'}"
  >
    {#if listening}
      <Square class="h-3.5 w-3.5 fill-current" />
      <span>Stop Recording</span>
    {:else}
      <Mic class="h-3.5 w-3.5" />
      <span>Speak Symptoms</span>
    {/if}
  </button>

  {#if listening}
    <span class="text-xs font-medium text-rose-600">Listening ({lang})...</span>
  {/if}
  {#if errorMsg}
    <p class="text-xs text-rose-600">{errorMsg}</p>
  {/if}
</div>
