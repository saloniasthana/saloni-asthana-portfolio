/*
 * All of the academy's sound, made in the browser with the Web Audio API:
 * no audio files to download and no licences to track.
 *
 *  - music: a slow, generative theme (a soft pad under celesta-like bells),
 *    brighter over the island and hushed inside rooms
 *  - effects: whoosh, chime, page, stone, crystal, seal, wings, portal, moth, spell
 *
 * Rules: nothing sounds before the visitor's first click or key press (browsers
 * insist, and it is polite); music and effects have separate switches that are
 * remembered; the music fades out while the tab is hidden.
 */

export type Sfx = 'whoosh' | 'chime' | 'page' | 'stone' | 'crystal' | 'seal' | 'wings' | 'portal' | 'moth' | 'spell';
export type Mood = 'world' | 'room';

export interface SoundSettings {
  music: boolean;
  sfx: boolean;
}

const KEY = 'arcane.sound';
const MUSIC_LEVEL = 0.32;
const SFX_LEVEL = 0.55;

function load(): SoundSettings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (typeof v?.music === 'boolean' && typeof v?.sfx === 'boolean') return v;
  } catch {
    /* first visit */
  }
  return { music: true, sfx: true };
}

let settings = load();
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let musicBus: GainNode;
let sfxBus: GainNode;
let reverb: ConvolverNode;
let noise: AudioBuffer;
let mood: Mood = 'world';
let unlocked = false;
let hidden = false;
let timer: number | undefined;

/* ───────────── settings (for the HUD's sound menu) ───────────── */

export function getSoundSettings(): SoundSettings {
  return settings;
}

export function subscribeSound(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setSoundSettings(next: Partial<SoundSettings>) {
  settings = { ...settings, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* not remembered, but still applied */
  }
  listeners.forEach((l) => l());
  applyLevels();
  if (settings.music) startMusic();
}

/* ───────────── starting up ───────────── */

/** Call once: the audio wakes on the first click, tap or key press anywhere. */
export function initSound() {
  const wake = () => {
    unlock();
    window.removeEventListener('pointerdown', wake, true);
    window.removeEventListener('keydown', wake, true);
  };
  window.addEventListener('pointerdown', wake, true);
  window.addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', () => {
    hidden = document.visibilityState === 'hidden';
    applyLevels(1.2);
  });
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  // on iPhones, let sound play even with the ring/silent switch on (Safari 16.4+)
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) nav.audioSession.type = 'playback';
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  void ctx.resume();

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  comp.connect(ctx.destination);
  musicBus = ctx.createGain();
  sfxBus = ctx.createGain();
  musicBus.gain.value = 0;
  sfxBus.gain.value = 0;
  musicBus.connect(comp);
  sfxBus.connect(comp);

  reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 3.2);
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  reverb.connect(wet).connect(comp);

  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  applyLevels(2.5);
  if (settings.music) startMusic();
}

/** A soft, decaying hall: filtered noise that fades out over `seconds`. */
function impulse(ac: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ac.sampleRate * seconds);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = buf.getChannelData(c);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.7 + (Math.random() * 2 - 1) * 0.3; // darker than white noise
      ch[i] = last * Math.pow(1 - i / len, 2.6);
    }
  }
  return buf;
}

function applyLevels(seconds = 0.6) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const m = settings.music && !hidden ? MUSIC_LEVEL * (mood === 'room' ? 0.75 : 1) : 0;
  const s = settings.sfx && !hidden ? SFX_LEVEL : 0;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setTargetAtTime(m, t, seconds / 3);
  sfxBus.gain.cancelScheduledValues(t);
  sfxBus.gain.setTargetAtTime(s, t, 0.05);
}

export function setMood(next: Mood) {
  if (mood === next) return;
  mood = next;
  applyLevels(2);
}

/* ───────────── the music ───────────── */

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// D major, drifting: Dmaj9 · Bm11 · Gmaj7(#11) · Asus2 (MIDI notes)
const CHORDS = [
  { pad: [50, 57, 61, 64, 69], bells: [74, 78, 81, 85, 88] },
  { pad: [47, 54, 57, 61, 66], bells: [71, 74, 76, 78, 83] },
  { pad: [43, 50, 54, 59, 61], bells: [74, 78, 79, 81, 86] },
  { pad: [45, 52, 57, 59, 64], bells: [69, 71, 76, 81, 83] },
];
const BAR = 7.5; // seconds per chord
let nextBar = 0;
let bar = 0;

function startMusic() {
  if (!ctx || timer !== undefined) return;
  nextBar = ctx.currentTime + 0.2;
  // schedule a little ahead, so timing stays smooth even when the page is busy
  timer = window.setInterval(scheduleAhead, 250);
  scheduleAhead();
}

function scheduleAhead() {
  if (!ctx) return;
  if (!settings.music) {
    window.clearInterval(timer);
    timer = undefined;
    return;
  }
  while (nextBar < ctx.currentTime + 1.5) {
    if (!hidden) playBar(CHORDS[bar % CHORDS.length], nextBar);
    nextBar += BAR;
    bar++;
  }
}

