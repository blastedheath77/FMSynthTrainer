// All canvas rendering: live oscilloscope, spectrum, mathematical waveform previews, ADSR curve

export class Visualizer {
  #engine;
  #canvases = {};
  #ctxs = {};
  #rafId = null;
  #params = null;
  #activeEnv = 'carrier'; // 'carrier' | 'mod1' | 'mod2'

  constructor(engine) {
    this.#engine = engine;
  }

  init(canvasIds) {
    Object.entries(canvasIds).forEach(([key, id]) => {
      const el = document.getElementById(id);
      if (el) {
        this.#canvases[key] = el;
        this.#ctxs[key] = el.getContext('2d');
        new ResizeObserver(() => this.#resizeCanvas(el)).observe(el);
        this.#resizeCanvas(el);
      }
    });
  }

  start() {
    const loop = () => {
      this.#rafId = requestAnimationFrame(loop);
      this.#drawLiveCanvases();
    };
    loop();
  }

  stop() {
    if (this.#rafId) cancelAnimationFrame(this.#rafId);
    this.#rafId = null;
  }

  updateParams(params) {
    this.#params = { ...params };
    this.#drawMathPreviews();
    this.drawADSR();
  }

  setActiveEnv(env) {
    this.#activeEnv = env;
    this.drawADSR();
  }

  // ── Live canvases (called every frame) ───────────────────────────────

  #drawLiveCanvases() {
    const tdData = this.#engine.getTimeDomainData();
    const fqData = this.#engine.getFrequencyData();

    if (tdData) this.#drawOscilloscope(tdData);
    if (fqData) this.#drawSpectrum(fqData);
  }

  #drawOscilloscope(data) {
    const c = this.#ctxs.scope;
    if (!c) return;
    const { width, height } = c.canvas;
    if (!width || !height) return;

    c.fillStyle = '#020817';
    c.fillRect(0, 0, width, height);

    // Grid lines
    c.strokeStyle = 'rgba(99,102,241,0.12)';
    c.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (height / 4) * i;
      c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const x = (width / 6) * i;
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, height); c.stroke();
    }

    // Zero-crossing stabilisation
    let startIdx = 0;
    for (let i = 1; i < data.length / 2; i++) {
      if (data[i - 1] < 128 && data[i] >= 128) { startIdx = i; break; }
    }

    const centerY = height / 2;
    const amp = height * 0.45;
    const step = width / Math.min(data.length, width * 2);

    c.beginPath();
    c.strokeStyle = '#22d3ee'; // cyan-400 - phosphor look
    c.lineWidth = 1.5 * (window.devicePixelRatio || 1);
    c.shadowColor = 'rgba(34,211,238,0.5)';
    c.shadowBlur = 4;

    let drew = false;
    for (let i = 0; i < width / step && startIdx + i < data.length; i++) {
      const x = i * step;
      const y = centerY - ((data[startIdx + i] - 128) / 128) * amp;
      if (!drew) { c.moveTo(x, y); drew = true; } else { c.lineTo(x, y); }
    }
    c.stroke();
    c.shadowBlur = 0;
  }

  #drawSpectrum(data) {
    const c = this.#ctxs.spectrum;
    if (!c) return;
    const { width, height } = c.canvas;
    if (!width || !height) return;

    c.fillStyle = '#020817';
    c.fillRect(0, 0, width, height);

    // Log-scale frequency axis (more musically useful)
    const nyquist = data.length;
    const logMin = Math.log2(1);
    const logMax = Math.log2(nyquist);

    for (let x = 0; x < width; x++) {
      const logIdx = logMin + (x / width) * (logMax - logMin);
      const binIdx = Math.floor(Math.pow(2, logIdx));
      const v = data[Math.min(binIdx, nyquist - 1)] / 255;
      const barH = v * height;

      const gradient = c.createLinearGradient(0, height - barH, 0, height);
      gradient.addColorStop(0, `rgba(139,92,246,${0.4 + v * 0.6})`);   // violet
      gradient.addColorStop(1, `rgba(236,72,153,${0.3 + v * 0.5})`);   // pink
      c.fillStyle = gradient;
      c.fillRect(x, height - barH, 1, barH);
    }
  }

  // ── Mathematical previews (on param change) ───────────────────────────

  #drawMathPreviews() {
    if (!this.#params) return;
    const p = this.#params;
    const mod1Freq = p.mod1Mode === 'fixed' ? p.mod1FixedFreq : 440 * p.mod1Ratio;

    this.#drawWavePreview('carrier', p.carrierWaveform, 440, '#60a5fa');
    this.#drawWavePreview('mod1', p.mod1Waveform, mod1Freq, '#4ade80');

    if (p.mod2Enabled) {
      const mod2Freq = p.mod2Mode === 'fixed' ? p.mod2FixedFreq : 440 * p.mod2Ratio;
      this.#drawWavePreview('mod2', p.mod2Waveform, mod2Freq, '#fb923c');
    } else {
      this.#clearCanvas('mod2');
    }

    this.#drawFMResult();
  }

  #drawWavePreview(key, type, frequency, color) {
    const c = this.#ctxs[key];
    if (!c) return;
    const { width, height } = c.canvas;
    if (!width || !height) return;

    c.fillStyle = '#020817';
    c.fillRect(0, 0, width, height);
    this.#drawGridLines(c, width, height);

    const centerY = height / 2;
    const amp = height * 0.38;
    const cycles = Math.max(2, Math.min(8, frequency / 100));
    const timeScale = Math.PI * 2 * cycles;

    c.beginPath();
    for (let x = 0; x < width; x++) {
      const t = (x / width) * timeScale;
      const y = centerY - this.#wave(type, t) * amp;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.strokeStyle = color;
    c.lineWidth = 2 * (window.devicePixelRatio || 1);
    c.stroke();
  }

  #drawFMResult() {
    const c = this.#ctxs.result;
    if (!c || !this.#params) return;
    const { width, height } = c.canvas;
    if (!width || !height) return;

    const p = this.#params;
    c.fillStyle = '#020817';
    c.fillRect(0, 0, width, height);
    this.#drawGridLines(c, width, height);

    const centerY = height / 2;
    const amp = height * 0.38;
    const cycles = 5;
    const ts = Math.PI * 2 * cycles;
    const vizScale = 1 / 200; // scale mod index for visual

    const mod1Freq = p.mod1Mode === 'fixed' ? p.mod1FixedFreq : 440 * p.mod1Ratio;
    const mod2Freq = p.mod2Mode === 'fixed' ? p.mod2FixedFreq : 440 * p.mod2Ratio;
    const normC = 1; const normM1 = mod1Freq / 440; const normM2 = mod2Freq / 440;

    c.beginPath();
    for (let x = 0; x < width; x++) {
      const t = (x / width) * ts;
      let modulation;
      if (p.mod2Enabled && p.routing === 'series') {
        const m2 = this.#wave(p.mod2Waveform, t * normM2) * p.mod2Index * vizScale;
        modulation = this.#wave(p.mod1Waveform, t * normM1 + m2) * p.mod1Index * vizScale;
      } else if (p.mod2Enabled) {
        const m1 = this.#wave(p.mod1Waveform, t * normM1) * p.mod1Index * vizScale;
        const m2 = this.#wave(p.mod2Waveform, t * normM2) * p.mod2Index * vizScale;
        modulation = m1 + m2;
      } else {
        modulation = this.#wave(p.mod1Waveform, t * normM1) * p.mod1Index * vizScale;
      }
      const y = centerY - this.#wave(p.carrierWaveform, t * normC + modulation) * amp;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.strokeStyle = '#c084fc';
    c.lineWidth = 2 * (window.devicePixelRatio || 1);
    c.stroke();
  }

  drawADSR() {
    const c = this.#ctxs.adsr;
    if (!c || !this.#params) return;
    const { width, height } = c.canvas;
    if (!width || !height) return;

    const p = this.#params;

    // Pick envelope params + colour based on active tab
    let a, d, s, r, stroke, gradTop, gradBot;
    if (this.#activeEnv === 'mod1') {
      a = p.mod1Attack; d = p.mod1Decay; s = p.mod1Sustain; r = p.mod1Release;
      stroke = '#4ade80';
      gradTop = 'rgba(74,222,128,0.35)'; gradBot = 'rgba(74,222,128,0.04)';
    } else if (this.#activeEnv === 'mod2') {
      a = p.mod2Attack; d = p.mod2Decay; s = p.mod2Sustain; r = p.mod2Release;
      stroke = '#fb923c';
      gradTop = 'rgba(251,146,60,0.35)'; gradBot = 'rgba(251,146,60,0.04)';
    } else {
      a = p.attack; d = p.decay; s = p.sustain; r = p.release;
      stroke = '#c084fc';
      gradTop = 'rgba(192,132,252,0.35)'; gradBot = 'rgba(192,132,252,0.04)';
    }

    c.fillStyle = '#020817';
    c.fillRect(0, 0, width, height);

    const pad = { x: 8, y: 8 };
    const w = width - pad.x * 2;
    const h = height - pad.y * 2;

    const sustainHold = 0.4;
    const total = a + d + sustainHold + r;
    const x = v => pad.x + (v / total) * w;
    const y = v => pad.y + (1 - v) * h;

    const aX = x(a);
    const dX = x(a + d);
    const sX = x(a + d + sustainHold);
    const rX = x(total);

    // Filled area
    c.beginPath();
    c.moveTo(x(0), y(0));
    c.lineTo(aX, y(1));
    c.lineTo(dX, y(s));
    c.lineTo(sX, y(s));
    c.lineTo(rX, y(0));
    c.closePath();
    const grad = c.createLinearGradient(0, pad.y, 0, pad.y + h);
    grad.addColorStop(0, gradTop);
    grad.addColorStop(1, gradBot);
    c.fillStyle = grad;
    c.fill();

    // Stroke line
    c.beginPath();
    c.moveTo(x(0), y(0));
    c.lineTo(aX, y(1));
    c.lineTo(dX, y(s));
    c.lineTo(sX, y(s));
    c.lineTo(rX, y(0));
    c.strokeStyle = stroke;
    c.lineWidth = 2 * (window.devicePixelRatio || 1);
    c.stroke();

    // Labels
    c.fillStyle = stroke.replace(')', ',0.6)').replace('rgb', 'rgba');
    c.font = `${10 * (window.devicePixelRatio || 1)}px monospace`;
    const labels = [['A', x(a / 2)], ['D', x(a + d / 2)], ['S', x(a + d + sustainHold / 2)], ['R', x(a + d + sustainHold + r / 2)]];
    labels.forEach(([lbl, lx]) => c.fillText(lbl, lx - 3, height - 2));
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  #wave(type, t) {
    switch (type) {
      case 'sine':     return Math.sin(t);
      case 'triangle': return (2 / Math.PI) * Math.asin(Math.sin(t));
      case 'square':   return Math.sign(Math.sin(t)) || 0;
      case 'sawtooth': return ((t % (Math.PI * 2)) / (Math.PI * 2)) * 2 - 1;
      default:         return Math.sin(t);
    }
  }

  #drawGridLines(c, width, height) {
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, height / 2); c.lineTo(width, height / 2); c.stroke();
  }

  #clearCanvas(key) {
    const c = this.#ctxs[key];
    if (!c) return;
    c.fillStyle = '#020817';
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.fillStyle = 'rgba(100,116,139,0.4)';
    c.font = `${11 * (window.devicePixelRatio || 1)}px sans-serif`;
    c.textAlign = 'center';
    c.fillText('Mod 2 disabled', c.canvas.width / 2, c.canvas.height / 2);
    c.textAlign = 'left';
  }

  #resizeCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w > 0 && h > 0) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      // Redraw after resize so canvases aren't blank on first paint
      if (this.#params) {
        this.#drawMathPreviews();
        this.drawADSR();
      }
    }
  }
}
