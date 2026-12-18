/**
 * Procedural Web Audio synthesizer for quiet winter wind ambience, subtle electric/hybrid
 * expedition vehicle hum, and restrained UI interaction tones.
 * Disabled by default until the visitor enables sound.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureInitialized();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.32, this.ctx.currentTime, 0.18);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
  }

  public updateDriving(speed: number, isBoosting: boolean): void {
    if (!this.enabled || !this.ctx || !this.engineOsc || !this.engineGain || !this.windFilter) {
      return;
    }
    const absSpeed = Math.abs(speed);
    const freq = 46 + absSpeed * 2.4 + (isBoosting ? 18 : 0);
    const vol = Math.min(0.14, 0.02 + (absSpeed / 26) * 0.1);
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.08);
    this.windFilter.frequency.setTargetAtTime(280 + absSpeed * 18, t, 0.2);
  }

  public playArriveChime(): void {
    if (!this.enabled) return;
    this.ensureInitialized();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.0001, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.07 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.5);
    });
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      if (this.ctx && this.ctx.state !== 'closed') {
        void this.ctx.close();
      }
    } catch {
      // ignore cleanup failures
    }
    this.ctx = null;
  }

  private ensureInitialized(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    // Filtered pink-ish noise buffer for subtle alpine wind
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 1.6;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.22;

    noiseSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    noiseSource.start();

    // Subtle smooth low-frequency motor hum
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'triangle';
    engineOsc.frequency.value = 48;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.02;
    engineOsc.connect(engineGain);
    engineGain.connect(masterGain);
    engineOsc.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.windFilter = windFilter;
    this.windGain = windGain;
    this.engineOsc = engineOsc;
    this.engineGain = engineGain;
  }
}
