export const DEFAULT_PARAMS = Object.freeze({
  carrierWaveform: 'sine',
  carrierVolume: 0.6,
  mod1Waveform: 'sine',
  mod1Mode: 'ratio',
  mod1Ratio: 1.0,
  mod1FixedFreq: 440,
  mod1Index: 100,
  mod2Enabled: false,
  mod2Waveform: 'sine',
  mod2Mode: 'ratio',
  mod2Ratio: 2.0,
  mod2FixedFreq: 880,
  mod2Index: 50,
  routing: 'parallel',
  attack: 0.05,
  decay: 0.2,
  sustain: 0.7,
  release: 0.5,
  // Modulator envelopes (control modulation index over time)
  mod1Attack: 0.01,
  mod1Decay: 0.3,
  mod1Sustain: 0.7,
  mod1Release: 0.5,
  mod2Attack: 0.01,
  mod2Decay: 0.3,
  mod2Sustain: 0.7,
  mod2Release: 0.5,
});

export const BUILT_IN_PRESETS = {
  bell: {
    carrierWaveform: 'sine', carrierVolume: 0.65,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 1.4, mod1FixedFreq: 616, mod1Index: 450,
    mod2Enabled: true, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 7, mod2FixedFreq: 3080, mod2Index: 80,
    routing: 'parallel',
    attack: 0.01, decay: 0.8, sustain: 0.1, release: 2.5,
    // Mod envelopes: brightness fades quickly on attack — classic bell character
    mod1Attack: 0.01, mod1Decay: 0.5, mod1Sustain: 0.0, mod1Release: 0.5,
    mod2Attack: 0.01, mod2Decay: 0.3, mod2Sustain: 0.0, mod2Release: 0.3,
  },
  brass: {
    carrierWaveform: 'sawtooth', carrierVolume: 0.55,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 1, mod1FixedFreq: 440, mod1Index: 200,
    mod2Enabled: true, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 3, mod2FixedFreq: 1320, mod2Index: 40,
    routing: 'series',
    attack: 0.08, decay: 0.15, sustain: 0.8, release: 0.3,
    // Mod envelopes: slow attack gives brassy "blat", sustains bright
    mod1Attack: 0.06, mod1Decay: 0.1, mod1Sustain: 0.9, mod1Release: 0.3,
    mod2Attack: 0.04, mod2Decay: 0.1, mod2Sustain: 0.8, mod2Release: 0.2,
  },
  ePiano: {
    carrierWaveform: 'sine', carrierVolume: 0.7,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 2, mod1FixedFreq: 880, mod1Index: 200,
    mod2Enabled: false, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 1, mod2FixedFreq: 440, mod2Index: 0,
    routing: 'parallel',
    attack: 0.02, decay: 0.6, sustain: 0.4, release: 1.0,
    // Mod envelope: brightness decays like a real e-piano tine
    mod1Attack: 0.02, mod1Decay: 0.5, mod1Sustain: 0.2, mod1Release: 0.8,
  },
  bass: {
    carrierWaveform: 'sine', carrierVolume: 0.8,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 0.5, mod1FixedFreq: 55, mod1Index: 150,
    mod2Enabled: false, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 2, mod2FixedFreq: 220, mod2Index: 0,
    routing: 'parallel',
    attack: 0.03, decay: 0.2, sustain: 0.7, release: 0.3,
  },
  wobble: {
    carrierWaveform: 'sawtooth', carrierVolume: 0.65,
    mod1Waveform: 'sawtooth', mod1Mode: 'fixed', mod1Ratio: 0.25, mod1FixedFreq: 8, mod1Index: 800,
    mod2Enabled: false, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 1, mod2FixedFreq: 440, mod2Index: 0,
    routing: 'parallel',
    attack: 0.05, decay: 0.1, sustain: 0.9, release: 0.3,
  },
  percussive: {
    carrierWaveform: 'sine', carrierVolume: 0.75,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 4, mod1FixedFreq: 3520, mod1Index: 600,
    mod2Enabled: false, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 1, mod2FixedFreq: 440, mod2Index: 0,
    routing: 'parallel',
    attack: 0.005, decay: 0.15, sustain: 0.05, release: 0.1,
  },
  strings: {
    carrierWaveform: 'sawtooth', carrierVolume: 0.5,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 1, mod1FixedFreq: 440, mod1Index: 60,
    mod2Enabled: true, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 2, mod2FixedFreq: 880, mod2Index: 30,
    routing: 'parallel',
    attack: 0.4, decay: 0.3, sustain: 0.8, release: 0.8,
  },
  organ: {
    carrierWaveform: 'sine', carrierVolume: 0.6,
    mod1Waveform: 'sine', mod1Mode: 'ratio', mod1Ratio: 2, mod1FixedFreq: 880, mod1Index: 300,
    mod2Enabled: true, mod2Waveform: 'sine', mod2Mode: 'ratio', mod2Ratio: 3, mod2FixedFreq: 1320, mod2Index: 150,
    routing: 'parallel',
    attack: 0.01, decay: 0.01, sustain: 1.0, release: 0.05,
  },
};

export class PresetManager {
  #storageKey = 'fmSynthUserPresets';
  #onLoad;
  #listEl;

  constructor(listContainerId, onLoad) {
    this.#onLoad = onLoad;
    this.#listEl = document.getElementById(listContainerId);
    this.renderUserPresets();
  }

  getBuiltIn(name) {
    const base = BUILT_IN_PRESETS[name] ?? DEFAULT_PARAMS;
    return { ...DEFAULT_PARAMS, ...base };
  }

  saveUser(name, params) {
    if (!name.trim()) return;
    const all = this.#readStorage();
    all[name.trim()] = { ...params };
    this.#writeStorage(all);
    this.renderUserPresets();
  }

  deleteUser(name) {
    const all = this.#readStorage();
    delete all[name];
    this.#writeStorage(all);
    this.renderUserPresets();
  }

  loadUser(name) {
    const all = this.#readStorage();
    if (all[name]) this.#onLoad({ ...DEFAULT_PARAMS, ...all[name] });
  }

  renderUserPresets() {
    if (!this.#listEl) return;
    const all = this.#readStorage();
    const names = Object.keys(all);
    if (names.length === 0) {
      this.#listEl.innerHTML = '<p class="text-slate-500 text-xs italic">No saved presets yet.</p>';
      return;
    }
    this.#listEl.innerHTML = '';
    names.forEach(name => {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-1 mb-1';

      const btn = document.createElement('button');
      btn.textContent = name;
      btn.className = 'flex-1 text-left text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 px-2 py-1 rounded truncate';
      btn.addEventListener('click', () => this.loadUser(name));

      const del = document.createElement('button');
      del.innerHTML = '&times;';
      del.title = 'Delete';
      del.className = 'text-slate-500 hover:text-red-400 text-sm px-1 leading-none';
      del.addEventListener('click', () => this.deleteUser(name));

      row.append(btn, del);
      this.#listEl.appendChild(row);
    });
  }

  #readStorage() {
    try { return JSON.parse(localStorage.getItem(this.#storageKey) || '{}'); } catch { return {}; }
  }
  #writeStorage(obj) {
    try { localStorage.setItem(this.#storageKey, JSON.stringify(obj)); } catch (e) { console.warn('localStorage write failed:', e); }
  }
}
