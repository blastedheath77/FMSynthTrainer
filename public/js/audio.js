// FM Synthesis Audio Engine — 2-operator FM, parallel or series routing
// Supports 4 waveforms: sine, triangle, square, sawtooth

class Voice {
  constructor(ctx, destination, params, frequency) {
    this.ctx = ctx;
    this.baseFrequency = frequency;
    this.startTime = ctx.currentTime;

    const now = ctx.currentTime;
    const p = params;

    // Carrier
    this.carrier = ctx.createOscillator();
    this.carrier.type = p.carrierWaveform;
    this.carrier.frequency.value = frequency;

    this.noteGain = ctx.createGain();
    this.noteGain.gain.value = 0;          // synchronous zero — no 1.0 bleed before scheduled events fire
    this.noteGain.gain.setValueAtTime(0, now);
    this.noteGain.gain.linearRampToValueAtTime(p.carrierVolume, now + p.attack);
    this.noteGain.gain.linearRampToValueAtTime(
      p.carrierVolume * p.sustain,
      now + p.attack + p.decay
    );

    this.carrier.connect(this.noteGain);
    this.noteGain.connect(destination);

    // Modulator 1
    this.mod1 = ctx.createOscillator();
    this.mod1.type = p.mod1Waveform;
    const mod1Freq = p.mod1Mode === 'fixed' ? p.mod1FixedFreq : frequency * p.mod1Ratio;
    this.mod1.frequency.value = mod1Freq;

    this.mod1Gain = ctx.createGain();
    this.mod1Gain.gain.value = 0;          // synchronous zero — prevents modulation bleed before attack ramp
    this.mod1Gain.gain.setValueAtTime(0, now);
    this.mod1Gain.gain.linearRampToValueAtTime(p.mod1Index, now + p.mod1Attack);
    this.mod1Gain.gain.linearRampToValueAtTime(p.mod1Index * p.mod1Sustain, now + p.mod1Attack + p.mod1Decay);
    this.mod1.connect(this.mod1Gain);

    // Modulator 2 (optional)
    this.mod2 = null;
    this.mod2Gain = null;

    if (p.mod2Enabled) {
      this.mod2 = ctx.createOscillator();
      this.mod2.type = p.mod2Waveform;
      const mod2Freq = p.mod2Mode === 'fixed' ? p.mod2FixedFreq : frequency * p.mod2Ratio;
      this.mod2.frequency.value = mod2Freq;

      this.mod2Gain = ctx.createGain();
      this.mod2Gain.gain.value = 0;        // synchronous zero — prevents modulation bleed before attack ramp
      this.mod2Gain.gain.setValueAtTime(0, now);
      this.mod2Gain.gain.linearRampToValueAtTime(p.mod2Index, now + p.mod2Attack);
      this.mod2Gain.gain.linearRampToValueAtTime(p.mod2Index * p.mod2Sustain, now + p.mod2Attack + p.mod2Decay);
      this.mod2.connect(this.mod2Gain);

      if (p.routing === 'series') {
        // mod2 → mod1.frequency → carrier.frequency
        this.mod2Gain.connect(this.mod1.frequency);
        this.mod1Gain.connect(this.carrier.frequency);
      } else {
        // Both → carrier.frequency (parallel)
        this.mod1Gain.connect(this.carrier.frequency);
        this.mod2Gain.connect(this.carrier.frequency);
      }
    } else {
      this.mod1Gain.connect(this.carrier.frequency);
    }

    this.carrier.start(now);
    this.mod1.start(now);
    if (this.mod2) this.mod2.start(now);
  }

