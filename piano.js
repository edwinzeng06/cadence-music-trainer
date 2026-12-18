const KEYBOARD_MAP = [
  ['KeyA', 0], ['KeyW', 1], ['KeyS', 2], ['KeyE', 3], ['KeyD', 4],
  ['KeyF', 5], ['KeyT', 6], ['KeyG', 7], ['KeyY', 8], ['KeyH', 9],
  ['KeyU', 10], ['KeyJ', 11], ['KeyK', 12], ['KeyO', 13], ['KeyL', 14],
  ['KeyP', 15], ['Semicolon', 16]
];

const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
const PC_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const BLACK_OFFSET_BIAS = { 1: -0.04, 3: 0.04, 6: -0.05, 8: 0, 10: 0.05 };

export class PianoKeyboard {
  constructor(container, opts = {}) {
    this.container = container;
    this.baseOctave = opts.baseOctave ?? 3;
    this.showLabels = opts.showLabels ?? true;
    this.onNotePlay = opts.onNotePlay || (() => {});
    this.onOctaveChange = opts.onOctaveChange || (() => {});
    this.onMidiStatus = opts.onMidiStatus || (() => {});

    this.highlights = { target: [], active: [], correct: [], wrong: [], root: null };
    this.pressedMidis = new Set();
    this.isPointerDown = false;
    this.activeDragMidi = null;
    this._lastPointerDownAt = 0;
    this.keyEls = new Map();
    this.midiAccess = null;

    this._render();
    this._bindGlobalInput();
    this._initWebMidi();
  }

  setBaseOctave(oct) {
    const clamped = Math.max(1, Math.min(5, oct));
    if (clamped !== this.baseOctave) {
      this.baseOctave = clamped;
      this._render();
      this.onOctaveChange(this.baseOctave);
    }
  }

  setShowLabels(show) {
    this.showLabels = Boolean(show);
    this._render();
  }

  setHighlights(highlights = {}) {
    this.highlights = {
      target: highlights.target || [],
      active: highlights.active || [],
      correct: highlights.correct || [],
      wrong: highlights.wrong || [],
      root: highlights.root ?? null
    };
    this._applyStates();
  }

  flashNote(midi, kind = 'active', durationMs = 280) {
    this.pressedMidis.add(midi);
    this._applyStates();
    setTimeout(() => {
      this.pressedMidis.delete(midi);
      this._applyStates();
    }, durationMs);
  }

  getRangeLabel() {
    return `C${this.baseOctave} – C${this.baseOctave + 2}`;
  }

  _getKeyboardBaseMidi() {
    const kbOct = this.baseOctave <= 2 ? this.baseOctave + 1 : this.baseOctave;
    return (kbOct + 1) * 12;
  }

