export class ChatUI {
  #getParams;
  #messages = [];
  #isLoading = false;
  #isMinimized = false;

  #els = {};

  constructor(elementIds, getParamsFn) {
    this.#getParams = getParamsFn;
    Object.keys(elementIds).forEach(k => {
      this.#els[k] = document.getElementById(elementIds[k]);
    });
    this.#bind();
    this.#addMessage('assistant', 'Hi! I\'m your FM synthesis guide. Ask me anything about the parameters, sound design, or theory. Try the suggested prompts below!');
  }

  #bind() {
    this.#els.send?.addEventListener('click', () => this.#send());
    this.#els.input?.addEventListener('keypress', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.#send(); }
    });
    this.#els.toggle?.addEventListener('click', () => this.#toggle());

    document.querySelectorAll('.suggested-prompt').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.#els.input) this.#els.input.value = btn.dataset.prompt;
        this.#send();
      });
    });
  }

  async #send() {
    const text = this.#els.input?.value.trim();
    if (!text || this.#isLoading) return;

    this.#els.input.value = '';
    this.#addMessage('user', text);
    this.#messages.push({ role: 'user', content: text });

    this.#isLoading = true;
    this.#setInputEnabled(false);
    const thinkingEl = this.#addMessage('assistant', '…thinking…', true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: this.#messages,
          systemPrompt: this.#buildSystemPrompt(),
        }),
      });

      const data = await res.json();
      thinkingEl.remove();

      if (!res.ok) throw new Error(data.error || 'Server error');

      const reply = data.reply;
      this.#addMessage('assistant', reply);
      this.#messages.push({ role: 'assistant', content: reply });
    } catch (err) {
      thinkingEl.remove();
      this.#addMessage('assistant', `Sorry, couldn't reach the AI: ${err.message}. Make sure the server is running with a valid ANTHROPIC_API_KEY.`);
    } finally {
      this.#isLoading = false;
      this.#setInputEnabled(true);
      this.#els.input?.focus();
    }
  }

  #buildSystemPrompt() {
    const p = this.#getParams();
    const mod2desc = p.mod2Enabled
      ? `Mod 2: ${p.mod2Waveform}, ${p.mod2Mode === 'ratio' ? `ratio 1:${p.mod2Ratio}` : `fixed ${p.mod2FixedFreq}Hz`}, index ${p.mod2Index}`
      : 'Mod 2: disabled';

    return `You are an expert FM synthesis teacher embedded in an interactive FM Synthesis Trainer app. \
Help users understand FM synthesis concepts and how to shape sounds with the available controls.

Current synth settings:
- Carrier: ${p.carrierWaveform} waveform, volume ${p.carrierVolume.toFixed(2)}
- Mod 1: ${p.mod1Waveform}, ${p.mod1Mode === 'ratio' ? `ratio 1:${p.mod1Ratio}` : `fixed ${p.mod1FixedFreq}Hz`}, index ${p.mod1Index}
- ${mod2desc}
- Routing: ${p.routing} (${p.routing === 'series' ? 'Mod2 → Mod1 → Carrier' : 'Mod1 + Mod2 → Carrier'})
- ADSR: A=${p.attack.toFixed(2)}s D=${p.decay.toFixed(2)}s S=${p.sustain.toFixed(2)} R=${p.release.toFixed(2)}s

Keep answers concise (2-4 sentences max). Reference the current settings when relevant. \
Plain text only — no markdown. Be encouraging and educational.`;
  }

  #addMessage(role, text, isTemp = false) {
    const el = document.createElement('div');
    el.className = `chat-msg chat-msg--${role}`;
    el.textContent = text;
    if (isTemp) el.classList.add('chat-msg--thinking');
    this.#els.messages?.appendChild(el);
    this.#els.messages?.scrollTo({ top: this.#els.messages.scrollHeight, behavior: 'smooth' });
    return el;
  }

  #setInputEnabled(enabled) {
    if (this.#els.input) this.#els.input.disabled = !enabled;
    if (this.#els.send) this.#els.send.disabled = !enabled;
  }

  #toggle() {
    this.#isMinimized = !this.#isMinimized;
    const win = document.getElementById('chat-window');
    const icon = this.#els.toggle?.querySelector('i');
    if (win) win.classList.toggle('is-minimized', this.#isMinimized);
    if (icon) {
      icon.className = this.#isMinimized ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
    }
  }
}
