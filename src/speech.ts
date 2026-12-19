// ============================================================================
// SPEECH: text-to-speech (interviewer voice) and speech-to-text (your answers)
// Both use the browser's built-in Web Speech API — no extra libraries.
// Note: in Chrome and Edge, speech-to-text audio is processed by the browser
// vendor's speech service, so it needs an internet connection.
// ============================================================================
import { useCallback, useEffect, useRef, useState } from 'react';

const hasWindow = typeof window !== 'undefined';

export const speechRecognitionSupported = () =>
  hasWindow && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechSynthesisSupported = () => hasWindow && 'speechSynthesis' in window;

// ---------------------------------------------------------------------------
// Text to speech
// ---------------------------------------------------------------------------
function chooseVoice(voices) {
  if (!voices || voices.length === 0) return null;
  const score = (v) => {
    let s = 0;
    const lang = (v.lang || '').replace('_', '-').toLowerCase();
    if (lang === 'en-in') s += 40;
    else if (lang === 'en-gb') s += 30;
    else if (lang === 'en-us') s += 25;
    else if (lang.startsWith('en')) s += 15;
    else return -1;
    if (/natural|neural|online/i.test(v.name)) s += 12;
    if (/google/i.test(v.name)) s += 8;
    if (v.localService === false) s += 2;
    return s;
  };
  return voices.reduce((best, v) => (score(v) > score(best) ? v : best), voices[0]);
}

// Chrome stops long utterances after ~15s, so speak one sentence at a time.
function splitIntoChunks(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  const sentences = clean.match(/[^.!?]+[.!?]*\s*/g) || [clean];
  const chunks = [];
  let current = '';
  for (const s of sentences) {
    if ((current + s).length > 180 && current) {
      chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export function useSpeechSynthesis() {
  const supported = speechSynthesisSupported();
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef(null);
  const tokenRef = useRef(0);
  const keepAliveRef = useRef(null); // Chrome can garbage-collect utterances mid-speech
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;
    const pick = () => {
      voiceRef.current = chooseVoice(synth.getVoices());
    };
    pick();
    synth.addEventListener?.('voiceschanged', pick);
    return () => {
      synth.removeEventListener?.('voiceschanged', pick);
      tokenRef.current++;
      clearTimers();
      synth.cancel();
    };
  }, [supported]);

  const cancel = useCallback(() => {
    tokenRef.current++;
    clearTimers();
    if (speechSynthesisSupported()) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  // Speaks `text`; calls onDone when finished — or when the browser can't speak
  // (no voices installed, blocked autoplay), so the interview never stalls.
  // onDone is not called if the speech was cancelled or replaced.
  const speak = useCallback((text, onDone) => {
    if (!speechSynthesisSupported()) {
      onDone?.();
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    clearTimers();
    const token = ++tokenRef.current;
    const chunks = splitIntoChunks(text);
    let i = 0;
    setSpeaking(true);

    const finish = () => {
      if (token !== tokenRef.current) return;
      tokenRef.current++; // late callbacks from this run must not continue it
      clearTimers();
      setSpeaking(false);
      onDone?.();
    };

    const next = () => {
      if (token !== tokenRef.current) return;
      clearTimers();
      if (i >= chunks.length) {
        finish();
        return;
      }
      const chunk = chunks[i++];
      const u = new SpeechSynthesisUtterance(chunk);
      const voice = voiceRef.current;
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = 'en-IN';
      }
      u.rate = 1;
      u.pitch = 1;
      u.onstart = () => {
        // Speech really started: replace the "never started" timer with a
        // generous "never ended" one.
        clearTimers();
        timersRef.current.push(setTimeout(next, 6000 + chunk.length * 160));
      };
      u.onend = next;
      u.onerror = next; // a failed chunk shouldn't stall the interview
      keepAliveRef.current = u;
      // No start event within 4s = nothing will be spoken (no voice, blocked).
      timersRef.current.push(
        setTimeout(() => {
          finish();
          synth.cancel();
        }, 4000)
      );
      synth.speak(u);
    };
    next();
  }, []);

  return { supported, speaking, speak, cancel };
}

// ---------------------------------------------------------------------------
// Speech to text
// ---------------------------------------------------------------------------
// onFinal(text): a finished phrase. onInterim(text): live partial text.
// onError(code): fatal problems such as 'not-allowed', 'audio-capture', 'network'.
export function useSpeechRecognition({ lang = 'en-IN', onFinal, onInterim, onError } = {}) {
  const supported = speechRecognitionSupported();
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const wantRef = useRef(false);
  const restartTimer = useRef(null);
  const handlers = useRef({});
  handlers.current = { onFinal, onInterim, onError };

  const launch = useCallback(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      if (recRef.current === rec) setListening(true);
    };
    rec.onresult = (ev) => {
      if (recRef.current !== rec) return; // a replaced session
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) {
          const t = r[0].transcript.trim();
          if (t) handlers.current.onFinal?.(t);
        } else {
          interim += r[0].transcript;
        }
      }
      handlers.current.onInterim?.(interim.trim());
    };
    rec.onerror = (ev) => {
      if (recRef.current !== rec) return;
      if (ev.error === 'no-speech' || ev.error === 'aborted') return; // harmless
      wantRef.current = false;
      setListening(false);
      handlers.current.onError?.(ev.error);
    };
    rec.onend = () => {
      if (recRef.current !== rec) return; // a replaced session ended late
      handlers.current.onInterim?.('');
      if (wantRef.current) {
        // Browsers end continuous sessions after a while — quietly resume.
        restartTimer.current = setTimeout(() => {
          if (wantRef.current) launch();
        }, 300);
      } else {
        setListening(false);
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      /* already started */
    }
  }, [lang]);

  const start = useCallback(() => {
    if (!speechRecognitionSupported() || wantRef.current) return false;
    wantRef.current = true;
    launch();
    return true;
  }, [launch]);

  const stop = useCallback(() => {
    wantRef.current = false;
    clearTimeout(restartTimer.current);
    try {
      recRef.current?.stop();
    } catch {
      /* not running */
    }
    setListening(false);
    handlers.current.onInterim?.('');
  }, []);

  useEffect(
    () => () => {
      wantRef.current = false;
      clearTimeout(restartTimer.current);
      try {
        recRef.current?.abort();
      } catch {
        /* not running */
      }
    },
    []
  );

  return { supported, listening, start, stop };
}