  _render() {
    const startMidi = (this.baseOctave + 1) * 12;
    const endMidi = startMidi + 24;
    const keys = [];
    let whiteCount = 0;

    for (let m = startMidi; m <= endMidi; m++) {
      const pc = m % 12;
      const oct = Math.floor(m / 12) - 1;
      const isWhite = WHITE_PCS.has(pc);
      keys.push({
        midi: m,
        pc,
        oct,
        isWhite,
        whiteIdx: isWhite ? whiteCount++ : whiteCount - 1,
        label: pc === 0 ? `C${oct}` : PC_NAMES[pc]
      });
    }

    const whiteW = 100 / whiteCount;
    const blackW = whiteW * 0.62;

    const whiteHtml = keys
      .filter((k) => k.isWhite)
      .map((k) => {
        const isMiddleC = k.midi === 60;
        return `<button type="button" class="piano-key piano-white" data-midi="${k.midi}" aria-label="${PC_NAMES[k.pc]}${k.oct}">
          ${isMiddleC ? '<span class="piano-mc-dot" title="Middle C (C4)"></span>' : ''}
          ${this.showLabels ? `<span class="piano-key-label">${k.label}</span>` : ''}
        </button>`;
      })
      .join('');

    const blackHtml = keys
      .filter((k) => !k.isWhite)
      .map((k) => {
        const bias = BLACK_OFFSET_BIAS[k.pc] || 0;
        const leftPct = (k.whiteIdx + 1) * whiteW - blackW / 2 + bias * whiteW;
        return `<button type="button" class="piano-key piano-black" data-midi="${k.midi}" style="left:${leftPct.toFixed(3)}%;width:${blackW.toFixed(3)}%" aria-label="${PC_NAMES[k.pc]}${k.oct}"></button>`;
      })
      .join('');

    this.container.innerHTML = `
      <div class="piano-shell">
        <div class="piano-toolbar">
          <div class="c-row">
            <button type="button" class="piano-oct-btn" data-oct="-1" aria-label="Octave down" ${this.baseOctave <= 1 ? 'disabled' : ''}>◀ Oct</button>
            <span class="text-xs font-mono font-medium c-muted tabular-nums" id="pianoRangeLabel">${this.getRangeLabel()}</span>
            <button type="button" class="piano-oct-btn" data-oct="1" aria-label="Octave up" ${this.baseOctave >= 5 ? 'disabled' : ''}>Oct ▶</button>
          </div>
          <div class="c-hide-mobile items-center gap-2 text-xs c-muted">
            <span>Keys: <kbd class="cadence-kbd">A</kbd>–<kbd class="cadence-kbd">;</kbd></span>
          </div>
        </div>
        <div class="piano-bed" role="group" aria-label="Interactive two-octave piano keyboard">
          <div class="piano-whites">${whiteHtml}</div>
          <div class="piano-blacks">${blackHtml}</div>
        </div>
      </div>
    `;

    this.keyEls.clear();
    this.container.querySelectorAll('.piano-key').forEach((el) => {
      this.keyEls.set(Number(el.dataset.midi), el);
    });

    this.container.querySelectorAll('.piano-oct-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setBaseOctave(this.baseOctave + Number(btn.dataset.oct));
      });
    });

    const bed = this.container.querySelector('.piano-bed');
    if (bed) {
      bed.addEventListener('pointerdown', (e) => {
        const key = e.target && e.target.closest ? e.target.closest('.piano-key') : null;
        if (!key) return;
        e.preventDefault();
        this._lastPointerDownAt = Date.now();
        this.isPointerDown = true;
        const midi = Number(key.dataset.midi);
        this.activeDragMidi = midi;
        this._triggerKey(midi, 'pointer');
      });

      bed.addEventListener('pointermove', (e) => {
        if (!this.isPointerDown) return;
        try {
          const el = document.elementFromPoint(e.clientX, e.clientY);
          const key = el && el.closest ? el.closest('.piano-key') : null;
          if (!key) return;
          const midi = Number(key.dataset.midi);
          if (midi !== this.activeDragMidi) {
            this.activeDragMidi = midi;
            this._triggerKey(midi, 'pointer');
          }
        } catch (_) {}
      });

      bed.addEventListener('click', (e) => {
        if (Date.now() - this._lastPointerDownAt <= 350) return;
        const key = e.target && e.target.closest ? e.target.closest('.piano-key') : null;
        if (!key) return;
        this._triggerKey(Number(key.dataset.midi), 'click');
      });
    }

    this._applyStates();
  }

  _triggerKey(midi, source) {
    this.flashNote(midi, 'active', 240);
    try {
      this.onNotePlay(midi, source);
    } catch (_) {}
  }

  _applyStates() {
    const targetSet = new Set(this.highlights.target);
    const activeSet = new Set(this.highlights.active);
    const correctSet = new Set(this.highlights.correct);
    const wrongSet = new Set(this.highlights.wrong);
    const rootMidi = this.highlights.root;

    for (const [midi, el] of this.keyEls.entries()) {
      el.classList.toggle('is-pressed', this.pressedMidis.has(midi));
      el.classList.toggle('is-target', targetSet.has(midi));
      el.classList.toggle('is-active', activeSet.has(midi));
      el.classList.toggle('is-correct', correctSet.has(midi));
      el.classList.toggle('is-wrong', wrongSet.has(midi));
      el.classList.toggle('is-root', rootMidi === midi);
    }
  }

  _bindGlobalInput() {
    if (typeof window === 'undefined') return;
    const stopDrag = () => {
      this.isPointerDown = false;
      this.activeDragMidi = null;
    };
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);

    const codeMap = new Map(KEYBOARD_MAP);
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (!codeMap.has(e.code)) return;
      e.preventDefault();
      const midi = this._getKeyboardBaseMidi() + codeMap.get(e.code);
      this._triggerKey(midi, 'keyboard');
    });
  }

  _initWebMidi() {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') return;
      navigator.requestMIDIAccess().then((access) => {
        this.midiAccess = access;
        const bindInputs = () => {
          try {
            const inputs = Array.from(access.inputs.values());
            this.onMidiStatus(inputs.length > 0, inputs[0]?.name || '');
            for (const input of inputs) {
              input.onmidimessage = (msg) => {
                const [status, note, vel] = msg.data || [];
                if ((status & 0xf0) === 0x90 && vel > 0) {
                  this._triggerKey(note, 'midi');
                }
              };
            }
          } catch (_) {}
        };
        bindInputs();
        access.onstatechange = bindInputs;
      }).catch(() => {});
    } catch (_) {}
  }
}
