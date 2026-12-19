/*
 * All of the academy's sound, played through the Web Audio API.
 *
 *  - music: one looped track, public/audio/theme.mp3 (from Pixabay; see CREDITS.md),
 *    clear over the island and softer, muffled, inside rooms
 *  - effects: made in the browser, with no audio files: whoosh, chime, page,
 *    stone, crystal, seal, wings, portal, moth, spell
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
const MUSIC_LEVEL = 0.22; // a finished recording is louder than the old synthesized theme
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
  applyMoodFilter(2);
}

/* ───────────── the music ───────────── */

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** The theme: one track, looped. Indoors it sounds muffled, as if through stone walls. */
const TRACK = `${import.meta.env.BASE_URL}audio/theme.mp3`;
const OPEN_HZ = 20000; // over the island: the full sound
const ROOM_HZ = 900; // inside a room: soft and muffled
let musicFilter: BiquadFilterNode | undefined;
let loading: Promise<void> | undefined;

function startMusic() {
  if (!ctx || loading) return;
  const ac = ctx;
  // fetched only once music is wanted, after the first click, so the page itself loads no faster or slower
  loading = fetch(TRACK)
    .then((r) => {
      if (!r.ok) throw new Error(`theme: ${r.status}`);
      return r.arrayBuffer();
    })
    .then((data) => ac.decodeAudioData(data))
    .then((buffer) => {
      musicFilter = ac.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.Q.value = 0.5;
      musicFilter.frequency.value = mood === 'room' ? ROOM_HZ : OPEN_HZ;
      musicFilter.connect(musicBus);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(musicFilter);
      src.start();
    })
    .catch(() => {
      loading = undefined; // no music this time; effects still work, and a later switch-on tries again
    });
}

function applyMoodFilter(seconds: number) {
  if (!ctx || !musicFilter) return;
  const t = ctx.currentTime;
  musicFilter.frequency.cancelScheduledValues(t);
  musicFilter.frequency.setTargetAtTime(mood === 'room' ? ROOM_HZ : OPEN_HZ, t, seconds / 3);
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
