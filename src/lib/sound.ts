// Lightweight Web Audio API sound effects (zero external audio files)

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "square",
  gainPeak = 0.08,
  slideTo?: number
) {
  const ctx = getContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  }

  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playRedactSound(muted: boolean) {
  if (muted) return;
  playTone(210, 0.08, "sawtooth", 0.09, 75);
}

export function playUnredactSound(muted: boolean) {
  if (muted) return;
  playTone(180, 0.06, "triangle", 0.06, 320);
}

export function playSelectSound(muted: boolean) {
  if (muted) return;
  playTone(520, 0.07, "square", 0.05, 680);
}

export function playHijackSound(muted: boolean) {
  if (muted) return;
  playTone(150, 0.22, "sawtooth", 0.1, 440);
  setTimeout(() => playTone(220, 0.28, "square", 0.09, 110), 120);
  setTimeout(() => playTone(660, 0.35, "sawtooth", 0.08, 220), 260);
}

export function playDefenseSound(muted: boolean) {
  if (muted) return;
  playTone(392, 0.12, "triangle", 0.07);
  setTimeout(() => playTone(523.25, 0.18, "triangle", 0.07), 100);
}