function playBar(chord: (typeof CHORDS)[number], t0: number) {
  const ac = ctx!;
  // the pad: detuned soft triangles through a low-pass filter that breathes
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  const bright = mood === 'world' ? 1100 : 650;
  filter.frequency.setValueAtTime(bright * 0.6, t0);
  filter.frequency.linearRampToValueAtTime(bright, t0 + BAR * 0.5);
  filter.frequency.linearRampToValueAtTime(bright * 0.6, t0 + BAR + 2);
  const padGain = ac.createGain();
  padGain.gain.setValueAtTime(0, t0);
  padGain.gain.linearRampToValueAtTime(0.06, t0 + 2.2);
  padGain.gain.setValueAtTime(0.06, t0 + BAR - 0.5);
  padGain.gain.linearRampToValueAtTime(0, t0 + BAR + 2.5);
  filter.connect(padGain);
  padGain.connect(musicBus);
  padGain.connect(reverb);
  for (const n of chord.pad) {
    for (const detune of [-6, 6]) {
      const o = ac.createOscillator();
      o.type = 'triangle';
      o.frequency.value = midi(n);
      o.detune.value = detune;
      o.connect(filter);
      o.start(t0);
      o.stop(t0 + BAR + 2.6);
    }
  }
  // the bells: a few notes from the chord, at gentle, uneven moments
  const count = mood === 'world' ? 5 : 3;
  let t = t0 + 0.6;
  for (let i = 0; i < count; i++) {
    t += 0.5 + Math.random() * 1.2;
    if (t > t0 + BAR - 0.3) break;
    const note = chord.bells[Math.floor(Math.random() * chord.bells.length)];
    bell(midi(note), t, 0.05 + Math.random() * 0.03, musicBus, 2.8);
  }
}

/** A celesta-like bell: a sine with a bright, quickly fading overtone. */
function bell(freq: number, t: number, level: number, out: AudioNode, decay = 1.8) {
  const ac = ctx!;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(out);
  g.connect(reverb);
  const parts: [number, number][] = [
    [1, 1],
    [4, 0.35],
    [2.76, 0.12],
  ];
  for (const [mul, amp] of parts) {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * mul;
    const pg = ac.createGain();
    pg.gain.setValueAtTime(amp, t);
    if (mul > 1) pg.gain.exponentialRampToValueAtTime(0.001, t + decay * 0.35);
    o.connect(pg).connect(g);
    o.start(t);
    o.stop(t + decay + 0.1);
  }
}

/* ───────────── effects ───────────── */

let lastChime = 0;

/** Plays a sound effect (quietly does nothing before the first click, or with effects off). */
export function sfx(name: Sfx) {
  if (!ctx || !settings.sfx || hidden) return;
  const t = ctx.currentTime + 0.01;
  switch (name) {
    case 'whoosh':
      return noiseSweep(t, 1.3, [260, 1800, 380], 0.35, 'bandpass', 1.4);
    case 'chime': {
      if (t - lastChime < 0.12) return; // hovering across many things stays pleasant
      lastChime = t;
      bell(midi(88), t, 0.05, sfxBus, 1.1);
      return;
    }
    case 'page': {
      for (let i = 0; i < 4; i++) noiseSweep(t + i * 0.045, 0.09, [2600, 4200], 0.18 - i * 0.03, 'highpass', 0.7);
      return;
    }
    case 'stone': {
      noiseSweep(t, 1.4, [180, 120], 0.5, 'lowpass', 0.8, 9);
      thud(t + 1.1, 70, 0.4);
      return;
    }
    case 'crystal': {
      [88, 92, 95, 100].forEach((n, i) => bell(midi(n), t + i * 0.06, 0.05, sfxBus, 2.6));
      return;
    }
    case 'seal':
      thud(t, 120, 0.7);
      noiseSweep(t, 0.06, [900], 0.2, 'lowpass', 1);
      return;
    case 'wings': {
      for (let i = 0; i < 9; i++) noiseSweep(t + i * 0.13, 0.11, [500, 900], 0.3 * (1 - i / 10), 'bandpass', 1.2);
      return;
    }
    case 'portal': {
      noiseSweep(t, 1.6, [300, 3200], 0.22, 'bandpass', 3);
      [62, 69, 74, 78, 81].forEach((n, i) => bell(midi(n + 12), t + 0.25 + i * 0.09, 0.035, sfxBus, 2));
      return;
    }
    case 'moth':
      [93, 97, 100, 105].forEach((n, i) => bell(midi(n), t + i * 0.05, 0.035, sfxBus, 0.9));
      return;
    case 'spell':
      [74, 78, 81, 86, 90, 93].forEach((n, i) => bell(midi(n), t + i * 0.07, 0.045, sfxBus, 1.8));
      noiseSweep(t, 0.7, [1200, 5000], 0.12, 'bandpass', 2);
      return;
  }
}

/** Filtered noise whose filter glides through `freqs`; an optional tremolo makes it grind. */
function noiseSweep(t: number, dur: number, freqs: number[], level: number, type: BiquadFilterType, q: number, tremolo = 0) {
  const ac = ctx!;
  const src = ac.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((hz, i) => f.frequency.exponentialRampToValueAtTime(hz, t + (dur * (i + 1)) / (freqs.length - 1 || 1)));
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + Math.min(0.25, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(sfxBus);
  if (tremolo) {
    const lfo = ac.createOscillator();
    const depth = ac.createGain();
    lfo.frequency.value = tremolo;
    depth.gain.value = level * 0.6;
    lfo.connect(depth).connect(g.gain);
    lfo.start(t);
    lfo.stop(t + dur);
  }
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

/** A low knock: a sine that drops in pitch. */
function thud(t: number, hz: number, level: number) {
  const ac = ctx!;
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(hz * 0.45, t + 0.22);
  const g = ac.createGain();
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.32);
}
