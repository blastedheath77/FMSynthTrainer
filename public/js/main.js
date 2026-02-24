import { AudioEngine } from './audio.js';
import { Visualizer } from './visualizer.js';
import { Keyboard } from './keyboard.js';
import { PresetManager, BUILT_IN_PRESETS, DEFAULT_PARAMS } from './presets.js';
import { ChatUI } from './chat.js';

// ── Learning module content ────────────────────────────────────────────

const MODULES = [
  {
    title: '1. FM Synthesis Basics',
    content: `<h3 class="text-lg font-semibold text-indigo-400 mb-3">What is FM Synthesis?</h3>
<p class="mb-3">Frequency Modulation (FM) synthesis creates complex timbres by using one oscillator — the <strong class="text-slate-200">Modulator</strong> — to rapidly change the frequency of another oscillator — the <strong class="text-slate-200">Carrier</strong>.</p>
<p class="mb-3">When the modulation is fast enough (audio-rate), the ear can't track the individual frequency changes. Instead, we hear entirely new frequencies called <strong class="text-slate-200">sidebands</strong>. These sidebands give FM sounds their characteristic bright, complex character.</p>
<div class="bg-indigo-950 border border-indigo-700 rounded p-3 mt-4">
  <p class="text-indigo-300 font-medium mb-1">Try it:</p>
  <p class="text-slate-300 text-sm">Set Mod 1 Index to 0 and play a note — you'll hear a pure tone. Slowly increase the index and listen to new harmonics appear.</p>
</div>`,
  },
  {
    title: '2. C:M Ratios',
    content: `<h3 class="text-lg font-semibold text-indigo-400 mb-3">Carrier : Modulator Ratios</h3>
<p class="mb-3">The ratio between the carrier and modulator frequencies determines the <strong class="text-slate-200">harmonic character</strong> of the sound.</p>
<ul class="space-y-2 mb-4 ml-4">
  <li><span class="text-green-400 font-medium">Integer ratios (1:1, 1:2, 2:1)</span> — sidebands fall on harmonic partials. The sound is musical and stable, like brass or piano.</li>
  <li><span class="text-orange-400 font-medium">Non-integer ratios (1:1.4, 1:2.7)</span> — inharmonic sidebands. The sound has a metallic, bell-like quality.</li>
</ul>
<div class="bg-indigo-950 border border-indigo-700 rounded p-3">
  <p class="text-indigo-300 font-medium mb-1">Try it:</p>
  <p class="text-slate-300 text-sm">Load the Bell preset. The 1:1.4 ratio creates an inharmonic bell. Change the ratio to 1:1 or 1:2 and hear how the sound becomes more "tonal".</p>
</div>`,
  },
  {
    title: '3. Modulation Index',
    content: `<h3 class="text-lg font-semibold text-indigo-400 mb-3">The Modulation Index (β)</h3>
<p class="mb-3">The modulation index (β) controls <strong class="text-slate-200">how many sidebands</strong> are created and how strong they are. It's the amount of frequency deviation applied by the modulator.</p>
<ul class="space-y-2 mb-4 ml-4">
  <li><span class="text-blue-400 font-medium">Low index (0–100)</span> — subtle timbral colour, few sidebands</li>
  <li><span class="text-yellow-400 font-medium">Medium index (100–400)</span> — rich, full sound with many harmonics</li>
  <li><span class="text-red-400 font-medium">High index (400+)</span> — complex, noisy, dense spectrum</li>
</ul>
<p class="text-sm text-slate-400">Mathematically, the sidebands appear at frequencies: f<sub>c</sub> ± n·f<sub>m</sub> (where n = 1, 2, 3…). Their amplitudes are given by Bessel functions — which is why FM can produce a huge variety of timbres.</p>`,
  },
  {
    title: '4. ADSR Envelope',
    content: `<h3 class="text-lg font-semibold text-indigo-400 mb-3">Shaping Sound Over Time</h3>
<p class="mb-4">The ADSR envelope controls the <strong class="text-slate-200">volume over time</strong> for each note:</p>
<ul class="space-y-3 mb-4 ml-4">
  <li><span class="text-green-400 font-medium">Attack</span> — how quickly the sound rises from silence to full volume</li>
  <li><span class="text-yellow-400 font-medium">Decay</span> — how quickly it falls to the sustain level after the peak</li>
  <li><span class="text-orange-400 font-medium">Sustain</span> — the level held while the key is held down</li>
  <li><span class="text-purple-400 font-medium">Release</span> — how long it takes to fade to silence after the key is released</li>
</ul>
<div class="bg-indigo-950 border border-indigo-700 rounded p-3">
  <p class="text-indigo-300 font-medium mb-1">Try it:</p>
  <p class="text-slate-300 text-sm">Load the Bell preset — notice the very fast attack and long release. Compare with Strings which has a slow attack. The ADSR curve in the middle panel updates live as you adjust.</p>
</div>`,
  },
  {
    title: '5. 2-Operator & Routing',
    content: `<h3 class="text-lg font-semibold text-indigo-400 mb-3">Two-Operator FM & Routing</h3>
<p class="mb-3">This trainer supports <strong class="text-slate-200">two modulators</strong> (Mod 1 and Mod 2) with two routing configurations:</p>
<div class="space-y-4 mb-4">
  <div class="bg-slate-800 rounded p-3">
    <p class="text-green-400 font-medium mb-1">Parallel</p>
    <p class="text-slate-300 text-sm">Both modulators independently affect the carrier's frequency. Their modulation effects add together, creating a richer but more predictable spectrum.</p>
    <p class="text-slate-500 text-xs mt-1 font-mono">Mod1 → Carrier.freq; Mod2 → Carrier.freq</p>
  </div>
  <div class="bg-slate-800 rounded p-3">
    <p class="text-orange-400 font-medium mb-1">Series (Cascaded)</p>
    <p class="text-slate-300 text-sm">Mod 2 modulates the frequency of Mod 1, which then modulates the carrier. This creates FM-of-FM — much denser, more complex sidebands. Great for metallic and chaotic textures.</p>
    <p class="text-slate-500 text-xs mt-1 font-mono">Mod2 → Mod1.freq → Carrier.freq</p>
  </div>
</div>
<p class="text-slate-400 text-sm">Classic synthesisers like the Yamaha DX7 used up to 6 operators in various routing algorithms to create its vast range of sounds.</p>`,
  },
];

