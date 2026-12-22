import { t } from '/js/i18n.js';

const LANG_TO_SPEECH = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
};

const MAX_LENGTH = 1000;

/**
 * Initializes the Web Speech API microphone button on the complaint description field.
 * If the browser does not support SpeechRecognition, the placeholder stays hidden.
 */
export function initVoiceInput({ placeholderEl, textareaEl, statusEl }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition || !placeholderEl || !textareaEl) {
    return;
  }

  placeholderEl.hidden = false;
  placeholderEl.innerHTML = `
    <button type="button" id="voiceInputBtn" class="btn-voice" aria-pressed="false">
      <span class="voice-dot" aria-hidden="true"></span>
      <span aria-hidden="true">🎤</span>
      <span id="voiceBtnLabel" data-i18n="report.voiceSpeak">${t('report.voiceSpeak', 'Speak')}</span>
    </button>
  `;

  const btn = document.getElementById('voiceInputBtn');
  const labelEl = document.getElementById('voiceBtnLabel');

  let recognition = null;
  let isListening = false;

  function setStatus(msg, isError = false) {
    if (!statusEl) return;
    if (!msg) {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.className = 'text-muted';
    } else {
      statusEl.hidden = false;
      statusEl.textContent = msg;
      statusEl.className = isError ? 'field-error' : 'text-muted';
    }
  }

  function updateListeningUI(listening) {
    isListening = listening;
    btn.classList.toggle('is-listening', listening);
    btn.setAttribute('aria-pressed', String(listening));
    labelEl.textContent = listening
      ? t('report.voiceListening', 'Listening... Tap to stop')
      : t('report.voiceSpeak', 'Speak');
  }

  function stopListening() {
    if (recognition && isListening) {
      recognition.stop();
    }
    updateListeningUI(false);
  }

  btn.addEventListener('click', () => {
    if (isListening) {
      stopListening();
      return;
    }

    setStatus('');
    const currentLang = localStorage.getItem('gp_lang') || 'en';
    recognition = new SpeechRecognition();
    recognition.lang = LANG_TO_SPEECH[currentLang] || 'en-IN';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => {
      updateListeningUI(true);
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();

      if (!transcript) return;

      const existing = textareaEl.value;
      const separator = existing && !/\s$/.test(existing) ? ' ' : '';
      const combined = `${existing}${separator}${transcript}`.slice(0, MAX_LENGTH);
      textareaEl.value = combined;
      textareaEl.dispatchEvent(new Event('input', { bubbles: true }));
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatus(
          t('report.voiceErrPermission', 'Microphone permission was denied. Please allow access or type your complaint.'),
          true
        );
      } else if (event.error === 'no-speech') {
        setStatus(t('report.voiceErrNoSpeech', 'No speech was detected. Please try again.'), true);
      } else if (event.error === 'language-not-supported') {
        setStatus(
          t('report.voiceErrUnsupportedLang', 'Voice input is not supported for this language in your browser. Please type your complaint.'),
          true
        );
      } else {
        setStatus(t('report.voiceErrGeneric', 'Voice input could not start. Please type your complaint.'), true);
      }
      updateListeningUI(false);
    };

    recognition.onend = () => {
      updateListeningUI(false);
    };

    try {
      recognition.start();
    } catch {
      setStatus(t('report.voiceErrGeneric', 'Voice input could not start. Please type your complaint.'), true);
      updateListeningUI(false);
    }
  });

  window.addEventListener('gp:langchange', () => {
    if (isListening) {
      stopListening();
    } else {
      labelEl.textContent = t('report.voiceSpeak', 'Speak');
    }
  });
}
