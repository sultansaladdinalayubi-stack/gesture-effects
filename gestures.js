// Deteksi gestur dari landmark tangan MediaPipe (port dari gestures.py).

export const FINGERS = { index: [8, 6], middle: [12, 10], ring: [16, 14], pinky: [20, 18] };

export const FINGER_EXTEND_RATIO = 1.05;
export const THUMB_EXTEND_RATIO = 1.1;
export const THUMB_DOWN_MARGIN = 0.05;
export const LOVE_THUMB_DISTANCE = 0.7;
export const LOVE_INDEX_DISTANCE = 0.9;
export const LOVE_MAX_EXTENDED = 3;

export function px(lm, i, w, h) {
  return [lm[i].x * w, lm[i].y * h];
}

export function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function handSize(lm, w, h) {
  return dist(px(lm, 0, w, h), px(lm, 9, w, h));
}

export function handState(lm, w, h) {
  const wrist = px(lm, 0, w, h);
  const pinkyMcp = px(lm, 17, w, h);
  const thumbTip = dist(px(lm, 4, w, h), pinkyMcp);
  const thumbIp = dist(px(lm, 3, w, h), pinkyMcp);
  const state = { thumb: thumbTip > thumbIp * THUMB_EXTEND_RATIO };
  for (const [name, [tip, pip]] of Object.entries(FINGERS)) {
    state[name] = dist(px(lm, tip, w, h), wrist) > dist(px(lm, pip, w, h), wrist) * FINGER_EXTEND_RATIO;
  }
  return state;
}

export function isThumbsDown(lm, state, w, h) {
  const fingersFolded = Object.keys(FINGERS).every((k) => !state[k]);
  const thumbTipY = px(lm, 4, w, h)[1];
  const lowestOther = Math.max(...[0, 5, 9, 13, 17].map((i) => px(lm, i, w, h)[1]));
  return state.thumb && fingersFolded && thumbTipY > lowestOther + THUMB_DOWN_MARGIN * handSize(lm, w, h);
}

export function isRock(state) {
  return state.index && state.pinky && !state.middle && !state.ring;
}

export function isLove(hands, states, w, h) {
  if (hands.length < 2) return false;
  const [a, b] = hands;
  const size = (handSize(a, w, h) + handSize(b, w, h)) / 2;
  const thumbs = dist(px(a, 4, w, h), px(b, 4, w, h));
  const indexes = dist(px(a, 8, w, h), px(b, 8, w, h));
  const touching = thumbs < LOVE_THUMB_DISTANCE * size && indexes < LOVE_INDEX_DISTANCE * size;
  let extended = 0;
  for (const s of states.slice(0, 2)) {
    for (const k of ["middle", "ring", "pinky"]) if (s[k]) extended += 1;
  }
  return touching && extended <= LOVE_MAX_EXTENDED;
}

export function detectGesture(hands, w, h) {
  const states = hands.map((lm) => handState(lm, w, h));
  if (isLove(hands, states, w, h)) return "love";
  for (let i = 0; i < hands.length; i += 1) {
    if (isThumbsDown(hands[i], states[i], w, h)) return "thumbs_down";
    if (isRock(states[i])) return "rock";
  }
  return null;
}

export class GestureTracker {
  constructor(need = 4, release = 10) {
    this.need = need;
    this.release = release;
    this.current = null;
    this.cand = null;
    this.candCount = 0;
    this.miss = 0;
  }

  update(raw) {
    if (raw === this.current) {
      this.miss = 0;
      this.cand = null;
      this.candCount = 0;
      return this.current;
    }
    if (raw === null) {
      this.cand = null;
      this.candCount = 0;
      this.miss += 1;
      if (this.miss >= this.release) {
        this.current = null;
        this.miss = 0;
      }
      return this.current;
    }
    if (raw === this.cand) {
      this.candCount += 1;
    } else {
      this.cand = raw;
      this.candCount = 1;
    }
    if (this.candCount >= this.need) {
      this.current = raw;
      this.cand = null;
      this.candCount = 0;
      this.miss = 0;
    }
    return this.current;
  }
}
