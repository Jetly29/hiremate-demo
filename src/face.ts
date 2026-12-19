// ============================================================================
// FACE ID HELPERS
// Client-side face detection + recognition (loaded lazily so the ~1.3 MB
// library and ~7 MB of model weights are only fetched when Face ID is used).
//
// What is stored: a handful of 128-number face "descriptors" per account —
// not photos. Descriptors are kept in this browser's localStorage in the demo.
// In production they should live server-side, encrypted, behind real auth.
// ============================================================================

export const FACE_STORE_VERSION = 1;

// Euclidean distance between two descriptors. Lower = more similar.
// ~0.6 is the library default for "same person"; 0.5 is deliberately stricter
// because this gates access to interviews.
export const MATCH_THRESHOLD = 0.5;

// A successful face check stays valid for this long before the next interview
// asks again.
export const VERIFY_TTL_MS = 10 * 60 * 1000;

export const ENROLL_SAMPLES = 5;
export const VERIFY_SAMPLES = 3;

const MODEL_URL = `${import.meta.env.BASE_URL}models`;

let apiPromise = null;

export function loadFaceApi() {
  if (!apiPromise) {
    apiPromise = (async () => {
      const faceapi = await import('@vladmandic/face-api');
      await faceapi.tf.ready();
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      return faceapi;
    })().catch((err) => {
      apiPromise = null; // allow retry
      throw err;
    });
  }
  return apiPromise;
}

export function detectorOptions(faceapi) {
  return new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
}

// --------------------------------------------------------------------------
// Geometry: framing and head-turn (liveness)
// --------------------------------------------------------------------------
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Where the nose sits between the two sides of the jaw, measured along the jaw
// line so tilting the head sideways doesn't change it: ~0.5 when facing the
// camera, towards ~0.3 / ~0.7 when the head is turned.
export function yawRatio(landmarks) {
  const pts = landmarks.positions;
  const a = pts[0];
  const b = pts[16];
  const nose = pts[30];
  const ax = b.x - a.x;
  const ay = b.y - a.y;
  const len2 = ax * ax + ay * ay;
  if (len2 === 0) return 0.5;
  return ((nose.x - a.x) * ax + (nose.y - a.y) * ay) / len2;
}

// Is the face big enough and roughly centred to give a reliable descriptor?
export function assessFraming(box, videoWidth, videoHeight) {
  const sizeRatio = box.width / videoWidth;
  if (sizeRatio < 0.2) return 'far';
  if (sizeRatio > 0.75) return 'close';
  const cx = (box.x + box.width / 2) / videoWidth;
  const cy = (box.y + box.height / 2) / videoHeight;
  if (cx < 0.25 || cx > 0.75 || cy < 0.2 || cy > 0.8) return 'offcenter';
  return 'ok';
}

// Liveness: the person must slowly turn their head both ways. A still photo
// held up to the camera can't do that. (A pre-recorded video of the person
// could — this is a deterrent, not a guarantee.)
// Blinking was tried and dropped: this landmark model barely reacts to eyelids.
export const TURN_DELTA = 0.08;

const median = (arr) => {
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

export function createLivenessDetector() {
  const first = [];
  let baseline = null;
  let screenLeft = false;
  let screenRight = false;
  return {
    update(landmarks) {
      const yaw = yawRatio(landmarks);
      if (baseline === null) {
        first.push(yaw);
        if (first.length >= 6) baseline = median(first);
        return { ready: false, left: false, right: false, passed: false };
      }
      // The preview is mirrored. The nose moving to the raw image's left (a
      // smaller ratio) shows as a turn toward the right of the preview.
      if (yaw <= baseline - TURN_DELTA) screenRight = true;
      if (yaw >= baseline + TURN_DELTA) screenLeft = true;
      return { ready: true, left: screenLeft, right: screenRight, passed: screenLeft && screenRight };
    },
  };
}

// --------------------------------------------------------------------------
// Matching
// --------------------------------------------------------------------------
export function descriptorDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

// For each live sample take its closest enrolled sample; accept when the median
// of those distances is under the threshold (i.e. at least 2 of 3 live samples).
export function matchFace(enrolled, liveSamples) {
  const best = liveSamples.map((live) =>
    Math.min(...enrolled.map((e) => descriptorDistance(e, live)))
  );
  const sorted = [...best].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return { matched: median <= MATCH_THRESHOLD, score: median, distances: best };
}

export const toStored = (descriptor) => Array.from(descriptor, (v) => Math.round(v * 1e4) / 1e4);

export function isValidFaceRecord(rec) {
  return Boolean(
    rec &&
      Array.isArray(rec.descriptors) &&
      rec.descriptors.length > 0 &&
      rec.descriptors.every((d) => Array.isArray(d) && d.length === 128)
  );
}