  release(params) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    try {
      // Carrier envelope release
      this.noteGain.gain.cancelScheduledValues(now);
      const cur = this.noteGain.gain.value;
      this.noteGain.gain.setValueAtTime(isFinite(cur) ? cur : 0, now);
      this.noteGain.gain.linearRampToValueAtTime(0, now + params.release);

      // Mod 1 envelope release
      this.mod1Gain.gain.cancelScheduledValues(now);
      const mod1Cur = this.mod1Gain.gain.value;
      this.mod1Gain.gain.setValueAtTime(isFinite(mod1Cur) ? mod1Cur : 0, now);
      this.mod1Gain.gain.linearRampToValueAtTime(0, now + params.mod1Release);

      // Mod 2 envelope release
      if (this.mod2Gain) {
        this.mod2Gain.gain.cancelScheduledValues(now);
        const mod2Cur = this.mod2Gain.gain.value;
        this.mod2Gain.gain.setValueAtTime(isFinite(mod2Cur) ? mod2Cur : 0, now);
        this.mod2Gain.gain.linearRampToValueAtTime(0, now + params.mod2Release);
      }

      const longestRelease = Math.max(params.release, params.mod1Release, this.mod2 ? params.mod2Release : 0);
      const stopAt = now + longestRelease + 0.15;
      this.carrier.stop(stopAt);
      this.mod1.stop(stopAt);
      if (this.mod2) this.mod2.stop(stopAt);

      const cleanupMs = (longestRelease + 0.25) * 1000;
      setTimeout(() => this._disconnect(), cleanupMs);
    } catch (e) {
      this._disconnect();
    }
  }

  updateLiveParams(params) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const tau = 0.05; // smooth transition constant

    try {
      this.carrier.type = params.carrierWaveform;
      this.mod1.type = params.mod1Waveform;

      const mod1Freq = params.mod1Mode === 'fixed'
        ? params.mod1FixedFreq
        : this.baseFrequency * params.mod1Ratio;
      this.mod1.frequency.setTargetAtTime(mod1Freq, now, tau);

      if (this.mod2 && params.mod2Enabled) {
        this.mod2.type = params.mod2Waveform;
        const mod2Freq = params.mod2Mode === 'fixed'
          ? params.mod2FixedFreq
          : this.baseFrequency * params.mod2Ratio;
        this.mod2.frequency.setTargetAtTime(mod2Freq, now, tau);
      }

      const noteAge = now - this.startTime;
      if (noteAge > params.attack + params.decay) {
        this.noteGain.gain.setTargetAtTime(params.carrierVolume * params.sustain, now, tau);
      }
      if (noteAge > params.mod1Attack + params.mod1Decay) {
        this.mod1Gain.gain.setTargetAtTime(params.mod1Index * params.mod1Sustain, now, tau);
      }
      if (this.mod2Gain && params.mod2Enabled && noteAge > params.mod2Attack + params.mod2Decay) {
        this.mod2Gain.gain.setTargetAtTime(params.mod2Index * params.mod2Sustain, now, tau);
      }
    } catch (e) {
      console.warn('Voice param update error:', e.message);
    }
  }

  _disconnect() {
    [this.carrier, this.mod1, this.mod2, this.mod1Gain, this.mod2Gain, this.noteGain]
      .filter(Boolean)
      .forEach(n => { try { n.disconnect(); } catch (_) {} });
  }
}

export class AudioEngine {
  #ctx = null;
  #masterGain = null;
  #analyser = null;
  #activeVoices = new Map();
  #params = null;

  constructor(params) {
    this.#params = { ...params };
  }

  async resume() {
    if (!this.#ctx) {
      this.#ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.#analyser = this.#ctx.createAnalyser();
      this.#analyser.fftSize = 2048;
      this.#masterGain = this.#ctx.createGain();
      this.#masterGain.gain.value = 0.45;

      // Limiter — prevents clipping when multiple voices sum together
      const limiter = this.#ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;  // start limiting at -3 dBFS
      limiter.knee.value = 0;        // hard knee
      limiter.ratio.value = 20;      // essentially a brick-wall limiter
      limiter.attack.value = 0.001;  // 1 ms — catches transients fast
      limiter.release.value = 0.1;   // 100 ms release

      this.#masterGain.connect(limiter);
      limiter.connect(this.#analyser);
      this.#analyser.connect(this.#ctx.destination);
    }
    if (this.#ctx.state === 'suspended') await this.#ctx.resume();
  }

  noteOn(noteId, frequency) {
    if (!this.#ctx) return;
    if (this.#activeVoices.has(noteId)) {
      this.#activeVoices.get(noteId).release(this.#params);
      this.#activeVoices.delete(noteId);
    }
    const voice = new Voice(this.#ctx, this.#masterGain, this.#params, frequency);
    this.#activeVoices.set(noteId, voice);
  }

  noteOff(noteId) {
    const voice = this.#activeVoices.get(noteId);
    if (!voice) return;
    voice.release(this.#params);
    this.#activeVoices.delete(noteId);
  }

  updateParams(newParams) {
    Object.assign(this.#params, newParams);
  }

  updateActiveVoices() {
    this.#activeVoices.forEach(v => v.updateLiveParams(this.#params));
  }

  stopAll() {
    this.#activeVoices.forEach(v => v.release(this.#params));
    this.#activeVoices.clear();
  }

  getParams() { return { ...this.#params }; }
  getAnalyser() { return this.#analyser; }

  getTimeDomainData() {
    if (!this.#analyser) return null;
    const data = new Uint8Array(this.#analyser.fftSize);
    this.#analyser.getByteTimeDomainData(data);
    return data;
  }

  getFrequencyData() {
    if (!this.#analyser) return null;
    const data = new Uint8Array(this.#analyser.frequencyBinCount);
    this.#analyser.getByteFrequencyData(data);
    return data;
  }
}
