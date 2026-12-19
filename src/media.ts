// ============================================================================
// CAMERA + MICROPHONE HELPERS
// Permission prompts, friendly error messages, a permission-status hook and a
// mic level meter hook. Nothing here records or uploads audio/video.
// ============================================================================
import { useCallback, useEffect, useRef, useState } from 'react';

// status: 'granted' | 'prompt' | 'denied' | 'missing' | 'busy' | 'unsupported' | 'unknown'
export function explainMediaError(err, what = 'camera') {
  const name = err?.name || '';
  if (name === 'unsupported') {
    return {
      status: 'unsupported',
      message: `This browser can't access the ${what}. Use a recent Chrome, Edge, Safari or Firefox over HTTPS.`,
    };
  }
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return {
      status: 'denied',
      message: `${cap(what)} access is blocked. Click the camera/lock icon in the address bar, choose Allow, then try again.`,
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return { status: 'missing', message: `No ${what} was found on this device.` };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return {
      status: 'busy',
      message: `Your ${what} is being used by another app or tab. Close it and try again.`,
    };
  }
  return { status: 'error', message: `Couldn't start the ${what}. Please try again.` };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function mediaDevicesOrThrow() {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    const e = new Error('unsupported');
    e.name = 'unsupported';
    throw e;
  }
  return navigator.mediaDevices;
}

// Video-only stream (used by Face ID and the interview self-view).
export async function openCamera() {
  const md = mediaDevicesOrThrow();
  try {
    return await md.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
  } catch (err) {
    err.explained = explainMediaError(err, 'camera');
    throw err;
  }
}

export function stopStream(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}

// Ask for camera and microphone together (one prompt). If that fails, try each
// on its own so one missing/blocked device doesn't hide the other.
export async function probeDevices() {
  let md;
  try {
    md = mediaDevicesOrThrow();
  } catch (err) {
    const e = explainMediaError(err, 'camera');
    return { camera: e.status, mic: e.status, cameraMessage: e.message, micMessage: e.message, stream: null };
  }

  try {
    const stream = await md.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: true,
    });
    return { camera: 'granted', mic: 'granted', cameraMessage: '', micMessage: '', stream };
  } catch {
    /* fall through to individual requests */
  }

  const out = { camera: 'error', mic: 'error', cameraMessage: '', micMessage: '', stream: null };
  const tracks = [];
  try {
    const v = await md.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    tracks.push(...v.getTracks());
    out.camera = 'granted';
  } catch (err) {
    const e = explainMediaError(err, 'camera');
    out.camera = e.status;
    out.cameraMessage = e.message;
  }
  try {
    const a = await md.getUserMedia({ audio: true, video: false });
    tracks.push(...a.getTracks());
    out.mic = 'granted';
  } catch (err) {
    const e = explainMediaError(err, 'microphone');
    out.mic = e.status;
    out.micMessage = e.message;
  }
  out.stream = tracks.length ? new MediaStream(tracks) : null;
  return out;
}

// Live permission status where the browser supports querying it (Chrome/Edge);
// elsewhere it stays 'unknown' until a request succeeds or fails.
export function useDevicePermissions() {
  const [camera, setCamera] = useState('unknown');
  const [mic, setMic] = useState('unknown');

  useEffect(() => {
    let disposed = false;
    const statuses = [];
    const watch = (name, setter) => {
      try {
        navigator.permissions
          ?.query({ name })
          .then((status) => {
            if (disposed) return;
            const apply = () => setter(status.state);
            apply();
            status.onchange = apply;
            statuses.push(status);
          })
          .catch(() => {});
      } catch {
        /* permission name not supported */
      }
    };
    watch('camera', setCamera);
    watch('microphone', setMic);
    return () => {
      disposed = true;
      statuses.forEach((s) => (s.onchange = null));
    };
  }, []);

  return { camera, mic, setCamera, setMic };
}

// 0..1 loudness of a stream's audio track, for the "is my mic working?" meter.
export function useMicLevel(stream) {
  const [level, setLevel] = useState(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const hasAudio = stream && stream.getAudioTracks().length > 0;
    if (!hasAudio) {
      setLevel(0);
      return undefined;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return undefined;
    const ctx = new Ctx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(rafRef.current);
      try {
        source.disconnect();
        ctx.close();
      } catch {
        /* already closed */
      }
    };
  }, [stream]);

  return level;
}

// Combines the live permission status (where supported) with the result of the
// last explicit request, and owns the short-lived preview stream used by the
// "Check camera & microphone" panel. Call stopPreview() before starting the
// interview so the mic is free for speech recognition.
export function useDeviceReadiness() {
  const perms = useDevicePermissions();
  const [probed, setProbed] = useState({
    camera: 'unknown',
    mic: 'unknown',
    cameraMessage: '',
    micMessage: '',
  });
  const [stream, setStream] = useState(null);
  const [busy, setBusy] = useState(false);
  const streamRef = useRef(null);

  const stopPreview = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  }, []);

  const request = useCallback(async () => {
    setBusy(true);
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
    const res = await probeDevices();
    streamRef.current = res.stream;
    setStream(res.stream);
    setProbed({
      camera: res.camera,
      mic: res.mic,
      cameraMessage: res.cameraMessage,
      micMessage: res.micMessage,
    });
    setBusy(false);
    return res;
  }, []);

  useEffect(
    () => () => {
      stopStream(streamRef.current);
      streamRef.current = null;
    },
    []
  );

  // Another flow (e.g. Face ID) just got access, so no need to ask again.
  const markGranted = useCallback((kind) => {
    setProbed((p) => ({ ...p, [kind]: 'granted', [`${kind}Message`]: '' }));
  }, []);

  const resolve = (live, last) => {
    if (live === 'unknown') return last;
    if (live === 'granted' && (last === 'missing' || last === 'unsupported')) return last;
    return live;
  };

  return {
    camera: resolve(perms.camera, probed.camera),
    mic: resolve(perms.mic, probed.mic),
    cameraMessage: probed.cameraMessage,
    micMessage: probed.micMessage,
    stream,
    busy,
    request,
    stopPreview,
    markGranted,
  };
}

// Re-renders on an interval so "verified N minutes ago" style checks stay fresh.
export function useNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