// ── Explanation text generator ─────────────────────────────────────────

function buildExplanation(p) {
  const parts = [];

  if (p.mod1Mode === 'ratio') {
    const r = p.mod1Ratio;
    if (r === 1) parts.push('1:1 ratio — symmetrical sidebands, classic FM tone.');
    else if (Number.isInteger(r) || Number.isInteger(1 / r)) parts.push(`1:${r} integer ratio — harmonic sidebands, musical character.`);
    else parts.push(`1:${r} non-integer ratio — inharmonic sidebands, bell/metallic quality.`);
  } else {
    parts.push(`Mod 1 fixed at ${p.mod1FixedFreq}Hz — constant modulation regardless of pitch.`);
  }

  if (p.mod1Index < 50) parts.push('Low index: subtle timbral colour.');
  else if (p.mod1Index < 300) parts.push('Medium index: rich harmonic content.');
  else parts.push('High index: dense, complex, bright spectrum.');

  if (p.mod2Enabled) {
    parts.push(p.routing === 'series'
      ? 'Series routing: Mod2 modulates Mod1, creating FM-of-FM cascaded sidebands.'
      : 'Parallel routing: both modulators add their sidebands to the carrier.');
  }

  return parts.join(' ');
}

// ── App entry point ────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  let params = { ...DEFAULT_PARAMS };

  const engine = new AudioEngine(params);
  const viz = new Visualizer(engine);
  viz.init({
    scope:    'canvas-scope',
    spectrum: 'canvas-spectrum',
    carrier:  'canvas-carrier',
    mod1:     'canvas-mod1',
    mod2:     'canvas-mod2',
    result:   'canvas-result',
    adsr:     'canvas-adsr',
  });
  viz.updateParams(params);
  viz.start();

  const keyboard = new Keyboard(
    'keyboard-container',
    (noteId, freq) => engine.noteOn(noteId, freq),
    (noteId) => engine.noteOff(noteId),
  );

  const presetManager = new PresetManager('preset-list', applyParams);

  const chat = new ChatUI(
    { toggle: 'chat-toggle-btn', messages: 'chat-messages', input: 'chat-input', send: 'chat-send-btn' },
    () => engine.getParams(),
  );

  // Resume AudioContext on first user gesture
  const resume = async () => {
    await engine.resume();
    document.removeEventListener('click', resume);
    document.removeEventListener('keydown', resume);
  };
  document.addEventListener('click', resume, { once: true });
  document.addEventListener('keydown', resume, { once: true });

  // ── Apply params to engine + UI ──────────────────────────────────────

  function applyParams(p) {
    params = { ...p };
    engine.updateParams(params);
    viz.updateParams(params);
    updateAllUI(params);
    updateExplanation(params);
  }

  function updateExplanation(p) {
    const el = document.getElementById('explanation-text');
    if (el) el.textContent = buildExplanation(p);
  }

  // ── Bind all controls ────────────────────────────────────────────────

  function bindSlider(id, key, parse, displayId, fmt) {
    const slider = document.getElementById(id);
    const display = document.getElementById(displayId);
    if (!slider) return;
    slider.addEventListener('input', () => {
      const val = parse(slider.value);
      params[key] = val;
      engine.updateParams(params);
      engine.updateActiveVoices();
      viz.updateParams(params);
      updateExplanation(params);
      if (display) display.textContent = fmt ? fmt(val) : val;
    });
  }

  function bindSelect(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      params[key] = el.value;
      engine.updateParams(params);
      engine.updateActiveVoices();
      viz.updateParams(params);
    });
  }

  function bindCheckbox(id, key, onChange) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      params[key] = el.checked;
      engine.updateParams(params);
      onChange?.();
      viz.updateParams(params);
      updateExplanation(params);
    });
  }

  // Carrier
  bindSelect('carrier-waveform', 'carrierWaveform');
  bindSlider('carrier-volume', 'carrierVolume', parseFloat, 'carrier-volume-value', v => v.toFixed(2));

  // Mod 1
  bindSelect('mod1-waveform', 'mod1Waveform');
  bindSlider('mod1-ratio', 'mod1Ratio', parseFloat, 'mod1-ratio-value', v => `1:${v.toFixed(2)}`);
  bindSlider('mod1-index', 'mod1Index', parseInt, 'mod1-index-value');
  bindSlider('mod1-fixed-freq', 'mod1FixedFreq', parseInt, 'mod1-fixed-freq-value', v => `${v}Hz`);
  (() => {
    const el = document.getElementById('mod1-mode');
    if (!el) return;
    el.addEventListener('change', () => {
      params.mod1Mode = el.checked ? 'fixed' : 'ratio';
      engine.updateParams(params);
      engine.updateActiveVoices();
      viz.updateParams(params);
      toggleMod1Mode(params.mod1Mode);
      updateExplanation(params);
    });
  })();

  // Mod 2 enable/disable
  const mod2Section = document.getElementById('mod2-section');
  const routingSection = document.getElementById('routing-section');

  (() => {
    const el = document.getElementById('mod2-enabled');
    if (!el) return;
    el.addEventListener('change', () => {
      params.mod2Enabled = el.checked;
      engine.updateParams(params);
      engine.updateActiveVoices();
      viz.updateParams(params);
      updateExplanation(params);
      if (mod2Section) mod2Section.classList.toggle('hidden', !el.checked);
      if (routingSection) routingSection.classList.toggle('hidden', !el.checked);
      updateMod2EnvTab(el.checked);
    });
  })();

  // Mod 2 controls
  bindSelect('mod2-waveform', 'mod2Waveform');
  bindSlider('mod2-ratio', 'mod2Ratio', parseFloat, 'mod2-ratio-value', v => `1:${v.toFixed(2)}`);
  bindSlider('mod2-index', 'mod2Index', parseInt, 'mod2-index-value');
  bindSlider('mod2-fixed-freq', 'mod2FixedFreq', parseInt, 'mod2-fixed-freq-value', v => `${v}Hz`);
  (() => {
    const el = document.getElementById('mod2-mode');
    if (!el) return;
    el.addEventListener('change', () => {
      params.mod2Mode = el.checked ? 'fixed' : 'ratio';
      engine.updateParams(params);
      engine.updateActiveVoices();
      viz.updateParams(params);
      toggleMod2Mode(params.mod2Mode);
    });
  })();

  // Routing
  document.querySelectorAll('input[name="routing"]').forEach(radio => {
    radio.addEventListener('change', () => {
      params.routing = radio.value;
      engine.updateParams(params);
      updateExplanation(params);
    });
  });

  // Envelope tabs
  const envTabs = document.querySelectorAll('.env-tab');
  const TAB_ACTIVE_CLASS = { carrier: 'env-tab--carrier', mod1: 'env-tab--mod1', mod2: 'env-tab--mod2' };

  function switchEnvTab(env) {
    envTabs.forEach(t => {
      t.classList.remove('env-tab--carrier', 'env-tab--mod1', 'env-tab--mod2');
    });
    document.querySelectorAll('.env-panel').forEach(p => p.classList.add('hidden'));
    const activeTab = document.querySelector(`.env-tab[data-env="${env}"]`);
    if (activeTab && !activeTab.classList.contains('env-tab--dim')) {
      activeTab.classList.add(TAB_ACTIVE_CLASS[env]);
      document.getElementById(`env-panel-${env}`)?.classList.remove('hidden');
      viz.setActiveEnv(env);
    }
  }

  envTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (!tab.classList.contains('env-tab--dim')) switchEnvTab(tab.dataset.env);
    });
  });

  function updateMod2EnvTab(enabled) {
    const tab = document.getElementById('env-tab-mod2');
    const lnk = document.getElementById('env-link-btn');
    if (tab) tab.classList.toggle('env-tab--dim', !enabled);
    if (lnk) lnk.classList.toggle('env-tab--dim', !enabled);
    // If mod2 disabled while linked, silently unlink
    if (!enabled && envLinked) setEnvLinked(false);
    // If currently on mod2 tab and mod2 was just disabled, switch to carrier
    if (!enabled && tab?.classList.contains('env-tab--mod2')) switchEnvTab('carrier');
  }

  // ── Envelope link (Mod 2 mirrors Mod 1) ─────────────────────────────

  let envLinked = false;
  const linkBtn = document.getElementById('env-link-btn');

  function setEnvLinked(on) {
    envLinked = on;
    linkBtn?.classList.toggle('env-link-btn--active', on);
    const icon = linkBtn?.querySelector('i');
    if (icon) icon.className = on ? 'fas fa-link' : 'fas fa-link-slash';
    const notice = document.getElementById('env-link-notice');
    if (notice) notice.classList.toggle('hidden', !on);
    // Disable Mod 2 ADSR sliders while linked so they can't be edited independently
    ['mod2-attack', 'mod2-decay', 'mod2-sustain', 'mod2-release'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = on;
    });
    if (on) syncMod2EnvToMod1();
  }

  function syncMod2EnvToMod1() {
    params.mod2Attack  = params.mod1Attack;
    params.mod2Decay   = params.mod1Decay;
    params.mod2Sustain = params.mod1Sustain;
    params.mod2Release = params.mod1Release;
    engine.updateParams(params);
    engine.updateActiveVoices();
    setVal('mod2-attack',  params.mod2Attack);  setText('mod2-attack-value',  `${params.mod2Attack.toFixed(2)}s`);
    setVal('mod2-decay',   params.mod2Decay);   setText('mod2-decay-value',   `${params.mod2Decay.toFixed(2)}s`);
    setVal('mod2-sustain', params.mod2Sustain); setText('mod2-sustain-value', params.mod2Sustain.toFixed(2));
    setVal('mod2-release', params.mod2Release); setText('mod2-release-value', `${params.mod2Release.toFixed(2)}s`);
    viz.updateParams(params);
  }

  linkBtn?.addEventListener('click', () => {
    if (linkBtn.classList.contains('env-tab--dim')) return;
    setEnvLinked(!envLinked);
  });

  // Carrier ADSR
  bindSlider('attack', 'attack', parseFloat, 'attack-value', v => `${v.toFixed(2)}s`);
  bindSlider('decay', 'decay', parseFloat, 'decay-value', v => `${v.toFixed(2)}s`);
  bindSlider('sustain', 'sustain', parseFloat, 'sustain-value', v => v.toFixed(2));
  bindSlider('release', 'release', parseFloat, 'release-value', v => `${v.toFixed(2)}s`);

  // Mod 1 ADSR — also sync to Mod 2 when linked
  bindSlider('mod1-attack', 'mod1Attack', parseFloat, 'mod1-attack-value', v => `${v.toFixed(2)}s`);
  bindSlider('mod1-decay', 'mod1Decay', parseFloat, 'mod1-decay-value', v => `${v.toFixed(2)}s`);
  bindSlider('mod1-sustain', 'mod1Sustain', parseFloat, 'mod1-sustain-value', v => v.toFixed(2));
  bindSlider('mod1-release', 'mod1Release', parseFloat, 'mod1-release-value', v => `${v.toFixed(2)}s`);
  ['mod1-attack', 'mod1-decay', 'mod1-sustain', 'mod1-release'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => { if (envLinked) syncMod2EnvToMod1(); });
  });

  // Mod 2 ADSR
  bindSlider('mod2-attack', 'mod2Attack', parseFloat, 'mod2-attack-value', v => `${v.toFixed(2)}s`);
  bindSlider('mod2-decay', 'mod2Decay', parseFloat, 'mod2-decay-value', v => `${v.toFixed(2)}s`);
  bindSlider('mod2-sustain', 'mod2Sustain', parseFloat, 'mod2-sustain-value', v => v.toFixed(2));
  bindSlider('mod2-release', 'mod2Release', parseFloat, 'mod2-release-value', v => `${v.toFixed(2)}s`);

  // Built-in preset buttons
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('preset-btn--active'));
      btn.classList.add('preset-btn--active');
      applyParams(presetManager.getBuiltIn(btn.dataset.preset));
    });
  });

  // Save user preset
  document.getElementById('save-preset-btn')?.addEventListener('click', () => {
    const name = document.getElementById('preset-name-input')?.value.trim();
    if (!name) { showToast('Enter a preset name first.', 'error'); return; }
    presetManager.saveUser(name, params);
    document.getElementById('preset-name-input').value = '';
    showToast(`Saved "${name}"!`);
  });

  // Learning modules modal
  const modal = document.getElementById('learning-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalContent = document.getElementById('modal-content');

  document.querySelectorAll('.module-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.module, 10);
      const mod = MODULES[idx];
      if (!mod || !modal) return;
      modalTitle.textContent = mod.title;
      modalContent.innerHTML = mod.content;
      modal.classList.add('modal-open');
    });
  });

  document.getElementById('close-modal-btn')?.addEventListener('click', () => modal?.classList.remove('modal-open'));
  modal?.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('modal-open'); });

  // Panic (stop all notes)
  document.getElementById('panic-btn')?.addEventListener('click', () => {
    engine.stopAll();
    showToast('All notes off.', 'info');
  });

  // ── Sync UI from params ──────────────────────────────────────────────

  function updateAllUI(p) {
    setVal('carrier-waveform', p.carrierWaveform);
    setVal('carrier-volume', p.carrierVolume);
    setText('carrier-volume-value', p.carrierVolume.toFixed(2));

    setVal('mod1-waveform', p.mod1Waveform);
    setVal('mod1-ratio', p.mod1Ratio);
    setText('mod1-ratio-value', `1:${p.mod1Ratio.toFixed(2)}`);
    setVal('mod1-index', p.mod1Index);
    setText('mod1-index-value', p.mod1Index);
    setVal('mod1-fixed-freq', p.mod1FixedFreq);
    setText('mod1-fixed-freq-value', `${p.mod1FixedFreq}Hz`);
    setChecked('mod1-mode', p.mod1Mode === 'fixed');
    toggleMod1Mode(p.mod1Mode);

    setChecked('mod2-enabled', p.mod2Enabled);
    if (mod2Section) mod2Section.classList.toggle('hidden', !p.mod2Enabled);
    if (routingSection) routingSection.classList.toggle('hidden', !p.mod2Enabled);
    updateMod2EnvTab(p.mod2Enabled);

    setVal('mod2-waveform', p.mod2Waveform);
    setVal('mod2-ratio', p.mod2Ratio);
    setText('mod2-ratio-value', `1:${p.mod2Ratio.toFixed(2)}`);
    setVal('mod2-index', p.mod2Index);
    setText('mod2-index-value', p.mod2Index);
    setVal('mod2-fixed-freq', p.mod2FixedFreq);
    setText('mod2-fixed-freq-value', `${p.mod2FixedFreq}Hz`);
    setChecked('mod2-mode', p.mod2Mode === 'fixed');
    toggleMod2Mode(p.mod2Mode);

    document.querySelectorAll('input[name="routing"]').forEach(r => { r.checked = r.value === p.routing; });

    setVal('attack', p.attack); setText('attack-value', `${p.attack.toFixed(2)}s`);
    setVal('decay', p.decay); setText('decay-value', `${p.decay.toFixed(2)}s`);
    setVal('sustain', p.sustain); setText('sustain-value', p.sustain.toFixed(2));
    setVal('release', p.release); setText('release-value', `${p.release.toFixed(2)}s`);

    setVal('mod1-attack', p.mod1Attack); setText('mod1-attack-value', `${p.mod1Attack.toFixed(2)}s`);
    setVal('mod1-decay', p.mod1Decay); setText('mod1-decay-value', `${p.mod1Decay.toFixed(2)}s`);
    setVal('mod1-sustain', p.mod1Sustain); setText('mod1-sustain-value', p.mod1Sustain.toFixed(2));
    setVal('mod1-release', p.mod1Release); setText('mod1-release-value', `${p.mod1Release.toFixed(2)}s`);

    setVal('mod2-attack', p.mod2Attack); setText('mod2-attack-value', `${p.mod2Attack.toFixed(2)}s`);
    setVal('mod2-decay', p.mod2Decay); setText('mod2-decay-value', `${p.mod2Decay.toFixed(2)}s`);
    setVal('mod2-sustain', p.mod2Sustain); setText('mod2-sustain-value', p.mod2Sustain.toFixed(2));
    setVal('mod2-release', p.mod2Release); setText('mod2-release-value', `${p.mod2Release.toFixed(2)}s`);
  }

  function toggleMod1Mode(mode) {
    const ratioRow = document.getElementById('mod1-ratio-row');
    const fixedRow = document.getElementById('mod1-fixed-row');
    ratioRow?.classList.toggle('hidden', mode === 'fixed');
    fixedRow?.classList.toggle('hidden', mode !== 'fixed');
  }
  function toggleMod2Mode(mode) {
    const ratioRow = document.getElementById('mod2-ratio-row');
    const fixedRow = document.getElementById('mod2-fixed-row');
    ratioRow?.classList.toggle('hidden', mode === 'fixed');
    fixedRow?.classList.toggle('hidden', mode !== 'fixed');
  }

  function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val; }
  function setText(id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; }
  function setChecked(id, v) { const el = document.getElementById(id); if (el) el.checked = v; }

  // ── Toast notifications ──────────────────────────────────────────────

  function showToast(msg, type = 'success') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `toast toast--${type} toast--visible`;
    setTimeout(() => el.classList.remove('toast--visible'), 2500);
  }

  // Initialise UI with defaults — defer one frame so canvases have real dimensions
  requestAnimationFrame(() => applyParams(params));
});
