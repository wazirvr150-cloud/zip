import type { DrivingSurface } from '../world/Surface';

export type AmbienceMode = 'outdoor' | 'cabin' | 'studio';

/**
 * Procedural Web Audio synthesizer for alpine wind ambience, dual-motor electric pickup
 * harmonics, surface-specific rolling texture (asphalt, snow crunch, ice glide),
 * impact thuds, and restrained UI tones. Muted until explicitly enabled.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private harmonicOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;
  private enabled = false;
  private ambienceMode: AmbienceMode = 'outdoor';
  private lastThudAt = 0;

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
        this.masterGain.gain.setTargetAtTime(0.32, this.ctx.currentTime, 0.16);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  public setAmbienceMode(mode: AmbienceMode): void {
    this.ambienceMode = mode;
    if (!this.enabled || !this.ctx || !this.windFilter || !this.windGain) return;
    const t = this.ctx.currentTime;
    if (mode === 'outdoor') {
      this.windFilter.frequency.setTargetAtTime(320, t, 0.25);
      this.windGain.gain.setTargetAtTime(0.2, t, 0.25);
    } else if (mode === 'cabin') {
      // Muffled warm acoustic lodge interior
      this.windFilter.frequency.setTargetAtTime(175, t, 0.25);
      this.windGain.gain.setTargetAtTime(0.08, t, 0.25);
    } else {
      // Quiet architectural studio
      this.windFilter.frequency.setTargetAtTime(135, t, 0.25);
      this.windGain.gain.setTargetAtTime(0.04, t, 0.25);
    }
  }

  public updateDriving(
    speed: number,
    isBoosting: boolean,
    surface: DrivingSurface = 'snow'
  ): void {
    if (
      !this.enabled ||
      !this.ctx ||
      !this.engineOsc ||
      !this.harmonicOsc ||
      !this.engineGain ||
      !this.windFilter ||
      !this.tireFilter ||
      !this.tireGain
    ) {
      return;
    }

    const absSpeed = Math.abs(speed);
    const t = this.ctx.currentTime;

    // Dual-motor electric inverter whine + subtle low torque hum
    const baseFreq = 58 + absSpeed * 5.6 + (isBoosting ? 24 : 0);
    const harmonicFreq = 165 + absSpeed * 12.2 + (isBoosting ? 64 : 0);
    const engineVol = Math.min(0.11, 0.015 + (absSpeed / 28) * 0.08);

    this.engineOsc.frequency.setTargetAtTime(baseFreq, t, 0.08);
    this.harmonicOsc.frequency.setTargetAtTime(harmonicFreq, t, 0.08);
    this.engineGain.gain.setTargetAtTime(engineVol, t, 0.08);

    if (this.ambienceMode === 'outdoor') {
      this.windFilter.frequency.setTargetAtTime(280 + absSpeed * 19, t, 0.2);
    }

    // Surface-specific rolling noise texture
    const speedFrac = Math.min(1, absSpeed / 22);
    let tireFreq = 460;
    let tireVol = 0;
    if (absSpeed > 0.6) {
      if (surface === 'snow') {
        tireFreq = 720 + absSpeed * 18;
        tireVol = 0.085 * speedFrac;
      } else if (surface === 'ice') {
        tireFreq = 1450 + absSpeed * 26;
        tireVol = 0.042 * speedFrac;
      } else {
        tireFreq = 380 + absSpeed * 14;
        tireVol = 0.055 * speedFrac;
      }
    }
    this.tireFilter.frequency.setTargetAtTime(tireFreq, t, 0.08);
    this.tireGain.gain.setTargetAtTime(tireVol, t, 0.08);
  }

  public playCollisionThud(intensity: number): void {
    if (!this.enabled || intensity < 0.08) return;
    this.ensureInitialized();
    if (!this.ctx || !this.masterGain) return;

    const nowMs = performance.now();
    if (nowMs - this.lastThudAt < 180) return;
    this.lastThudAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105 + intensity * 35, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);

    gain.gain.setValueAtTime(Math.min(0.28, 0.08 + intensity * 0.2), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playFootstep(): void {
    if (!this.enabled) return;
    this.ensureInitialized();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110 + (Math.random() - 0.5) * 20, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.065);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playUiTone(): void {
    if (!this.enabled) return;
    this.ensureInitialized();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    gain.gain.setValueAtTime(0.04, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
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
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.07 + 0.03);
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
      this.harmonicOsc?.stop();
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
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    // Filtered pink-ish noise buffer for wind + tire surface noise
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
    }

    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 1.6;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.2;

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    windSource.start();

    // Tire surface contact noise bus
    const tireSource = ctx.createBufferSource();
    tireSource.buffer = noiseBuffer;
    tireSource.loop = true;

    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = 'bandpass';
    tireFilter.frequency.value = 540;
    tireFilter.Q.value = 0.9;

    const tireGain = ctx.createGain();
    tireGain.gain.value = 0;
    tireSource.connect(tireFilter);
    tireFilter.connect(tireGain);
    tireGain.connect(masterGain);
    tireSource.start();

    // Dual-motor electric pickup fundamental + subtle inverter harmonic
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'triangle';
    engineOsc.frequency.value = 58;

    const harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = 'sine';
    harmonicOsc.frequency.value = 165;

    const harmonicTrim = ctx.createGain();
    harmonicTrim.gain.value = 0.25;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.015;

    engineOsc.connect(engineGain);
    harmonicOsc.connect(harmonicTrim);
    harmonicTrim.connect(engineGain);
    engineGain.connect(masterGain);
    engineOsc.start();
    harmonicOsc.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.windFilter = windFilter;
    this.windGain = windGain;
    this.engineOsc = engineOsc;
    this.harmonicOsc = harmonicOsc;
    this.engineGain = engineGain;
    this.tireFilter = tireFilter;
    this.tireGain = tireGain;
  }
}
