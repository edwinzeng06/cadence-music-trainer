export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_TO_SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const LETTER_TO_STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

export const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

export const KEY_SIG_POSITIONS = {
  sharp: {
    treble: [38, 35, 39, 36, 33, 37, 34],
    bass: [24, 21, 25, 22, 19, 23, 20]
  },
  flat: {
    treble: [34, 37, 33, 36, 32, 35, 31],
    bass: [20, 23, 19, 22, 18, 21, 17]
  }
};

export const KEY_SIGNATURES = [
  { id: 'C', label: 'C Major', mode: 'major', tonic: 'C', tonicAcc: 0, sharps: 0, flats: 0, fifths: 0, level: 'beginner' },
  { id: 'G', label: 'G Major (1♯)', mode: 'major', tonic: 'G', tonicAcc: 0, sharps: 1, flats: 0, fifths: 1, level: 'beginner' },
  { id: 'F', label: 'F Major (1♭)', mode: 'major', tonic: 'F', tonicAcc: 0, sharps: 0, flats: 1, fifths: -1, level: 'beginner' },
  { id: 'D', label: 'D Major (2♯)', mode: 'major', tonic: 'D', tonicAcc: 0, sharps: 2, flats: 0, fifths: 2, level: 'intermediate' },
  { id: 'Bb', label: 'B♭ Major (2♭)', mode: 'major', tonic: 'B', tonicAcc: -1, sharps: 0, flats: 2, fifths: -2, level: 'intermediate' },
  { id: 'A', label: 'A Major (3♯)', mode: 'major', tonic: 'A', tonicAcc: 0, sharps: 3, flats: 0, fifths: 3, level: 'intermediate' },
  { id: 'Eb', label: 'E♭ Major (3♭)', mode: 'major', tonic: 'E', tonicAcc: -1, sharps: 0, flats: 3, fifths: -3, level: 'intermediate' },
  { id: 'E', label: 'E Major (4♯)', mode: 'major', tonic: 'E', tonicAcc: 0, sharps: 4, flats: 0, fifths: 4, level: 'advanced' },
  { id: 'Ab', label: 'A♭ Major (4♭)', mode: 'major', tonic: 'A', tonicAcc: -1, sharps: 0, flats: 4, fifths: -4, level: 'advanced' },
  { id: 'B', label: 'B Major (5♯)', mode: 'major', tonic: 'B', tonicAcc: 0, sharps: 5, flats: 0, fifths: 5, level: 'advanced' },
  { id: 'Db', label: 'D♭ Major (5♭)', mode: 'major', tonic: 'D', tonicAcc: -1, sharps: 0, flats: 5, fifths: -5, level: 'advanced' },
  { id: 'Am', label: 'A Minor', mode: 'minor', tonic: 'A', tonicAcc: 0, sharps: 0, flats: 0, fifths: 0, level: 'beginner' },
  { id: 'Em', label: 'E Minor (1♯)', mode: 'minor', tonic: 'E', tonicAcc: 0, sharps: 1, flats: 0, fifths: 1, level: 'intermediate' },
  { id: 'Dm', label: 'D Minor (1♭)', mode: 'minor', tonic: 'D', tonicAcc: 0, sharps: 0, flats: 1, fifths: -1, level: 'intermediate' },
  { id: 'Bm', label: 'B Minor (2♯)', mode: 'minor', tonic: 'B', tonicAcc: 0, sharps: 2, flats: 0, fifths: 2, level: 'intermediate' },
  { id: 'Gm', label: 'G Minor (2♭)', mode: 'minor', tonic: 'G', tonicAcc: 0, sharps: 0, flats: 2, fifths: -2, level: 'intermediate' },
  { id: 'F#m', label: 'F♯ Minor (3♯)', mode: 'minor', tonic: 'F', tonicAcc: 1, sharps: 3, flats: 0, fifths: 3, level: 'advanced' },
  { id: 'Cm', label: 'C Minor (3♭)', mode: 'minor', tonic: 'C', tonicAcc: 0, sharps: 0, flats: 3, fifths: -3, level: 'advanced' },
  { id: 'C#m', label: 'C♯ Minor (4♯)', mode: 'minor', tonic: 'C', tonicAcc: 1, sharps: 4, flats: 0, fifths: 4, level: 'advanced' },
  { id: 'Fm', label: 'F Minor (4♭)', mode: 'minor', tonic: 'F', tonicAcc: 0, sharps: 0, flats: 4, fifths: -4, level: 'advanced' }
];

export function accidentalSymbol(acc) {
  if (acc === 2) return '𝄪';
  if (acc === 1) return '♯';
  if (acc === -1) return '♭';
  if (acc === -2) return '𝄫';
  return '';
}

export function accidentalAscii(acc) {
  if (acc === 2) return '##';
  if (acc === 1) return '#';
  if (acc === -1) return 'b';
  if (acc === -2) return 'bb';
  return '';
}

export function createPitch(letter, accidental = 0, octave = 4) {
  const step = LETTER_TO_STEP[letter];
  if (step === undefined) throw new Error(`Invalid note letter: ${letter}`);
  const diatonicIndex = octave * 7 + step;
  const midi = (octave + 1) * 12 + LETTER_TO_SEMITONE[letter] + accidental;
  const name = `${letter}${accidentalAscii(accidental)}${octave}`;
  const displayName = `${letter}${accidentalSymbol(accidental)}${octave}`;
  const pcName = `${letter}${accidentalSymbol(accidental)}`;
  return { letter, accidental, octave, midi, diatonicIndex, name, displayName, pcName };
}

