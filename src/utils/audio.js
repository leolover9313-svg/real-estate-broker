// 菜鳥私塾原創合成音效 — 全部用 Web Audio API 即時合成，無外部音檔、無版權問題。
// 開關預設關閉，偏好存 localStorage；瀏覽器需使用者手勢才能出聲，
// 所以就算記住「開」，也要等第一次點擊才真正啟動（見 installAudioUnlock）。

const PREF_KEY = 'qbro-audio-enabled';

let ctx = null;
let master = null;
let bgmTimer = null;
let bgmStep = 0;
const listeners = new Set();

export function isAudioEnabled() {
  try { return localStorage.getItem(PREF_KEY) === '1'; } catch { return false; }
}

export function subscribeAudio(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() { listeners.forEach((fn) => { try { fn(isAudioEnabled()); } catch {} }); }

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setAudioEnabled(on) {
  try { localStorage.setItem(PREF_KEY, on ? '1' : '0'); } catch {}
  if (on) { ensureCtx(); startBgm(); } else { stopBgm(); }
  notify();
}

// 記住「開」但重新整理後瀏覽器擋自動播放：第一次點擊任意處就啟動背景樂。
let unlockInstalled = false;
export function installAudioUnlock() {
  if (unlockInstalled || typeof window === 'undefined') return;
  unlockInstalled = true;
  const unlock = () => {
    if (isAudioEnabled()) { ensureCtx(); startBgm(); }
    window.removeEventListener('pointerdown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
}

function tone({ freq, endFreq, type = 'sine', dur = 0.3, gain = 0.15, delay = 0 }) {
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.15, gain = 0.1, delay = 0, freq = 800, q = 1 }) {
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

// 古箏撥弦感：基音 + 泛音快速衰減，音頭微滑
function pluck(freq, { gain = 0.12, delay = 0, dur = 1.1 } = {}) {
  tone({ freq: freq * 1.004, endFreq: freq, type: 'triangle', dur, gain, delay });
  tone({ freq: freq * 2, type: 'sine', dur: dur * 0.5, gain: gain * 0.35, delay });
  tone({ freq: freq * 3, type: 'sine', dur: dur * 0.25, gain: gain * 0.12, delay });
  noise({ dur: 0.03, gain: gain * 0.25, delay, freq: 3200, q: 0.8 });
}

function bell(freq, { gain = 0.14, delay = 0, dur = 1.4 } = {}) {
  [1, 2.76, 5.4].forEach((m, i) =>
    tone({ freq: freq * m, type: 'sine', dur: dur / (i + 1), gain: gain / (i + 1), delay }));
}

// ---- 音效 ----
export function playClick() { // 木魚
  if (!isAudioEnabled()) return;
  tone({ freq: 840, endFreq: 620, type: 'sine', dur: 0.09, gain: 0.12 });
  noise({ dur: 0.04, gain: 0.05, freq: 1800, q: 2 });
}

export function playCorrect() { // 清脆鈴聲上行
  if (!isAudioEnabled()) return;
  bell(1318.5, { gain: 0.12 });
  bell(1760, { gain: 0.12, delay: 0.09 });
}

export function playWrong() { // 低沉鼓聲
  if (!isAudioEnabled()) return;
  tone({ freq: 110, endFreq: 48, type: 'sine', dur: 0.45, gain: 0.3 });
  noise({ dur: 0.18, gain: 0.08, freq: 220, q: 0.7 });
}

export function playCheckIn() { // 鑼聲
  if (!isAudioEnabled()) return;
  [196, 261.6, 329.6, 523.3].forEach((f, i) =>
    tone({ freq: f, type: 'sine', dur: 1.8, gain: 0.1 / (i * 0.6 + 1) }));
  noise({ dur: 0.25, gain: 0.04, freq: 900, q: 0.5 });
  bell(784, { gain: 0.06, delay: 0.05 });
}

export function playTitleUnlock() { // 五聲音階上行 + 鈴
  if (!isAudioEnabled()) return;
  [587.3, 739.99, 880, 1108.7, 1174.7].forEach((f, i) =>
    pluck(f, { gain: 0.13, delay: i * 0.11, dur: 1.2 }));
  bell(1568, { gain: 0.1, delay: 0.55 });
}

// ---- 背景音樂：原創五聲音階古箏風循環，音量低 ----
const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99]; // D E F# A B
// 原創旋律（索引，-1 休止），32 步循環
const MELODY = [4, -1, 5, 4, 3, -1, 2, 3, 1, -1, 2, 1, 0, -1, -1, -1,
                3, -1, 4, 5, 6, -1, 5, 4, 3, 2, 1, 2, 0, -1, -1, -1];

export function startBgm() {
  if (!isAudioEnabled() || bgmTimer) return;
  if (!ensureCtx()) return;
  const tick = () => {
    if (!isAudioEnabled()) { stopBgm(); return; }
    const step = bgmStep % MELODY.length;
    const note = MELODY[step];
    if (note >= 0) pluck(SCALE[note], { gain: 0.045, dur: 1.6 });
    if (step % 8 === 0) pluck(SCALE[0] / 2, { gain: 0.05, dur: 2.4 }); // 低音根音
    if (step % 16 === 8) pluck(SCALE[3] / 2, { gain: 0.035, dur: 2.4 });
    bgmStep += 1;
  };
  tick();
  bgmTimer = setInterval(tick, 520);
}

export function stopBgm() {
  if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
}
