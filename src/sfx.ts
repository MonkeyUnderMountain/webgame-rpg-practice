// 轻量 Web Audio API 界面与彩蛋合成音效（零外部音频文件，跟随页脚音乐开关统一启停）

export type SfxName =
  | 'page-open'
  | 'page-close'
  | 'door-open'
  | 'door-close'
  | 'chalk-wipe'
  | 'monitor-click'
  | 'lamp-on'
  | 'lamp-off'
  | 'blade-glint'
  | 'crystal-chime'
  | 'staff-resonance'
  | 'quill-tap';

let sfxEnabled = false;
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function setSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
}

function getContext(): AudioContext | null {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }
  const Ctor = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.35);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

type ToneOptions = {
  freq: number;
  endFreq?: number;
  type?: OscillatorType;
  start: number;
  duration: number;
  gain: number;
  attack?: number;
};

function scheduleTone(ctx: AudioContext, opts: ToneOptions): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freq, opts.start);
  if (opts.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), opts.start + opts.duration);
  }

  const attack = Math.min(opts.attack ?? 0.008, opts.duration * 0.4);
  amp.gain.setValueAtTime(0.0001, opts.start);
  amp.gain.linearRampToValueAtTime(opts.gain, opts.start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(opts.start);
  osc.stop(opts.start + opts.duration + 0.02);
}

type NoiseOptions = {
  filterType: BiquadFilterType;
  freq: number;
  endFreq?: number;
  q?: number;
  start: number;
  duration: number;
  gain: number;
  attack?: number;
};

function scheduleNoise(ctx: AudioContext, opts: NoiseOptions): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.Q.setValueAtTime(opts.q ?? 1.4, opts.start);
  filter.frequency.setValueAtTime(opts.freq, opts.start);
  if (opts.endFreq !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), opts.start + opts.duration);
  }

  const amp = ctx.createGain();
  const attack = Math.min(opts.attack ?? 0.012, opts.duration * 0.35);
  amp.gain.setValueAtTime(0.0001, opts.start);
  amp.gain.linearRampToValueAtTime(opts.gain, opts.start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start(opts.start);
  src.stop(opts.start + opts.duration + 0.02);
}

export function playSfx(name: SfxName): void {
  if (!sfxEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  const t = ctx.currentTime;

  switch (name) {
    case 'page-open':
      scheduleNoise(ctx, { filterType: 'bandpass', freq: 850, endFreq: 1850, q: 1.6, start: t, duration: 0.095, gain: 0.055 });
      break;

    case 'page-close':
      scheduleNoise(ctx, { filterType: 'bandpass', freq: 1200, endFreq: 560, q: 1.8, start: t, duration: 0.065, gain: 0.04 });
      break;

    case 'door-open':
      scheduleTone(ctx, { type: 'triangle', freq: 122, endFreq: 62, start: t, duration: 0.14, gain: 0.075, attack: 0.01 });
      scheduleNoise(ctx, { filterType: 'lowpass', freq: 340, endFreq: 170, q: 0.9, start: t + 0.015, duration: 0.17, gain: 0.045, attack: 0.02 });
      break;

    case 'door-close':
      scheduleTone(ctx, { type: 'triangle', freq: 96, endFreq: 56, start: t, duration: 0.095, gain: 0.055, attack: 0.008 });
      break;

    case 'chalk-wipe':
      scheduleNoise(ctx, { filterType: 'bandpass', freq: 1350, endFreq: 2150, q: 2.1, start: t, duration: 0.125, gain: 0.05, attack: 0.015 });
      break;

    case 'monitor-click':
      scheduleTone(ctx, { type: 'triangle', freq: 680, endFreq: 210, start: t, duration: 0.024, gain: 0.055, attack: 0.002 });
      scheduleTone(ctx, { type: 'sine', freq: 1960, start: t + 0.008, duration: 0.022, gain: 0.02, attack: 0.003 });
      break;

    case 'lamp-on':
      scheduleTone(ctx, { type: 'triangle', freq: 520, endFreq: 250, start: t, duration: 0.02, gain: 0.048, attack: 0.002 });
      scheduleNoise(ctx, { filterType: 'lowpass', freq: 240, endFreq: 780, q: 1.2, start: t + 0.015, duration: 0.14, gain: 0.055, attack: 0.025 });
      break;

    case 'lamp-off':
      scheduleTone(ctx, { type: 'triangle', freq: 440, endFreq: 210, start: t, duration: 0.02, gain: 0.042, attack: 0.002 });
      scheduleNoise(ctx, { filterType: 'bandpass', freq: 660, endFreq: 210, q: 1.3, start: t + 0.012, duration: 0.105, gain: 0.045, attack: 0.01 });
      break;

    case 'blade-glint':
      // 克制的冷银金属泛音轻鸣
      scheduleTone(ctx, { type: 'sine', freq: 1760, endFreq: 1748, start: t, duration: 0.28, gain: 0.03, attack: 0.012 });
      scheduleTone(ctx, { type: 'sine', freq: 2637, endFreq: 2618, start: t + 0.015, duration: 0.24, gain: 0.018, attack: 0.012 });
      scheduleTone(ctx, { type: 'sine', freq: 3520, start: t + 0.025, duration: 0.17, gain: 0.009, attack: 0.01 });
      break;

    case 'crystal-chime':
      scheduleTone(ctx, { type: 'sine', freq: 880, start: t, duration: 0.34, gain: 0.04, attack: 0.01 });
      scheduleTone(ctx, { type: 'sine', freq: 1318.5, start: t + 0.025, duration: 0.3, gain: 0.024, attack: 0.012 });
      break;

    case 'staff-resonance':
      // 法杖近处低清音 + 130ms 后对面书柜水晶远端高音应答
      scheduleTone(ctx, { type: 'sine', freq: 587.3, start: t, duration: 0.28, gain: 0.042, attack: 0.01 });
      scheduleTone(ctx, { type: 'sine', freq: 880, start: t + 0.015, duration: 0.24, gain: 0.022, attack: 0.01 });
      scheduleTone(ctx, { type: 'sine', freq: 1174.7, start: t + 0.13, duration: 0.34, gain: 0.034, attack: 0.012 });
      scheduleTone(ctx, { type: 'sine', freq: 1760, start: t + 0.155, duration: 0.28, gain: 0.018, attack: 0.012 });
      break;

    case 'quill-tap':
      scheduleTone(ctx, { type: 'sine', freq: 1880, endFreq: 1620, start: t, duration: 0.028, gain: 0.032, attack: 0.003 });
      scheduleNoise(ctx, { filterType: 'bandpass', freq: 2200, endFreq: 1650, q: 2.0, start: t + 0.01, duration: 0.05, gain: 0.03, attack: 0.008 });
      break;
  }
}
