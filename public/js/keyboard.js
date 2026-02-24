// Dynamically builds a 2-octave piano keyboard and handles mouse, touch, and QWERTY input

const CHROMATIC = [
  { note: 'C',  type: 'white', whiteIdx: 0 },
  { note: 'C#', type: 'black', after: 0 },
  { note: 'D',  type: 'white', whiteIdx: 1 },
  { note: 'D#', type: 'black', after: 1 },
  { note: 'E',  type: 'white', whiteIdx: 2 },
  { note: 'F',  type: 'white', whiteIdx: 3 },
  { note: 'F#', type: 'black', after: 3 },
  { note: 'G',  type: 'white', whiteIdx: 4 },
  { note: 'G#', type: 'black', after: 4 },
  { note: 'A',  type: 'white', whiteIdx: 5 },
  { note: 'A#', type: 'black', after: 5 },
  { note: 'B',  type: 'white', whiteIdx: 6 },
];

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// QWERTY key → [noteBase, octaveOffset]
// Lower octave keys (base octave)
const KEY_MAP_LOW = { a:'C', w:'C#', s:'D', e:'D#', d:'E', f:'F', t:'F#', g:'G', y:'G#', h:'A', u:'A#', j:'B' };
// Upper octave keys (base+1)
const KEY_MAP_HIGH = { k:'C', o:'C#', l:'D', p:'D#', ';':'E' };

function noteToFreq(noteName, octave) {
  const idx = NOTES.indexOf(noteName);
  if (idx === -1) return null;
  const midi = idx + (octave + 1) * 12; // C4 = MIDI 60 (C5 in this formula: MIDI = semitone + (octave+1)*12)
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class Keyboard {
  #container;
  #onNoteOn;
  #onNoteOff;
  #octave = 4;
  #heldKeys = new Set();  // currently held QWERTY keys (for repeat prevention)

  constructor(containerId, onNoteOn, onNoteOff) {
    this.#container = document.getElementById(containerId);
    this.#onNoteOn = onNoteOn;
    this.#onNoteOff = onNoteOff;
    this.#build();
    this.#bindKeyboard();
    this.#updateOctaveDisplay();
  }

  setOctave(oct) {
    this.#octave = Math.max(1, Math.min(7, oct));
    this.#build();
    this.#updateOctaveDisplay();
  }

  getOctave() { return this.#octave; }

  #build() {
    if (!this.#container) return;
    this.#container.innerHTML = '';

    const numOctaves = 2;
    const whitePerOctave = 7;
    const totalWhite = numOctaves * whitePerOctave;
    const whiteWidthPct = 100 / totalWhite;
    const blackWidthPct = whiteWidthPct * 0.62;

    for (let oct = 0; oct < numOctaves; oct++) {
      const octaveNum = this.#octave + oct;

      CHROMATIC.forEach(info => {
        const noteId = `${info.note}${octaveNum}`;
        const freq = noteToFreq(info.note, octaveNum);

        const key = document.createElement('div');
        key.dataset.noteId = noteId;
        key.dataset.freq = freq;

        if (info.type === 'white') {
          const whitePos = oct * whitePerOctave + info.whiteIdx;
          key.className = 'key white-key';
          key.style.cssText = `position:absolute; left:${whitePos * whiteWidthPct}%; width:${whiteWidthPct}%; height:100%; box-sizing:border-box;`;

          // QWERTY hint
          const hint = this.#qwertyHintForNote(info.note, oct);
          if (hint) {
            const span = document.createElement('span');
            span.className = 'key-hint';
            span.textContent = hint.toUpperCase();
            key.appendChild(span);
          }
          // Note label
          const label = document.createElement('span');
          label.className = 'key-label';
          label.textContent = `${info.note}${octaveNum}`;
          key.appendChild(label);
        } else {
          // Black key: position after whiteIdx
          const whitePos = oct * whitePerOctave + info.after;
          const leftPct = (whitePos + 1) * whiteWidthPct - blackWidthPct / 2;
          key.className = 'key black-key';
          key.style.cssText = `position:absolute; left:${leftPct}%; width:${blackWidthPct}%; height:65%; z-index:2; box-sizing:border-box;`;
        }

        this.#bindMouseTouch(key, noteId, freq);
        this.#container.appendChild(key);
      });
    }
  }

  #bindMouseTouch(key, noteId, freq) {
    key.addEventListener('mousedown', e => {
      e.preventDefault();
      this.#onNoteOn(noteId, freq);
      key.classList.add('active');
    });
    key.addEventListener('mouseup', () => {
      this.#onNoteOff(noteId);
      key.classList.remove('active');
    });
    key.addEventListener('mouseleave', () => {
      if (key.classList.contains('active')) {
        this.#onNoteOff(noteId);
        key.classList.remove('active');
      }
    });
    key.addEventListener('touchstart', e => {
      e.preventDefault();
      this.#onNoteOn(noteId, freq);
      key.classList.add('active');
    }, { passive: false });
    key.addEventListener('touchend', e => {
      e.preventDefault();
      this.#onNoteOff(noteId);
      key.classList.remove('active');
    }, { passive: false });
  }

  #bindKeyboard() {
    window.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Block only text-entry elements, not range sliders
      const el = document.activeElement;
      if (el.tagName === 'TEXTAREA') return;
      if (el.tagName === 'INPUT' && el.type !== 'range') return;

      const k = e.key.toLowerCase();
      if (this.#heldKeys.has(k)) return;
      this.#heldKeys.add(k);

      if (k === 'z') { e.preventDefault(); this.setOctave(this.#octave - 1); return; }
      if (k === 'x') { e.preventDefault(); this.setOctave(this.#octave + 1); return; }

      let noteName = KEY_MAP_LOW[k];
      let octave = this.#octave;
      if (!noteName) { noteName = KEY_MAP_HIGH[k]; octave = this.#octave + 1; }
      if (!noteName) return;

      e.preventDefault();
      const noteId = `${noteName}${octave}`;
      const freq = noteToFreq(noteName, octave);
      this.#onNoteOn(noteId, freq);
      this.#activateKeyEl(noteId);
    });

    window.addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      this.#heldKeys.delete(k);

      let noteName = KEY_MAP_LOW[k];
      let octave = this.#octave;
      if (!noteName) { noteName = KEY_MAP_HIGH[k]; octave = this.#octave + 1; }
      if (!noteName) return;

      const noteId = `${noteName}${octave}`;
      this.#onNoteOff(noteId);
      this.#deactivateKeyEl(noteId);
    });
  }

  #activateKeyEl(noteId) {
    const el = this.#container?.querySelector(`[data-note-id="${noteId}"]`);
    if (el) el.classList.add('active');
  }

  #deactivateKeyEl(noteId) {
    const el = this.#container?.querySelector(`[data-note-id="${noteId}"]`);
    if (el) el.classList.remove('active');
  }

  #qwertyHintForNote(note, octIdx) {
    const lowMap = { C:'A', 'C#':'W', D:'S', 'D#':'E', E:'D', F:'F', 'F#':'T', G:'G', 'G#':'Y', A:'H', 'A#':'U', B:'J' };
    const highMap = { C:'K', 'C#':'O', D:'L', 'D#':'P', E:';' };
    return octIdx === 0 ? lowMap[note] : (highMap[note] ?? null);
  }

  #updateOctaveDisplay() {
    const el = document.getElementById('octave-display');
    if (el) el.textContent = this.#octave;
  }
}