export function midiToPitch(midi, preferFlats = false) {
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  const sharpMap = [
    ['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0],
    ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0]
  ];
  const flatMap = [
    ['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0],
    ['G', -1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]
  ];
  const [letter, acc] = (preferFlats ? flatMap : sharpMap)[pc];
  return createPitch(letter, acc, octave);
}

export function transposeByInterval(pitch, diatonicSteps, semitones) {
  const targetDiatonic = pitch.diatonicIndex + diatonicSteps;
  const targetOctave = Math.floor(targetDiatonic / 7);
  const targetStep = ((targetDiatonic % 7) + 7) % 7;
  const targetLetter = LETTERS[targetStep];
  const naturalMidi = (targetOctave + 1) * 12 + LETTER_TO_SEMITONE[targetLetter];
  const targetMidi = pitch.midi + semitones;
  const acc = targetMidi - naturalMidi;
  if (acc < -2 || acc > 2) {
    return midiToPitch(targetMidi, semitones < 0);
  }
  return createPitch(targetLetter, acc, targetOctave);
}

export function getKeySignature(id = 'C') {
  return KEY_SIGNATURES.find((k) => k.id === id) || KEY_SIGNATURES[0];
}

export function getKeyAccidentalMap(keySig) {
  const map = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (keySig.sharps > 0) {
    for (let i = 0; i < keySig.sharps; i++) map[SHARP_ORDER[i]] = 1;
  } else if (keySig.flats > 0) {
    for (let i = 0; i < keySig.flats; i++) map[FLAT_ORDER[i]] = -1;
  }
  return map;
}

export function resolveAccidentalForKey(pitch, keySig, measureState = {}) {
  const keyMap = getKeyAccidentalMap(keySig);
  const current = Object.prototype.hasOwnProperty.call(measureState, pitch.diatonicIndex)
    ? measureState[pitch.diatonicIndex]
    : keyMap[pitch.letter];
  if (pitch.accidental === current) return null;
  measureState[pitch.diatonicIndex] = pitch.accidental;
  return pitch.accidental;
}

export function getScalePitches(keySig, octave = 4) {
  const tonicStep = LETTER_TO_STEP[keySig.tonic];
  const keyMap = getKeyAccidentalMap(keySig);
  const pitches = [];
  for (let i = 0; i < 7; i++) {
    const absStep = tonicStep + i;
    const letter = LETTERS[absStep % 7];
    const oct = octave + Math.floor(absStep / 7);
    pitches.push(createPitch(letter, keyMap[letter], oct));
  }
  return pitches;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateSightReadingQuestion({
  difficulty = 'beginner',
  clef = 'treble',
  format = 'single',
  keyId = 'auto',
  pickItem = null
} = {}) {
  const availKeys = KEY_SIGNATURES.filter((k) => {
    if (k.mode !== 'major') return false;
    if (difficulty === 'beginner') return Math.abs(k.fifths) <= 1;
    if (difficulty === 'intermediate') return Math.abs(k.fifths) <= 3;
    return Math.abs(k.fifths) <= 5;
  });
  const keySig = keyId !== 'auto' ? getKeySignature(keyId) : pickRandom(availKeys);
  const keyMap = getKeyAccidentalMap(keySig);

  let minDiatonic, maxDiatonic;
  if (clef === 'treble') {
    minDiatonic = difficulty === 'beginner' ? 30 : difficulty === 'intermediate' ? 26 : 24;
    maxDiatonic = difficulty === 'beginner' ? 38 : difficulty === 'intermediate' ? 40 : 42;
  } else if (clef === 'bass') {
    minDiatonic = difficulty === 'beginner' ? 18 : difficulty === 'intermediate' ? 16 : 14;
    maxDiatonic = difficulty === 'beginner' ? 26 : difficulty === 'intermediate' ? 28 : 30;
  } else {
    minDiatonic = difficulty === 'beginner' ? 21 : difficulty === 'intermediate' ? 17 : 14;
    maxDiatonic = difficulty === 'beginner' ? 35 : difficulty === 'intermediate' ? 39 : 42;
  }

  const candidatePitches = [];
  for (let d = minDiatonic; d <= maxDiatonic; d++) {
    const oct = Math.floor(d / 7);
    const letter = LETTERS[d % 7];
    candidatePitches.push(createPitch(letter, keyMap[letter], oct));
  }

  const count = format === 'phrase8' ? 8 : format === 'phrase4' ? 4 : 1;
  const notes = [];
  let prev = pickItem
    ? pickItem(candidatePitches, (p) => `sight:${clef}:${p.name}`)
    : pickRandom(candidatePitches);
  notes.push(prev);

  for (let i = 1; i < count; i++) {
    const maxStep = difficulty === 'beginner' ? 2 : difficulty === 'intermediate' ? 4 : 6;
    const pool = candidatePitches.filter((p) => {
      const diff = Math.abs(p.diatonicIndex - prev.diatonicIndex);
      return diff >= 1 && diff <= maxStep;
    });
    let next = pickRandom(pool.length ? pool : candidatePitches);
    if (difficulty !== 'beginner' && Math.random() < (difficulty === 'advanced' ? 0.25 : 0.12)) {
      const shift = Math.random() < 0.5 ? 1 : -1;
      const newAcc = Math.max(-1, Math.min(1, next.accidental + shift));
      if (newAcc !== next.accidental) {
        next = createPitch(next.letter, newAcc, next.octave);
      }
    }
    notes.push(next);
    prev = next;
  }

  const assignedNotes = notes.map((p) => ({
    pitch: p,
    staff: clef === 'grand' ? (p.diatonicIndex >= 28 ? 'treble' : 'bass') : clef
  }));

  return {
    id: `${keySig.id}:${clef}:${assignedNotes.map((n) => n.pitch.name).join('-')}`,
    keySig,
    clef,
    format,
    notes: assignedNotes,
    targetKey: `sight:${clef}:${assignedNotes[0].pitch.name}`
  };
}

export const INTERVALS = [
  { id: 'm2', short: 'm2', name: 'Minor 2nd', semitones: 1, diatonicStep: 1, level: 'intermediate', character: 'Tense half-step', mnemonic: 'Jaws Theme / Pink Panther' },
  { id: 'M2', short: 'M2', name: 'Major 2nd', semitones: 2, diatonicStep: 1, level: 'intermediate', character: 'Bright scale step', mnemonic: 'Happy Birthday / Frère Jacques' },
  { id: 'm3', short: 'm3', name: 'Minor 3rd', semitones: 3, diatonicStep: 2, level: 'beginner', character: 'Warm & lyrical', mnemonic: 'Greensleeves / Brahms Lullaby' },
  { id: 'M3', short: 'M3', name: 'Major 3rd', semitones: 4, diatonicStep: 2, level: 'beginner', character: 'Open & bright', mnemonic: 'Oh When the Saints / Kumbaya' },
  { id: 'P4', short: 'P4', name: 'Perfect 4th', semitones: 5, diatonicStep: 3, level: 'beginner', character: 'Fanfare lift', mnemonic: 'Here Comes the Bride / Amazing Grace' },
  { id: 'TT', short: 'TT', name: 'Tritone', semitones: 6, diatonicStep: 3, level: 'advanced', character: 'Restless & dissonant', mnemonic: 'The Simpsons / Maria (West Side Story)' },
  { id: 'P5', short: 'P5', name: 'Perfect 5th', semitones: 7, diatonicStep: 4, level: 'beginner', character: 'Grounded & heroic', mnemonic: 'Twinkle Twinkle / Star Wars' },
  { id: 'm6', short: 'm6', name: 'Minor 6th', semitones: 8, diatonicStep: 5, level: 'intermediate', character: 'Bittersweet leap', mnemonic: 'The Entertainer (pickup) / Love Story' },
  { id: 'M6', short: 'M6', name: 'Major 6th', semitones: 9, diatonicStep: 5, level: 'intermediate', character: 'Soaring & noble', mnemonic: 'My Bonnie Lies Over the Ocean / NBC' },
  { id: 'm7', short: 'm7', name: 'Minor 7th', semitones: 10, diatonicStep: 6, level: 'advanced', character: 'Bluesy & yearning', mnemonic: 'Star Trek Original Theme / Somewhere' },
  { id: 'M7', short: 'M7', name: 'Major 7th', semitones: 11, diatonicStep: 6, level: 'advanced', character: 'Luminous leading leap', mnemonic: 'Take On Me / Pure Imagination' },
  { id: 'P8', short: 'P8', name: 'Perfect Octave', semitones: 12, diatonicStep: 7, level: 'beginner', character: 'Pure unison leap', mnemonic: 'Somewhere Over the Rainbow' }
];

export function getIntervalsForDifficulty(difficulty = 'beginner') {
  if (difficulty === 'beginner') return INTERVALS.filter((i) => i.level === 'beginner');
  if (difficulty === 'intermediate') return INTERVALS.filter((i) => i.level === 'beginner' || i.level === 'intermediate');
  return INTERVALS.slice();
}

export function generateIntervalQuestion({
  difficulty = 'beginner',
  direction = 'ascending',
  pickItem = null
} = {}) {
  const pool = getIntervalsForDifficulty(difficulty);
  const interval = pickItem ? pickItem(pool, (i) => `ear:interval:${i.id}`) : pickRandom(pool);
  const actualDir = direction === 'mixed'
    ? pickRandom(['ascending', 'descending', 'harmonic'])
    : direction;

  const baseMidi = actualDir === 'descending' ? randInt(60, 74) : randInt(55, 67);
  const basePitch = midiToPitch(baseMidi, Math.random() < 0.4);
  const secondPitch = actualDir === 'descending'
    ? transposeByInterval(basePitch, -interval.diatonicStep, -interval.semitones)
    : transposeByInterval(basePitch, interval.diatonicStep, interval.semitones);

  const lowPitch = basePitch.midi <= secondPitch.midi ? basePitch : secondPitch;
  const highPitch = basePitch.midi <= secondPitch.midi ? secondPitch : basePitch;

  return {
    type: 'interval',
    interval,
    direction: actualDir,
    basePitch,
    secondPitch,
    lowPitch,
    highPitch,
    targetKey: `ear:interval:${interval.id}`
  };
}

export const SCALE_DEGREES = {
  major: [
    { id: '1', degree: '1', solfege: 'Do', semitones: 0, diatonicStep: 0, level: 'beginner', resolution: [0] },
    { id: '2', degree: '2', solfege: 'Re', semitones: 2, diatonicStep: 1, level: 'beginner', resolution: [2, 0] },
    { id: '3', degree: '3', solfege: 'Mi', semitones: 4, diatonicStep: 2, level: 'beginner', resolution: [4, 2, 0] },
    { id: '4', degree: '4', solfege: 'Fa', semitones: 5, diatonicStep: 3, level: 'beginner', resolution: [5, 4, 2, 0] },
    { id: '5', degree: '5', solfege: 'Sol', semitones: 7, diatonicStep: 4, level: 'beginner', resolution: [7, 0] },
    { id: '6', degree: '6', solfege: 'La', semitones: 9, diatonicStep: 5, level: 'intermediate', resolution: [9, 7, 0] },
    { id: '7', degree: '7', solfege: 'Ti', semitones: 11, diatonicStep: 6, level: 'intermediate', resolution: [11, 12] },
    { id: 'b3', degree: '♭3', solfege: 'Me', semitones: 3, diatonicStep: 2, level: 'advanced', resolution: [3, 2, 0] },
    { id: '#4', degree: '♯4', solfege: 'Fi', semitones: 6, diatonicStep: 3, level: 'advanced', resolution: [6, 7, 0] },
    { id: 'b6', degree: '♭6', solfege: 'Le', semitones: 8, diatonicStep: 5, level: 'advanced', resolution: [8, 7, 0] },
    { id: 'b7', degree: '♭7', solfege: 'Te', semitones: 10, diatonicStep: 6, level: 'advanced', resolution: [10, 9, 7, 0] }
  ],
  minor: [
    { id: '1', degree: '1', solfege: 'Do', semitones: 0, diatonicStep: 0, level: 'beginner', resolution: [0] },
    { id: '2', degree: '2', solfege: 'Re', semitones: 2, diatonicStep: 1, level: 'beginner', resolution: [2, 0] },
    { id: 'b3', degree: '♭3', solfege: 'Me', semitones: 3, diatonicStep: 2, level: 'beginner', resolution: [3, 2, 0] },
    { id: '4', degree: '4', solfege: 'Fa', semitones: 5, diatonicStep: 3, level: 'beginner', resolution: [5, 3, 2, 0] },
    { id: '5', degree: '5', solfege: 'Sol', semitones: 7, diatonicStep: 4, level: 'beginner', resolution: [7, 0] },
    { id: 'b6', degree: '♭6', solfege: 'Le', semitones: 8, diatonicStep: 5, level: 'intermediate', resolution: [8, 7, 0] },
    { id: 'b7', degree: '♭7', solfege: 'Te', semitones: 10, diatonicStep: 6, level: 'intermediate', resolution: [10, 12] },
    { id: '7', degree: '♮7', solfege: 'Ti', semitones: 11, diatonicStep: 6, level: 'advanced', resolution: [11, 12] },
    { id: '#4', degree: '♯4', solfege: 'Fi', semitones: 6, diatonicStep: 3, level: 'advanced', resolution: [6, 7, 0] }
  ]
};

export function getScaleDegreesForDifficulty(difficulty = 'beginner', tonality = 'major') {
  const list = SCALE_DEGREES[tonality] || SCALE_DEGREES.major;
  if (difficulty === 'beginner') return list.filter((d) => d.level === 'beginner');
  if (difficulty === 'intermediate') return list.filter((d) => d.level === 'beginner' || d.level === 'intermediate');
  return list.slice();
}

export function generateScaleDegreeQuestion({
  difficulty = 'beginner',
  tonality = 'major',
  pickItem = null
} = {}) {
  const keys = KEY_SIGNATURES.filter((k) => k.mode === tonality && Math.abs(k.fifths) <= (difficulty === 'beginner' ? 1 : 3));
  const keySig = pickRandom(keys);
  const pool = getScaleDegreesForDifficulty(difficulty, tonality);
  const degreeObj = pickItem ? pickItem(pool, (d) => `ear:degree:${tonality}:${d.id}`) : pickRandom(pool);

  const tonicOctave = ['A', 'B'].includes(keySig.tonic) ? 3 : 4;
  const tonicPitch = createPitch(keySig.tonic, keySig.tonicAcc, tonicOctave);
  const targetPitch = transposeByInterval(tonicPitch, degreeObj.diatonicStep, degreeObj.semitones);
  const resolutionPitches = degreeObj.resolution.map((st) => midiToPitch(tonicPitch.midi + st, keySig.flats > 0));

  const t = tonicPitch.midi;
  const cadenceChords = tonality === 'major'
    ? [
        [t - 12, t, t + 4, t + 7],
        [t - 7, t, t + 5, t + 9],
        [t - 5, t - 1, t + 2, t + 7],
        [t - 12, t, t + 4, t + 7]
      ]
    : [
        [t - 12, t, t + 3, t + 7],
        [t - 7, t, t + 5, t + 8],
        [t - 5, t - 1, t + 2, t + 7],
        [t - 12, t, t + 3, t + 7]
      ];

  return {
    type: 'degree',
    tonality,
    keySig,
    tonicPitch,
    degree: degreeObj,
    targetPitch,
    cadenceChords,
    resolutionPitches,
    targetKey: `ear:degree:${tonality}:${degreeObj.id}`
  };
}

export const CHORD_QUALITIES = [
  { id: 'maj', name: 'Major', symbol: '', short: 'Maj', formula: '1 – 3 – 5', level: 'beginner', recipe: [[0, 0], [2, 4], [4, 7]] },
  { id: 'min', name: 'Minor', symbol: 'm', short: 'Min', formula: '1 – ♭3 – 5', level: 'beginner', recipe: [[0, 0], [2, 3], [4, 7]] },
  { id: 'dim', name: 'Diminished', symbol: '°', short: 'Dim', formula: '1 – ♭3 – ♭5', level: 'intermediate', recipe: [[0, 0], [2, 3], [4, 6]] },
  { id: 'aug', name: 'Augmented', symbol: '+', short: 'Aug', formula: '1 – 3 – ♯5', level: 'intermediate', recipe: [[0, 0], [2, 4], [4, 8]] },
  { id: 'sus2', name: 'Suspended 2', symbol: 'sus2', short: 'Sus2', formula: '1 – 2 – 5', level: 'intermediate', recipe: [[0, 0], [1, 2], [4, 7]] },
  { id: 'sus4', name: 'Suspended 4', symbol: 'sus4', short: 'Sus4', formula: '1 – 4 – 5', level: 'intermediate', recipe: [[0, 0], [3, 5], [4, 7]] },
  { id: 'maj7', name: 'Major 7th', symbol: 'maj7', short: 'Maj7', formula: '1 – 3 – 5 – 7', level: 'advanced', recipe: [[0, 0], [2, 4], [4, 7], [6, 11]] },
  { id: 'min7', name: 'Minor 7th', symbol: 'm7', short: 'Min7', formula: '1 – ♭3 – 5 – ♭7', level: 'advanced', recipe: [[0, 0], [2, 3], [4, 7], [6, 10]] },
  { id: 'dom7', name: 'Dominant 7th', symbol: '7', short: 'Dom7', formula: '1 – 3 – 5 – ♭7', level: 'advanced', recipe: [[0, 0], [2, 4], [4, 7], [6, 10]] },
  { id: 'm7b5', name: 'Half-Dim 7th', symbol: 'ø7', short: 'm7♭5', formula: '1 – ♭3 – ♭5 – ♭7', level: 'advanced', recipe: [[0, 0], [2, 3], [4, 6], [6, 10]] },
  { id: 'dim7', name: 'Diminished 7th', symbol: '°7', short: 'Dim7', formula: '1 – ♭3 – ♭5 – 𝄫7', level: 'advanced', recipe: [[0, 0], [2, 3], [4, 6], [6, 9]] },
  { id: 'add9', name: 'Add 9', symbol: 'add9', short: 'Add9', formula: '1 – 3 – 5 – 9', level: 'advanced', recipe: [[0, 0], [2, 4], [4, 7], [8, 14]] }
];

export const INVERSION_NAMES = ['Root Position', '1st Inversion', '2nd Inversion', '3rd Inversion'];

export function getChordQualitiesForDifficulty(difficulty = 'beginner') {
  if (difficulty === 'beginner') return CHORD_QUALITIES.filter((q) => q.level === 'beginner');
  if (difficulty === 'intermediate') return CHORD_QUALITIES.filter((q) => q.level === 'beginner' || q.level === 'intermediate');
  return CHORD_QUALITIES.slice();
}

export function buildChordPitches(rootPitch, qualityId, inversion = 0) {
  const quality = CHORD_QUALITIES.find((q) => q.id === qualityId) || CHORD_QUALITIES[0];
  let pitches = quality.recipe.map(([step, st], idx) => ({
    pitch: transposeByInterval(rootPitch, step, st),
    isRoot: idx === 0
  }));

  const maxInv = Math.min(inversion, qualityId === 'add9' ? 2 : pitches.length - 1);
  for (let i = 0; i < maxInv; i++) {
    const first = pitches.shift();
    const bumped = createPitch(first.pitch.letter, first.pitch.accidental, first.pitch.octave + 1);
    pitches.push({ pitch: bumped, isRoot: first.isRoot });
  }

  pitches.sort((a, b) => a.pitch.midi - b.pitch.midi);

  while (pitches[0].pitch.midi < 48) {
    pitches = pitches.map((item) => ({
      ...item,
      pitch: createPitch(item.pitch.letter, item.pitch.accidental, item.pitch.octave + 1)
    }));
  }
  while (pitches[pitches.length - 1].pitch.midi > 81 && pitches[0].pitch.midi >= 60) {
    pitches = pitches.map((item) => ({
      ...item,
      pitch: createPitch(item.pitch.letter, item.pitch.accidental, item.pitch.octave - 1)
    }));
  }

  const rootItem = pitches.find((p) => p.isRoot);
  const bassItem = pitches[0];
  const baseSymbol = `${rootPitch.pcName}${quality.symbol}`;
  const fullSymbol = maxInv > 0 ? `${baseSymbol}/${bassItem.pitch.pcName}` : baseSymbol;

  return {
    quality,
    inversion: maxInv,
    pitches: pitches.map((p) => p.pitch),
    rootMidi: rootItem ? rootItem.pitch.midi : pitches[0].pitch.midi,
    symbol: fullSymbol,
    baseSymbol
  };
}

export function buildComparisonChord(rootPitch, guessedQualityId, inversion = 0) {
  return buildChordPitches(rootPitch, guessedQualityId, inversion);
}

export function generateChordQuestion({
  difficulty = 'beginner',
  includeInversions = false,
  pickItem = null
} = {}) {
  const pool = getChordQualitiesForDifficulty(difficulty);
  const quality = pickItem ? pickItem(pool, (q) => `chord:${q.id}`) : pickRandom(pool);

  const roots = difficulty === 'beginner'
    ? [['C', 0], ['D', 0], ['E', 0], ['F', 0], ['G', 0], ['A', 0]]
    : [['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
  const [letter, acc] = pickRandom(roots);
  const octave = ['A', 'B'].includes(letter) ? 3 : 4;
  const rootPitch = createPitch(letter, acc, octave);

  const maxInv = includeInversions ? (quality.recipe.length === 4 && quality.id !== 'add9' ? 3 : 2) : 0;
  const inversion = includeInversions ? randInt(0, maxInv) : 0;
  const built = buildChordPitches(rootPitch, quality.id, inversion);

  return {
    type: 'chord',
    rootPitch,
    quality,
    inversion,
    pitches: built.pitches,
    rootMidi: built.rootMidi,
    symbol: built.symbol,
    baseSymbol: built.baseSymbol,
    targetKey: `chord:${quality.id}`
  };
}

export const PROGRESSIONS_LIBRARY = [
  { id: 'prog_authentic', level: 'beginner', mode: 'major', tokens: ['I', 'IV', 'V', 'I'], name: 'Classic Authentic Cadence', note: 'Tonic → Subdominant → Dominant → Tonic' },
  { id: 'prog_pop', level: 'beginner', mode: 'major', tokens: ['I', 'V', 'vi', 'IV'], name: 'Four-Chord Pop Axis', note: 'Tonic → Dominant → Submediant → Subdominant' },
  { id: 'prog_50s', level: 'beginner', mode: 'major', tokens: ['I', 'vi', 'IV', 'V'], name: '50s Doo-Wop Turnaround', note: 'Smooth descending third into pre-dominant' },
  { id: 'prog_sensitive', level: 'beginner', mode: 'major', tokens: ['vi', 'IV', 'I', 'V'], name: 'Sensitive Pop Progression', note: 'Starts on relative minor vi for emotional lift' },
  { id: 'prog_plagal_dom', level: 'beginner', mode: 'major', tokens: ['I', 'IV', 'I', 'V'], name: 'Folk / Hymn Half-Cadence', note: 'Alternates plagal motion before ending on V' },
  { id: 'prog_jazz_prep', level: 'beginner', mode: 'major', tokens: ['I', 'ii', 'V', 'I'], name: 'Diatonic ii–V–I', note: 'Pre-dominant ii leads strongly to V → I' },
  { id: 'prog_minor_cadence', level: 'beginner', mode: 'minor', tokens: ['i', 'iv', 'V', 'i'], name: 'Harmonic Minor Cadence', note: 'Minor tonic/subdominant with raised-3rd Major V' },
  { id: 'prog_andalusian_light', level: 'beginner', mode: 'minor', tokens: ['i', 'VI', 'III', 'VII'], name: 'Natural Minor Epic', note: 'Circle-of-fifths minor cascade (i–VI–III–VII)' },

  { id: 'prog_jazz_turn', level: 'intermediate', mode: 'major', tokens: ['ii', 'V', 'I', 'vi'], name: 'Standard Turnaround', note: 'Classic ii–V–I resolving via vi' },
  { id: 'prog_stepwise', level: 'intermediate', mode: 'major', tokens: ['I', 'iii', 'IV', 'V'], name: 'Ascending Bass Line', note: 'Stepwise harmonic climb to the dominant' },
  { id: 'prog_royal_road', level: 'intermediate', mode: 'major', tokens: ['IV', 'V', 'iii', 'vi'], name: 'Royal Road Cadence', note: 'Beloved J-pop / anime uplifting cadence' },
  { id: 'prog_turnaround2', level: 'intermediate', mode: 'major', tokens: ['I', 'vi', 'ii', 'V'], name: 'Rhythm Changes Turnaround', note: 'Circle-of-fifths cycle driving back to I' },
  { id: 'prog_andalusian', level: 'intermediate', mode: 'minor', tokens: ['i', 'VII', 'VI', 'V'], name: 'Andalusian Cadence', note: 'Descending tetrachord bass into Major V' },
  { id: 'prog_minor_ii_V', level: 'intermediate', mode: 'minor', tokens: ['i', 'ii°', 'V', 'i'], name: 'Minor ii°–V–i', note: 'Diminished supertonic intensifies minor resolution' },
  { id: 'prog_deceptive', level: 'intermediate', mode: 'major', tokens: ['I', 'IV', 'V', 'vi'], name: 'Deceptive Cadence', note: 'V resolves unexpectedly to relative minor vi' },
  { id: 'prog_rock', level: 'intermediate', mode: 'major', tokens: ['I', 'V', 'IV', 'I'], name: 'Classic Rock Return', note: 'Retrogression V → IV creates a laid-back plagal resolve' },

  { id: 'prog_jazz7', level: 'advanced', mode: 'major', tokens: ['ii7', 'V7', 'Imaj7', 'VI7'], name: 'Jazz 7th Turnaround', note: 'Rich 7th guide tones with secondary dominant VI7' },
  { id: 'prog_sec_dom_V', level: 'advanced', mode: 'major', tokens: ['I', 'V/V', 'V', 'I'], name: 'Secondary Dominant of V', note: 'II7 (V/V) tonicizes the dominant' },
  { id: 'prog_minor_plagal', level: 'advanced', mode: 'major', tokens: ['I', 'IV', 'iv', 'I'], name: 'Major-to-Minor Plagal', note: 'Borrowed minor iv brings nostalgic chromatic pull' },
  { id: 'prog_mixolydian', level: 'advanced', mode: 'major', tokens: ['I', '♭VII', 'IV', 'I'], name: 'Mixolydian Backdoor', note: 'Borrowed ♭VII adds modal warmth before IV → I' },
  { id: 'prog_creep', level: 'advanced', mode: 'major', tokens: ['I', 'III7', 'vi', 'IV'], name: 'Chromatic Mediant (V/vi)', note: 'Major III7 pulls smoothly toward vi' },
  { id: 'prog_neosoul', level: 'advanced', mode: 'major', tokens: ['Imaj7', 'iii7', 'vi7', 'ii7'], name: 'Neo-Soul 7th Drift', note: 'Smooth seventh-chord voice leading down fifths' },
  { id: 'prog_minor7_epic', level: 'advanced', mode: 'minor', tokens: ['i', 'iv7', '♭VII7', 'IIImaj7'], name: 'Minor Jazz Cadence', note: 'ii–V–I in the relative major key' },
  { id: 'prog_sec_vi', level: 'advanced', mode: 'major', tokens: ['I', 'V/vi', 'vi', 'IV'], name: 'Secondary Dominant to vi', note: 'V/vi creates a chromatic passing line (5–♯5–6)' }
];

const ROMAN_SPECS = {
  'I':      { step: 0, semi: 0,  quality: 'maj' },
  'Imaj7':  { step: 0, semi: 0,  quality: 'maj7' },
  'i':      { step: 0, semi: 0,  quality: 'min' },
  'ii':     { step: 1, semi: 2,  quality: 'min' },
  'ii7':    { step: 1, semi: 2,  quality: 'min7' },
  'ii°':    { step: 1, semi: 2,  quality: 'dim' },
  'V/V':    { step: 1, semi: 2,  quality: 'dom7' },
  'iii':    { step: 2, semi: 4,  quality: 'min' },
  'iii7':   { step: 2, semi: 4,  quality: 'min7' },
  'III':    { step: 2, semi: 3,  quality: 'maj' },
  'IIImaj7':{ step: 2, semi: 3,  quality: 'maj7' },
  'III7':   { step: 2, semi: 4,  quality: 'dom7' },
  'V/vi':   { step: 2, semi: 4,  quality: 'dom7' },
  'IV':     { step: 3, semi: 5,  quality: 'maj' },
  'iv':     { step: 3, semi: 5,  quality: 'min' },
  'iv7':    { step: 3, semi: 5,  quality: 'min7' },
  'V':      { step: 4, semi: 7,  quality: 'maj' },
  'V7':     { step: 4, semi: 7,  quality: 'dom7' },
  'vi':     { step: 5, semi: 9,  quality: 'min' },
  'vi7':    { step: 5, semi: 9,  quality: 'min7' },
  'VI':     { step: 5, semi: 8,  quality: 'maj' },
  'VI7':    { step: 5, semi: 9,  quality: 'dom7' },
  'vii°':   { step: 6, semi: 11, quality: 'dim' },
  'VII':    { step: 6, semi: 10, quality: 'maj' },
  '♭VII':   { step: 6, semi: 10, quality: 'maj' },
  '♭VII7':  { step: 6, semi: 10, quality: 'dom7' }
};

export function resolveRomanChord(token, keySig) {
  const spec = ROMAN_SPECS[token];
  if (!spec) throw new Error(`Unknown Roman numeral token: ${token}`);
  const tonicPitch = createPitch(keySig.tonic, keySig.tonicAcc, 4);
  const rootPitch = transposeByInterval(tonicPitch, spec.step, spec.semi);
  const quality = CHORD_QUALITIES.find((q) => q.id === spec.quality);
  const chordTones = quality.recipe.map(([st, semi]) => transposeByInterval(rootPitch, st, semi));

  let bassOct = 2;
  let bassPitch = createPitch(rootPitch.letter, rootPitch.accidental, bassOct);
  while (bassPitch.midi < 41) {
    bassOct++;
    bassPitch = createPitch(rootPitch.letter, rootPitch.accidental, bassOct);
  }
  while (bassPitch.midi > 53) {
    bassOct--;
    bassPitch = createPitch(rootPitch.letter, rootPitch.accidental, bassOct);
  }

  return {
    token,
    rootPitch,
    bassPitch,
    quality,
    chordTones,
    symbol: `${rootPitch.pcName}${quality.symbol}`
  };
}

function generateCandidateUpperVoicings(spec) {
  const tones = spec.chordTones;
  let requiredPcs;
  if (tones.length === 4) {
    // Essential 3rd + 7th + 5th (root is grounded in the bass) or 3rd + 7th + root
    requiredPcs = [tones[1], tones[3], tones[2]];
  } else {
    requiredPcs = tones;
  }

  const perVoiceCandidates = requiredPcs.map((tone) => {
    const opts = [];
    for (let oct = 3; oct <= 5; oct++) {
      const p = createPitch(tone.letter, tone.accidental, oct);
      if (p.midi >= 55 && p.midi <= 77) opts.push(p);
    }
    return opts;
  });

  const voicings = [];
  const [c0, c1, c2] = perVoiceCandidates;
  for (const p0 of c0) {
    for (const p1 of c1) {
      for (const p2 of c2) {
        const sorted = [p0, p1, p2].sort((a, b) => a.midi - b.midi);
        const span = sorted[2].midi - sorted[0].midi;
        if (span >= 5 && span <= 15 && sorted[1].midi > sorted[0].midi && sorted[2].midi > sorted[1].midi) {
          voicings.push(sorted);
        }
      }
    }
  }
  return voicings;
}

export function voiceLeadProgression(chordSpecs) {
  const result = [];
  let prevVoices = null;

  for (const spec of chordSpecs) {
    const candidates = generateCandidateUpperVoicings(spec);
    let best = candidates[0] || spec.chordTones.slice(0, 3);

    if (!prevVoices) {
      let bestScore = Infinity;
      for (const cand of candidates) {
        const center = (cand[0].midi + cand[1].midi + cand[2].midi) / 3;
        const spread = cand[2].midi - cand[0].midi;
        const score = Math.abs(center - 65) + Math.abs(spread - 9) * 0.4;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      }
    } else {
      let bestDist = Infinity;
      for (const cand of candidates) {
        const dist =
          Math.abs(cand[0].midi - prevVoices[0].midi) +
          Math.abs(cand[1].midi - prevVoices[1].midi) +
          Math.abs(cand[2].midi - prevVoices[2].midi);
        const centerBias = Math.abs((cand[0].midi + cand[2].midi) / 2 - 66) * 0.15;
        if (dist + centerBias < bestDist) {
          bestDist = dist + centerBias;
          best = cand;
        }
      }
    }

    prevVoices = best;
    result.push({
      ...spec,
      upperPitches: best,
      allPitches: [spec.bassPitch, ...best],
      midis: [spec.bassPitch.midi, ...best.map((p) => p.midi)]
    });
  }
  return result;
}

export function getProgressionPalette(difficulty = 'beginner', mode = 'major') {
  if (mode === 'minor') {
    if (difficulty === 'beginner') return ['i', 'iv', 'V', 'VI', 'III', 'VII'];
    if (difficulty === 'intermediate') return ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'VII'];
    return ['i', 'ii°', 'III', 'IIImaj7', 'iv', 'iv7', 'V', 'VI', 'VII', '♭VII7'];
  }
  if (difficulty === 'beginner') return ['I', 'ii', 'IV', 'V', 'vi'];
  if (difficulty === 'intermediate') return ['I', 'ii', 'iii', 'IV', 'V', 'vi'];
  return ['I', 'Imaj7', 'ii', 'ii7', 'iii7', 'IV', 'iv', 'V', 'V7', 'vi', 'vi7', '♭VII', 'III7', 'VI7', 'V/V', 'V/vi'];
}

export function generateProgressionQuestion({
  difficulty = 'beginner',
  keyMode = 'fixed',
  pickItem = null
} = {}) {
  const pool = PROGRESSIONS_LIBRARY.filter((p) => {
    if (difficulty === 'beginner') return p.level === 'beginner';
    if (difficulty === 'intermediate') return p.level === 'beginner' || p.level === 'intermediate';
    return true;
  });
  const prog = pickItem ? pickItem(pool, (p) => `prog:${p.id}`) : pickRandom(pool);

  let keySig;
  if (keyMode === 'fixed') {
    keySig = getKeySignature(prog.mode === 'minor' ? 'Am' : 'C');
  } else {
    const keys = KEY_SIGNATURES.filter((k) => k.mode === prog.mode && Math.abs(k.fifths) <= (difficulty === 'beginner' ? 1 : 3));
    keySig = pickRandom(keys);
  }

  const specs = prog.tokens.map((tok) => resolveRomanChord(tok, keySig));
  const voiced = voiceLeadProgression(specs);
  const tonicSpec = resolveRomanChord(prog.mode === 'minor' ? 'i' : 'I', keySig);
  const tonicChord = voiceLeadProgression([tonicSpec])[0];

  const distractors = pool
    .filter((p) => p.id !== prog.id && p.mode === prog.mode)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  while (distractors.length < 3) {
    const extra = pickRandom(pool.filter((p) => p.id !== prog.id && !distractors.includes(p)));
    if (!extra) break;
    distractors.push(extra);
  }

  const choices = [prog, ...distractors]
    .sort(() => Math.random() - 0.5)
    .map((p) => ({
      id: p.id,
      tokens: p.tokens,
      label: p.tokens.join(' – ')
    }));

  return {
    type: 'progression',
    progression: prog,
    keySig,
    tonicChord,
    voicedChords: voiced,
    choices,
    targetKey: `prog:${prog.id}`
  };
}
