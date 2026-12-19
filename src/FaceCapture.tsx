// ============================================================================
// FACE CAPTURE — one component for both enrolling a face and verifying it.
//   mode="enroll": consent → position → liveness → scan N samples → save
//   mode="verify": position → liveness → scan → compare to the enrolled face
// The camera is opened only after the user presses Start and is always stopped
// when this component finishes or unmounts. No images are stored or uploaded.
// ============================================================================
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScanFace, ShieldCheck, AlertCircle, RefreshCw, CheckCircle2, Lock } from 'lucide-react';
import {
  loadFaceApi,
  detectorOptions,
  assessFraming,
  createLivenessDetector,
  matchFace,
  toStored,
  yawRatio,
  ENROLL_SAMPLES,
  VERIFY_SAMPLES,
} from './face';
import { openCamera, stopStream } from './media';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

const STEPS = [
  { key: 'align', label: 'Position' },
  { key: 'liveness', label: 'Liveness' },
  { key: 'scan', label: 'Scan' },
];

const TONE_RING = {
  info: 'border-white/80',
  warn: 'border-[#D97706]',
  ok: 'border-[#1B7F4B]',
  bad: 'border-[#C62828]',
  live: 'border-[#4C8DFF]',
};

export default function FaceCapture({
  mode,
  enrolled = [],
  onSuccess,
  onCancel,
  cancelLabel = 'Cancel',
}) {
  const isEnroll = mode === 'enroll';
  const [phase, setPhase] = useState('intro'); // intro | loading | align | liveness | scan | success | failed
  const [hint, setHint] = useState('');
  const [tone, setTone] = useState('info');
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState(0);
  const [turns, setTurns] = useState({ left: false, right: false });
  const [failure, setFailure] = useState('');
  const [attempts, setAttempts] = useState(0);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const runRef = useRef(0);
  const mountedRef = useRef(true);
  const doneTimer = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const enrolledRef = useRef(enrolled);
  enrolledRef.current = enrolled;

  const stopCamera = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  // Start fetching the model while the person reads the intro, so Start feels quick.
  useEffect(() => {
    loadFaceApi().catch(() => {});
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runRef.current++;
      clearTimeout(doneTimer.current);
      stopCamera();
    };
  }, [stopCamera]);

  const fail = useCallback(
    (message) => {
      stopCamera();
      setFailure(message);
      setTone('bad');
      setPhase('failed');
    },
    [stopCamera]
  );

  const start = useCallback(async () => {
    const token = ++runRef.current;
    const alive = () => mountedRef.current && token === runRef.current;
    setFailure('');
    setProgress(0);

    try {
      // 1. Camera (permission prompt happens here) and model.
      setPhase('loading');
      setTone('info');
      setHint('Starting camera…');
      if (!streamRef.current) {
        const stream = await openCamera();
        if (!alive()) {
          stopStream(stream);
          return;
        }
        streamRef.current = stream;
      }
      const video = videoRef.current;
      video.srcObject = streamRef.current;
      await video.play().catch(() => {});

      setHint('Loading face model… (first time only)');
      const faceapi = await loadFaceApi();
      if (!alive()) return;
      const opts = detectorOptions(faceapi);
      const detect = () => faceapi.detectAllFaces(video, opts).withFaceLandmarks();

      // 2. Get the face centred, alone and steady.
      setPhase('align');
      setTone('info');
      setHint('Looking for your face…');
      let steady = 0;
      while (alive() && steady < 6) {
        const dets = await detect();
        if (!alive()) return;
        if (dets.length === 0) {
          steady = 0;
          setTone('warn');
          setHint('No face found. Face the camera in good light.');
        } else if (dets.length > 1) {
          steady = 0;
          setTone('warn');
          setHint('Only one person should be in the frame.');
        } else {
          const framing = assessFraming(dets[0].detection.box, video.videoWidth, video.videoHeight);
          if (framing === 'far') {
            steady = 0;
            setTone('warn');
            setHint('Move a little closer.');
          } else if (framing === 'close') {
            steady = 0;
            setTone('warn');
            setHint('Move back a little.');
          } else if (framing === 'offcenter') {
            steady = 0;
            setTone('warn');
            setHint('Centre your face in the oval.');
          } else {
            steady++;
            setTone('info');
            setHint('Hold still…');
          }
        }
        await nextFrame();
      }
      if (!alive()) return;

      // 3. Liveness: a photo can't turn its head. Ask for a slow turn both ways.
      setPhase('liveness');
      setTone('live');
      setHint('Slowly turn your head left, then right.');
      setTurns({ left: false, right: false });
      const liveness = createLivenessDetector();
      const t0 = performance.now();
      let passed = false;
      while (alive() && performance.now() - t0 < 20000) {
        const dets = await detect();
        if (!alive()) return;
        if (dets.length === 1) {
          const state = liveness.update(dets[0].landmarks);
          setTurns((prev) =>
            prev.left === state.left && prev.right === state.right
              ? prev
              : { left: state.left, right: state.right }
          );
          if (state.passed) {
            passed = true;
            break;
          }
        }
        await nextFrame();
      }
      if (!alive()) return;
      if (!passed) {
        fail("We couldn't confirm a live person. Turn your head slowly left and right, then try again.");
        return;
      }

      // 4. Scan: collect several descriptors from live frames.
      setPhase('scan');
      setTone('info');
      setHint('Look straight at the camera.');
      const need = isEnroll ? ENROLL_SAMPLES : VERIFY_SAMPLES;
      const samples = [];
      const t1 = performance.now();
      let lastTaken = 0;
      while (alive() && samples.length < need && performance.now() - t1 < 20000) {
        const dets = await faceapi
          .detectAllFaces(video, opts)
          .withFaceLandmarks()
          .withFaceDescriptors();
        if (!alive()) return;
        const now = performance.now();
        if (dets.length === 1) {
          const d = dets[0];
          const framing = assessFraming(d.detection.box, video.videoWidth, video.videoHeight);
          const yaw = yawRatio(d.landmarks);
          const frontal = yaw > 0.36 && yaw < 0.64;
          if (framing === 'ok' && frontal) {
            setTone('info');
            setHint('Scanning… keep looking at the camera.');
            if (now - lastTaken >= 350) {
              samples.push(toStored(d.descriptor));
              lastTaken = now;
              setProgress(samples.length / need);
            }
          } else {
            setTone('warn');
            setHint('Look straight at the camera, centred in the oval.');
          }
        } else {
          setTone('warn');
          setHint(dets.length === 0 ? 'No face found.' : 'Only one person should be in the frame.');
        }
        await nextFrame();
      }
      if (!alive()) return;
      if (samples.length < need) {
        fail('We could not get a clear scan. Make sure your face is well lit and facing the camera.');
        return;
      }

      // 5. Enroll or compare.
      if (isEnroll) {
        stopCamera();
        setTone('ok');
        setHint('Face ID is set up.');
        setPhase('success');
        doneTimer.current = setTimeout(() => {
          if (mountedRef.current) onSuccessRef.current({ descriptors: samples });
        }, 900);
        return;
      }

      const result = matchFace(enrolledRef.current, samples);
      if (result.matched) {
        stopCamera();
        setTone('ok');
        setHint("Verified. It's you.");
        setPhase('success');
        doneTimer.current = setTimeout(() => {
          if (mountedRef.current) onSuccessRef.current({ score: result.score });
        }, 900);
      } else {
        setAttempts((n) => n + 1);
        fail("This face doesn't match the one registered for this account.");
      }
    } catch (err) {
      if (!alive()) return;
      const msg =
        err?.explained?.message ||
        (err?.name === 'unsupported'
          ? "This browser can't access the camera. Use a recent Chrome, Edge, Safari or Firefox over HTTPS."
          : 'Something went wrong while loading face verification. Check your connection and try again.');
      fail(msg);
    }
  }, [fail, isEnroll, stopCamera]);

  const running = ['loading', 'align', 'liveness', 'scan'].includes(phase);
  const stepIndex = STEPS.findIndex((s) => s.key === phase);

  return (
    <div className="space-y-4">
      {/* Camera viewport */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0B1B3A]">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`h-full w-full object-cover -scale-x-100 ${running ? '' : 'invisible'}`}
        />

        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
            {phase === 'success' ? (
              <CheckCircle2 className="h-14 w-14 text-[#4ADE80]" />
            ) : phase === 'failed' ? (
              <AlertCircle className="h-14 w-14 text-[#FCA5A5]" />
            ) : (
              <ScanFace className="h-14 w-14 text-white/80" />
            )}
            <span className="text-xs text-white/80">
              {phase === 'success'
                ? hint
                : phase === 'failed'
                ? 'Camera turned off'
                : 'Camera is off until you press Start'}
            </span>
          </div>
        )}

        {running && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={`h-[80%] w-[52%] rounded-[50%] border-4 transition-colors shadow-[0_0_0_9999px_rgba(0,0,0,0.38)] ${TONE_RING[tone]}`}
            />
          </div>
        )}

        {phase === 'loading' && (
          <div className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-2 text-center text-xs text-white">
            {hint}
          </div>
        )}
      </div>

      {/* Steps */}
      {(running || phase === 'success') && (
        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {STEPS.map((s, i) => {
            const done = phase === 'success' || (stepIndex >= 0 && i < stepIndex);
            const active = i === stepIndex;
            return (
              <span
                key={s.key}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold font-heading ${
                  done
                    ? 'bg-[#1B7F4B]/10 text-[#1B7F4B]'
                    : active
                    ? 'bg-[#2557A7] text-white'
                    : 'bg-[#F3F2F1] text-[#6F6F6F]'
                }`}
              >
                {done ? '✓ ' : `${i + 1}. `}
                {s.label}
              </span>
            );
          })}
        </div>
      )}

      {/* Live hint */}
      {running && phase !== 'loading' && (
        <p
          className={`text-center text-sm font-semibold ${
            tone === 'warn' ? 'text-[#B45309]' : 'text-[#003A9B]'
          }`}
          role="status"
          aria-live="polite"
        >
          {hint}
        </p>
      )}

      {phase === 'liveness' && (
        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {[
            { key: 'left', label: '◀ Left' },
            { key: 'right', label: 'Right ▶' },
          ].map((t) => (
            <span
              key={t.key}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold font-heading transition-colors ${
                turns[t.key] ? 'bg-[#1B7F4B]/10 text-[#1B7F4B]' : 'bg-[#F3F2F1] text-[#6F6F6F]'
              }`}
            >
              {turns[t.key] ? '✓ ' : ''}
              {t.label}
            </span>
          ))}
        </div>
      )}

      {phase === 'scan' && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E2E0]">
          <div
            className="h-full rounded-full bg-[#2557A7] transition-all"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      )}

      {/* Failure */}
      {phase === 'failed' && (
        <div className="space-y-2 rounded-xl border border-[#C62828]/30 bg-[#C62828]/10 p-3.5 text-xs text-[#C62828]">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="font-semibold">{failure}</span>
          </div>
          {!isEnroll && attempts >= 2 && (
            <p className="pl-6 text-[#6F6F6F]">
              If this is your account and your appearance has changed, reset Face ID from Settings.
            </p>
          )}
        </div>
      )}

      {/* Intro copy + consent */}
      {phase === 'intro' && (
        <div className="space-y-3 text-xs text-[#6F6F6F]">
          <p>
            {isEnroll
              ? 'We scan your face once so only you can take interviews on this profile. The scan takes about 10 seconds.'
              : 'Look at the camera to confirm it’s you before the interview starts. This takes about 10 seconds.'}
          </p>
          {isEnroll && (
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E4E2E0] bg-[#F8FAFD] p-3 text-[#2D2D2D]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#2557A7]"
              />
              <span>
                I agree to HireMate saving a numeric <strong>face template</strong> (not my photo) in this
                browser to confirm my identity before mock interviews. I can delete it any time in
                Settings.
              </span>
            </label>
          )}
          <p className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Your video is analysed on your device and is never recorded or uploaded.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        {onCancel && phase !== 'success' && (
          <button
            type="button"
            onClick={() => {
              runRef.current++;
              stopCamera();
              onCancel();
            }}
            className="rounded-full border border-[#E4E2E0] bg-white px-5 py-2.5 text-xs font-semibold text-[#2D2D2D] hover:bg-[#F3F2F1]"
          >
            {cancelLabel}
          </button>
        )}
        {phase === 'intro' && (
          <button
            type="button"
            onClick={start}
            disabled={isEnroll && !consent}
            className="flex items-center justify-center gap-2 rounded-full bg-[#2557A7] px-6 py-2.5 text-xs font-semibold text-white font-heading hover:bg-[#1D4486] disabled:opacity-40"
          >
            <ScanFace className="h-4 w-4" />
            {isEnroll ? 'Start face setup' : 'Start verification'}
          </button>
        )}
        {phase === 'failed' && (
          <button
            type="button"
            onClick={start}
            className="flex items-center justify-center gap-2 rounded-full bg-[#2557A7] px-6 py-2.5 text-xs font-semibold text-white font-heading hover:bg-[#1D4486]"
          >
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
        )}
        {running && (
          <span className="flex items-center justify-center gap-1.5 text-xs text-[#6F6F6F]">
            <ShieldCheck className="h-4 w-4 text-[#2557A7]" /> Analysing on your device
          </span>
        )}
      </div>
    </div>
  );
}
