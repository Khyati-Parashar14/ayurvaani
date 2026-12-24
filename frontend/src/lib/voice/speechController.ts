export type VoiceLanguage = 'en-IN' | 'hi-IN';

export type VoiceCommandAction =
  | 'next'
  | 'previous'
  | 'clear'
  | 'repeat'
  | 'submit';

export interface VoiceCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onCommand: (command: VoiceCommandAction, rawPhrase: string) => void;
  onStateChange: (listening: boolean) => void;
  onError: (message: string) => void;
}

const COMMAND_PATTERNS: Array<{ action: VoiceCommandAction; patterns: string[] }> = [
  {
    action: 'next',
    patterns: ['next', 'next question', 'go next', 'अगला', 'agla', 'aage'],
  },
  {
    action: 'previous',
    patterns: ['previous', 'back', 'go back', 'पिछला', 'pichla', 'peeche'],
  },
  {
    action: 'clear',
    patterns: ['clear', 'reset', 'erase', 'साफ', 'साफ करो', 'saaf', 'saaf karo'],
  },
  {
    action: 'repeat',
    patterns: ['repeat', 'read again', 'read question', 'दोहराओ', 'dohrao'],
  },
  {
    action: 'submit',
    patterns: ['submit', 'finish', 'complete intake', 'जमा', 'जमा करो', 'jama'],
  },
];

export function isSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition,
  );
}

export function detectVoiceCommand(phrase: string): VoiceCommandAction | null {
  const normalized = phrase.trim().toLowerCase();
  if (!normalized) return null;

  for (const entry of COMMAND_PATTERNS) {
    for (const pattern of entry.patterns) {
      if (
        normalized === pattern ||
        normalized === `command ${pattern}` ||
        normalized.endsWith(` ${pattern}`)
      ) {
        return entry.action;
      }
    }
  }
  return null;
}

export function speakQuestion(
  text: string,
  lang: VoiceLanguage,
  onStart?: () => void,
  onEnd?: () => void,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.95;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export class VoiceIntakeController {
  private recognition: any = null;
  private listening = false;
  private pausedForSpeech = false;
  private lang: VoiceLanguage = 'en-IN';
  private callbacks: VoiceCallbacks;

  constructor(callbacks: VoiceCallbacks) {
    this.callbacks = callbacks;
  }

  setLanguage(lang: VoiceLanguage) {
    this.lang = lang;
    if (this.listening) {
      this.stop();
      this.start();
    }
  }

  start() {
    if (!isSpeechSupported()) {
      this.callbacks.onError(
        'Voice input is not supported in this browser. Please type your answers.',
      );
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    this.recognition = new SpeechRecognition();
    this.recognition.lang = this.lang;
    this.recognition.continuous = true;
    this.recognition.interimResults = true;

    this.recognition.onstart = () => {
      this.listening = true;
      this.callbacks.onStateChange(true);
    };

    this.recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          const cmd = detectVoiceCommand(transcript);
          if (cmd) {
            this.callbacks.onCommand(cmd, transcript.trim());
          } else {
            this.callbacks.onTranscript(transcript.trim(), true);
          }
        } else {
          interim += transcript;
        }
      }
      if (interim.trim()) {
        this.callbacks.onTranscript(interim.trim(), false);
      }
    };

    this.recognition.onerror = (event: any) => {
      if (event.error === 'network') {
        this.callbacks.onError(
          'Voice recognition network error: the browser speech service is unreachable (common in Edge or offline). Try Google Chrome on localhost or type your answers below.',
        );
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        this.callbacks.onError(`Voice recognition error: ${event.error}`);
      }
    };

    this.recognition.onend = () => {
      this.listening = false;
      this.callbacks.onStateChange(false);
    };

    this.recognition.start();
  }

  stop() {
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }
    this.listening = false;
    this.callbacks.onStateChange(false);
  }

  toggle() {
    if (this.listening) {
      this.stop();
    } else {
      this.start();
    }
  }

  /**
   * Reads a question aloud while temporarily pausing mic recognition
   * so the microphone never transcribes the speaker's own voice.
   */
  speakSafely(text: string, lang: VoiceLanguage) {
    const wasListening = this.listening || this.pausedForSpeech;
    if (this.listening) {
      this.pausedForSpeech = true;
      this.stop();
    }

    speakQuestion(
      text,
      lang,
      undefined,
      () => {
        if (wasListening) {
          this.pausedForSpeech = false;
          setTimeout(() => {
            if (!this.listening) {
              this.start();
            }
          }, 300);
        }
      },
    );
  }
}
