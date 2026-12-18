export type SoundName = "reveal" | "success" | "reject" | "tick" | "alarm" | "click";

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  return new Ctx();
}

export class Sfx {
  muted = false;
  private ctx: AudioContext | null = null;

  private context(): AudioContext | null {
    if (!this.ctx) this.ctx = audioContext();
    return this.ctx;
  }

  play(name: SoundName, spice = 1): void {
    if (this.muted) return;
    const ctx = this.context();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    try {
      this.emit(ctx, name, spice);
      this.buzz(name);
    } catch {
      /* Sound is seasoning. A blocked context must not stop the card. */
    }
  }

  private buzz(name: SoundName): void {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    if (name === "reject") navigator.vibrate([24, 36, 28]);
    else if (name === "success") navigator.vibrate(16);
    else if (name === "reveal" || name === "alarm") navigator.vibrate(12);
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
    slideTo?: number,
    delay = 0,
  ): void {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + duration);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private noise(
    ctx: AudioContext,
    duration: number,
    gainValue: number,
    frequency: number,
    type: BiquadFilterType = "lowpass",
    delay = 0,
  ): void {
    const t = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, t);
    filter.Q.setValueAtTime(type === "bandpass" ? 4 : 0.7, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(t);
    source.stop(t + duration + 0.02);
  }

  private drop(ctx: AudioContext): void {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(72, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.42);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.52);
  }

  private click(ctx: AudioContext, gainValue = 0.045): void {
    this.noise(ctx, 0.028, gainValue, 2800, "highpass");
    this.tone(ctx, 1400, 0.018, "triangle", gainValue * 0.45);
  }

  private clink(ctx: AudioContext, delay: number): void {
    this.tone(ctx, 1760, 0.045, "triangle", 0.035, undefined, delay);
    this.tone(ctx, 2480, 0.03, "sine", 0.02, undefined, delay + 0.045);
  }

  private emit(ctx: AudioContext, name: SoundName, spice: number): void {
    if (name === "click" || name === "success") this.click(ctx, name === "success" ? 0.05 : 0.04);
    if (name === "tick") this.click(ctx, 0.03);
    if (name === "alarm") {
      this.clink(ctx, 0);
      this.clink(ctx, 0.09);
    }
    if (name === "reveal") {
      this.noise(ctx, 0.07, 0.09, 2200, "highpass");
      this.tone(ctx, 210, 0.05, "triangle", 0.06, 78);
      if (spice >= 4) this.drop(ctx);
    }
    if (name === "reject") {
      this.noise(ctx, 0.08, 0.1, 640, "bandpass");
      this.tone(ctx, 480, 0.07, "sine", 0.05, 150);
      this.clink(ctx, 0.07);
    }
  }
}
