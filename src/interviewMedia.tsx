// ============================================================================
// INTERVIEW MEDIA UI: readiness rows, device preview and the live self-view.
// ============================================================================
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, AlertCircle, RefreshCw } from 'lucide-react';
import { openCamera, stopStream, useMicLevel } from './media';

const PILL = {
  ok: 'bg-[#1B7F4B]/10 text-[#1B7F4B]',
  warn: 'bg-[#D97706]/10 text-[#B45309]',
  bad: 'bg-[#C62828]/10 text-[#C62828]',
  idle: 'bg-[#F3F2F1] text-[#6F6F6F]',
};

export function ReadinessRow({ icon: Icon, title, detail, pill, tone = 'idle', action }) {
  return (
    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FC] text-[#2557A7]">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#2D2D2D]">{title}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold font-heading ${PILL[tone]}`}>
              {pill}
            </span>
          </div>
          {detail && <p className="mt-0.5 text-[11px] leading-relaxed text-[#6F6F6F]">{detail}</p>}
        </div>
      </div>
      {action && <div className="shrink-0 pl-11 sm:pl-0">{action}</div>}
    </div>
  );
}

// Small camera preview + microphone level bar shown after "Check devices".
export function DevicePreview({ stream }) {
  const videoRef = useRef(null);
  const level = useMicLevel(stream);
  const hasVideo = stream && stream.getVideoTracks().length > 0;
  const hasAudio = stream && stream.getAudioTracks().length > 0;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = hasVideo ? stream : null;
    if (hasVideo) el.play?.().catch(() => {});
  }, [stream, hasVideo]);

  if (!stream) return null;
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#E4E2E0] bg-[#F8FAFD] p-3 sm:flex-row sm:items-center">
      {hasVideo && (
        <video
          ref={videoRef}
          muted
          playsInline
          className="h-24 w-32 shrink-0 rounded-lg bg-black object-cover -scale-x-100"
        />
      )}
      <div className="flex-1 space-y-1.5">
        <div className="text-[11px] font-semibold text-[#2D2D2D]">
          {hasAudio ? 'Say something — the bar should move.' : 'No microphone detected.'}
        </div>
        {hasAudio && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E4E2E0]">
            <div
              className="h-full rounded-full bg-[#1B7F4B] transition-[width] duration-75"
              style={{ width: `${Math.round(level * 100)}%` }}
            />
          </div>
        )}
        <div className="text-[11px] text-[#6F6F6F]">
          Preview stays on your device. Nothing is recorded.
        </div>
      </div>
    </div>
  );
}

// Live self-view during the interview. Video only; speech recognition uses the
// microphone separately. Stops the camera when the interview ends.
export function InterviewCameraTile({ className = '' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const tokenRef = useRef(0);
  const [state, setState] = useState('starting'); // starting | live | error
  const [message, setMessage] = useState('');

  const begin = useCallback(async () => {
    const token = ++tokenRef.current;
    setState('starting');
    try {
      const stream = await openCamera();
      if (token !== tokenRef.current) {
        stopStream(stream); // unmounted or superseded while waiting for permission
        return;
      }
      stopStream(streamRef.current);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (token !== tokenRef.current) return;
        setMessage('Your camera stopped. Check it is still connected.');
        setState('error');
      });
      setState('live');
    } catch (err) {
      if (token !== tokenRef.current) return;
      setMessage(err?.explained?.message || "Couldn't start the camera.");
      setState('error');
    }
  }, []);

  useEffect(() => {
    begin();
    return () => {
      tokenRef.current++;
      stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, [begin]);

  return (
    <div className={`relative overflow-hidden rounded-xl bg-[#0B1B3A] ${className}`}>
      <video
        ref={videoRef}
        muted
        playsInline
        className={`h-full w-full object-cover -scale-x-100 ${state === 'live' ? '' : 'invisible'}`}
      />
      {state === 'live' && (
        <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-white">
          You • camera on
        </span>
      )}
      {state !== 'live' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-white">
          {state === 'starting' ? (
            <>
              <Camera className="h-8 w-8 text-white/70" />
              <span className="text-[11px] text-white/80">Starting camera…</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-8 w-8 text-[#FCA5A5]" />
              <span className="text-[11px] text-white/90">{message}</span>
              <button
                type="button"
                onClick={begin}
                className="mt-1 flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#003A9B]"
              >
                <RefreshCw className="h-3 w-3" /> Retry
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
