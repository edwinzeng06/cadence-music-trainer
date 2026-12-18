import {
  KEY_SIGNATURES, CHORD_QUALITIES, INVERSION_NAMES,
  createPitch, transposeByInterval,
  getIntervalsForDifficulty, getScaleDegreesForDifficulty,
  getChordQualitiesForDifficulty, getProgressionPalette,
  buildComparisonChord, generateSightReadingQuestion,
  generateIntervalQuestion, generateScaleDegreeQuestion,
  generateChordQuestion, generateProgressionQuestion
} from './theory.js';
import { AudioEngine } from './audio.js';
import { renderMelodyStaff, renderChordStaff, renderProgressionStaff } from './notation.js';
import { PianoKeyboard } from './piano.js';
import {
  loadProgress, saveProgress, resetAllProgress, recordResult,
  pickWeighted, getOverallSummary, getWeakSpots, getTopConfusions
} from './storage.js';

const audio = new AudioEngine();
let appState = loadProgress();
let activeTab = 'sight';
let piano = null;
let pianoExpandedOnOtherTabs = false;
let resetConfirmArmed = false;
let appInitialized = false;

const sightState = {
  difficulty: 'beginner', clef: 'treble', format: 'single', mode: 'practice',
  keyId: 'auto', inputMode: 'piano', showNoteNames: false, optionsOpen: false,
  btnAcc: 0, question: null, cursorIndex: 0, noteStates: [], missedCurrentNote: false,
  feedback: null, rushActive: false, rushRemaining: 60, rushScore: 0,
  rushAttempts: 0, rushTimerId: null, rushFinished: false
};

const earState = {
  subMode: 'intervals', difficulty: 'beginner', direction: 'ascending',
  tonality: 'major', optionsOpen: false, question: null, answered: false,
  correct: false, guessedId: null
};

const chordState = {
  difficulty: 'beginner', promptMode: 'ear', inversions: false, voicing: 'block',
  optionsOpen: false, question: null, selectedQuality: null, selectedInversion: 0,
  answered: false, correct: false, guessedQualityId: null, guessedInversion: 0
};

const progState = {
  difficulty: 'beginner', format: 'builder', keyMode: 'fixed', bpm: 88, loop: false,
  optionsOpen: false, question: null, slots: [null, null, null, null], activeSlot: 0,
  playingBar: -2, answered: false, correct: false, guessedChoiceId: null
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function updateHeaderStats() {
  const s = getOverallSummary(appState);
  if ($('headerStreak')) $('headerStreak').textContent = `${s.activeStreak} streak`;
  if ($('headerAccuracy')) $('headerAccuracy').textContent = s.totalAttempts > 0 ? `${s.accuracy}% acc` : 'Ready';
}

function syncAudioAndPianoPrefs() {
  audio.setTimbre(appState.prefs.timbre);
  audio.setVolume(appState.prefs.volume);
  audio.setSoundCues(appState.prefs.soundCues);
  if (piano) piano.setShowLabels(appState.prefs.showPianoLabels);
  if ($('timbreSelect')) $('timbreSelect').value = appState.prefs.timbre;
  if ($('volumeSlider')) $('volumeSlider').value = Math.round(appState.prefs.volume * 100);
  if ($('volumeReadout')) $('volumeReadout').textContent = `${Math.round(appState.prefs.volume * 100)}%`;
  if ($('prefAutoAdvance')) $('prefAutoAdvance').checked = appState.prefs.autoAdvance;
  if ($('prefSoundCues')) $('prefSoundCues').checked = appState.prefs.soundCues;
  if ($('prefPianoLabels')) $('prefPianoLabels').checked = appState.prefs.showPianoLabels;
  if ($('prefFocusWeak')) $('prefFocusWeak').checked = appState.prefs.focusWeak;
}

function updatePianoDockVisibility() {
  const dock = $('pianoDock'), toggleBtn = $('togglePianoDockBtn'), container = $('pianoContainer'), hint = $('pianoDockHint');
  if (!dock || !container) return;
  if (activeTab === 'progress') {
    dock.classList.add('hidden');
    return;
  }
  dock.classList.remove('hidden');
  if (activeTab === 'sight') {
    toggleBtn?.classList.add('hidden');
    container.classList.remove('hidden');
    if (hint) hint.textContent = 'Click keys, type A–; or use MIDI to play the notated pitch';
  } else {
    toggleBtn?.classList.remove('hidden');
    if (toggleBtn) toggleBtn.textContent = pianoExpandedOnOtherTabs ? 'Hide Piano' : 'Show Reference Piano';
    container.classList.toggle('hidden', !pianoExpandedOnOtherTabs);
    if (hint) hint.textContent = pianoExpandedOnOtherTabs ? 'Highlighted notes visualize the current answer' : 'Expand to visualize notes or free-play';
  }
}

function alignPianoToClef(clef) {
  if (!piano) return;
  piano.setBaseOctave(clef === 'treble' ? 4 : clef === 'bass' ? 2 : 3);
}

function switchTab(tab) {
  audio.stopAll();
  if (tab !== 'sight') stopRushTimer();
  activeTab = tab;
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
  ['sight', 'ear', 'chords', 'progressions', 'progress'].forEach((id) => $(`view-${id}`)?.classList.toggle('hidden', id !== tab));
  if (piano) piano.setHighlights({});
  updatePianoDockVisibility();
  if (tab === 'sight') {
    alignPianoToClef(sightState.clef);
    sightState.question ? renderSightView() : nextSightQuestion();
  } else if (tab === 'ear') {
    piano?.setBaseOctave(3);
    earState.question ? renderEarView() : nextEarQuestion(false);
  } else if (tab === 'chords') {
    piano?.setBaseOctave(3);
    chordState.question ? renderChordView() : nextChordQuestion(false);
  } else if (tab === 'progressions') {
    piano?.setBaseOctave(3);
    progState.question ? renderProgressionView() : nextProgressionQuestion(false);
  } else if (tab === 'progress') {
    resetConfirmArmed = false;
    renderProgressView();
  }
}

function renderOptionsBar(summaryText, isOpen, toggleKey, controlsHtml) {
  return `<div class="cadence-surface c-pad-sm">
<div class="c-only-mobile">
<span class="text-xs font-medium c-muted truncate">${escapeHtml(summaryText)}</span>
<button type="button" class="cadence-btn cadence-btn-sm shrink-0" data-toggle-opts="${toggleKey}">${isOpen ? 'Hide Options ▲' : 'Options ▾'}</button>
</div>
<div class="c-opts-body ${isOpen ? 'is-open' : ''}">${controlsHtml}</div>
</div>`;
}

function renderSegmented(group, options, currentVal) {
  return `<div class="cadence-seg" role="group">${options.map(([v, l]) =>
    `<button type="button" class="cadence-seg-btn ${currentVal === v ? 'is-active' : ''}" data-seg="${group}" data-val="${v}">${escapeHtml(l)}</button>`
  ).join('')}</div>`;
}

/* ==================== SIGHT READING ==================== */
function nextSightQuestion() {
  const picker = (items, getKey) => pickWeighted(items, getKey, appState.modules.sight, appState.prefs.focusWeak);
  sightState.question = generateSightReadingQuestion({
    difficulty: sightState.difficulty, clef: sightState.clef,
    format: sightState.format, keyId: sightState.keyId, pickItem: picker
  });
  sightState.cursorIndex = 0;
  sightState.noteStates = sightState.question.notes.map(() => 'default');
  sightState.missedCurrentNote = false;
  sightState.feedback = null;
  piano?.setHighlights({});
  renderSightView();
}

function startRush() {
  stopRushTimer();
  Object.assign(sightState, { rushActive: true, rushFinished: false, rushRemaining: 60, rushScore: 0, rushAttempts: 0 });
  nextSightQuestion();
  sightState.rushTimerId = setInterval(() => {
    sightState.rushRemaining -= 1;
    if (sightState.rushRemaining <= 0) {
      sightState.rushRemaining = 0;
      finishRush();
    } else {
      if ($('rushTimeLabel')) $('rushTimeLabel').textContent = `${sightState.rushRemaining}s`;
      if ($('rushProgressFill')) $('rushProgressFill').style.width = `${(sightState.rushRemaining / 60) * 100}%`;
    }
  }, 1000);
}

function stopRushTimer() {
  if (sightState.rushTimerId) clearInterval(sightState.rushTimerId);
  sightState.rushTimerId = null;
  sightState.rushActive = false;
}

function finishRush() {
  stopRushTimer();
  sightState.rushFinished = true;
  if (sightState.rushScore > appState.modules.sight.bestRushScore) {
    appState.modules.sight.bestRushScore = sightState.rushScore;
    saveProgress(appState);
  }
  renderSightView();
}

function evaluateSightAnswer(playedPitchOrMidi, isPitchClassOnly = false) {
  if (!sightState.question) return;
  if (sightState.mode === 'rush' && sightState.rushFinished) return;
  if (sightState.mode === 'rush' && !sightState.rushActive) startRush();
  const q = sightState.question;
  const target = q.notes[sightState.cursorIndex]?.pitch;
  if (!target) return;
  let isMatch = false;
  let playedLabel = '';
  if (isPitchClassOnly) {
    isMatch = ((playedPitchOrMidi.midi % 12) + 12) % 12 === ((target.midi % 12) + 12) % 12;
    playedLabel = playedPitchOrMidi.pcName;
  } else {
    const midi = playedPitchOrMidi;
    const minVisible = (piano.baseOctave + 1) * 12;
    const outOfRange = target.midi < minVisible || target.midi > minVisible + 24;
    isMatch = outOfRange ? ((midi % 12) + 12) % 12 === ((target.midi % 12) + 12) % 12 : midi === target.midi;
    const letters = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
    playedLabel = `${letters[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
  }
  if (isMatch) {
    sightState.noteStates[sightState.cursorIndex] = 'correct';
    if (!sightState.missedCurrentNote) {
      recordResult(appState, {
        moduleId: 'sight', itemKey: `sight:${sightState.clef}:${target.name}`,
        expectedLabel: target.displayName, guessedLabel: target.displayName,
        correct: true, rushScore: sightState.mode === 'rush' ? sightState.rushScore + 1 : null
      });
    }
    if (sightState.mode === 'rush') { sightState.rushScore += 1; sightState.rushAttempts += 1; }
    if (!isPitchClassOnly) piano?.setHighlights({ correct: [playedPitchOrMidi] });
    if (sightState.cursorIndex + 1 < q.notes.length) {
      sightState.cursorIndex += 1;
      sightState.missedCurrentNote = false;
      sightState.feedback = { ok: true, text: `${target.displayName} — next note` };
      renderSightView();
    } else {
      sightState.feedback = { ok: true, text: `Correct! ${q.notes.map((n) => n.pitch.displayName).join(' – ')}` };
      renderSightView();
      updateHeaderStats();
      if (appState.prefs.autoAdvance || sightState.mode === 'rush') {
        const currId = q.id;
        setTimeout(() => {
          if (activeTab === 'sight' && sightState.question?.id === currId) nextSightQuestion();
        }, sightState.mode === 'rush' ? 280 : 680);
      }
    }
    audio.playFeedbackTone(true);
  } else {
    sightState.noteStates[sightState.cursorIndex] = 'wrong';
    if (!sightState.missedCurrentNote) {
      sightState.missedCurrentNote = true;
      recordResult(appState, {
        moduleId: 'sight', itemKey: `sight:${sightState.clef}:${target.name}`,
        expectedLabel: target.displayName, guessedLabel: playedLabel, correct: false
      });
    }
    if (sightState.mode === 'rush') sightState.rushAttempts += 1;
    if (!isPitchClassOnly) piano?.setHighlights({ wrong: [playedPitchOrMidi] });
    sightState.feedback = { ok: false, text: `Played ${playedLabel} — target is on ${sightState.showNoteNames ? target.displayName : 'the highlighted position'}` };
    renderSightView();
    updateHeaderStats();
    audio.playFeedbackTone(false);
  }
}

function renderSightView() {
  const container = $('view-sight');
  if (!container || !sightState.question) return;
  const q = sightState.question;
  const summaryText = `${sightState.difficulty} • ${sightState.clef} • ${sightState.format === 'single' ? 'Single' : sightState.format === 'phrase4' ? '4-Note' : '8-Note'} • ${sightState.mode === 'rush' ? '60s Rush' : 'Practice'}`;
  const keyOptions = `<option value="auto" ${sightState.keyId === 'auto' ? 'selected' : ''}>Key: Auto by Level</option>` +
    KEY_SIGNATURES.filter((k) => k.mode === 'major').map((k) => `<option value="${k.id}" ${sightState.keyId === k.id ? 'selected' : ''}>${escapeHtml(k.label)}</option>`).join('');
  const controlsHtml = `
<div class="c-row-wrap">
${renderSegmented('sight-diff', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], sightState.difficulty)}
${renderSegmented('sight-clef', [['treble', 'Treble'], ['bass', 'Bass'], ['grand', 'Grand']], sightState.clef)}
${renderSegmented('sight-fmt', [['single', 'Single'], ['phrase4', '4-Note'], ['phrase8', '8-Note']], sightState.format)}
</div>
<div class="c-row-wrap">
${renderSegmented('sight-mode', [['practice', 'Practice'], ['rush', '60s Rush']], sightState.mode)}
<select id="sightKeySelect" class="cadence-select" aria-label="Key signature">${keyOptions}</select>
</div>`;
  const rushBanner = sightState.mode === 'rush' ? `<div class="cadence-subtle-panel c-pad-sm space-y-2">
<div class="c-between text-xs">
<div class="c-row-wrap">
<span class="font-semibold">60s Rush</span>
<span id="rushTimeLabel" class="font-mono font-bold text-sm tabular-nums c-accent">${sightState.rushRemaining}s</span>
<span class="font-mono tabular-nums">Score: <strong>${sightState.rushScore}</strong></span>
<span class="c-muted tabular-nums">Best: ${appState.modules.sight.bestRushScore}</span>
</div>
${sightState.rushActive
  ? `<button type="button" id="rushStopBtn" class="cadence-btn cadence-btn-sm">End Run</button>`
  : `<button type="button" id="rushStartBtn" class="cadence-btn cadence-btn-primary cadence-btn-sm">${sightState.rushFinished ? 'Play Again' : 'Start 60s Rush'}</button>`}
</div>
<div class="cadence-bar-track"><div id="rushProgressFill" class="cadence-bar-fill" style="width:${(sightState.rushRemaining / 60) * 100}%"></div></div>
${sightState.rushFinished ? `<div class="text-xs font-medium pt-1">Time's up! Read <strong>${sightState.rushScore}</strong> notes (${sightState.rushAttempts > 0 ? Math.round((sightState.rushScore / sightState.rushAttempts) * 100) : 0}% accuracy).</div>` : ''}
</div>` : '';
  const staffSvg = renderMelodyStaff({
    notes: q.notes, clef: q.clef, keySig: q.keySig, activeIndex: sightState.cursorIndex,
    noteStates: sightState.noteStates, showNoteNames: sightState.showNoteNames, noteStyle: 'quarter'
  });
  const pitchButtonsHtml = sightState.inputMode === 'buttons' ? `<div class="cadence-subtle-panel c-pad-sm space-y-2">
<div class="c-between text-xs c-muted"><span>Tap note name &amp; accidental</span><span>Key sig: ${escapeHtml(q.keySig.label)}</span></div>
<div class="c-grid-7">${['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((l) => `<button type="button" class="cadence-btn text-sm font-bold" style="padding:10px 4px" data-sight-letter="${l}">${l}</button>`).join('')}</div>
<div class="c-row justify-center">
<button type="button" class="cadence-btn cadence-btn-sm ${sightState.btnAcc === -1 ? 'cadence-btn-primary' : ''}" data-sight-acc="-1">♭ Flat</button>
<button type="button" class="cadence-btn cadence-btn-sm ${!sightState.btnAcc ? 'cadence-btn-primary' : ''}" data-sight-acc="0">♮ Natural</button>
<button type="button" class="cadence-btn cadence-btn-sm ${sightState.btnAcc === 1 ? 'cadence-btn-primary' : ''}" data-sight-acc="1">♯ Sharp</button>
</div>
</div>` : '';
  const feedbackHtml = sightState.feedback
    ? `<div class="${sightState.feedback.ok ? 'c-banner-ok' : 'c-banner-err'}">${escapeHtml(sightState.feedback.text)}</div>` : '';
  container.innerHTML = `
${renderOptionsBar(summaryText, sightState.optionsOpen, 'sight', controlsHtml)}
${rushBanner}
<div class="cadence-surface c-pad space-y-3">
<div class="c-between">
<div class="c-row">
<span class="text-xs font-semibold uppercase tracking-wider c-muted">${escapeHtml(q.keySig.label)}</span>
${q.notes.length > 1 ? `<span class="text-xs font-mono c-muted">Note ${sightState.cursorIndex + 1} / ${q.notes.length}</span>` : ''}
</div>
<div class="c-row-wrap">
<button type="button" id="sightHearNoteBtn" class="cadence-btn cadence-btn-sm">Hear Note</button>
<button type="button" id="sightRefCBtn" class="cadence-btn cadence-btn-sm">Middle C</button>
<button type="button" id="sightNamesBtn" class="cadence-btn cadence-btn-sm ${sightState.showNoteNames ? 'cadence-btn-primary' : ''}">Hints</button>
<button type="button" id="sightInputToggleBtn" class="cadence-btn cadence-btn-sm">${sightState.inputMode === 'piano' ? 'Note Buttons' : 'Use Piano'}</button>
<button type="button" id="sightNextBtn" class="cadence-btn cadence-btn-sm">Next →</button>
</div>
</div>
<div class="c-staff-wrap">${staffSvg}</div>
${feedbackHtml}
${pitchButtonsHtml}
</div>`;
}

/* ==================== EAR TRAINING ==================== */
function nextEarQuestion(autoPlay = true) {
  piano?.setHighlights({});
  const picker = (items, getKey) => pickWeighted(items, getKey, appState.modules.ear, appState.prefs.focusWeak);
  earState.question = earState.subMode === 'intervals'
    ? generateIntervalQuestion({ difficulty: earState.difficulty, direction: earState.direction, pickItem: picker })
    : generateScaleDegreeQuestion({ difficulty: earState.difficulty, tonality: earState.tonality, pickItem: picker });
  Object.assign(earState, { answered: false, correct: false, guessedId: null });
  renderEarView();
  if (autoPlay) playEarPrompt();
}

function playEarPrompt(overrideDir = null) {
  const q = earState.question;
  if (!q) return;
  if (q.type === 'interval') {
    audio.playInterval(q.basePitch.midi, q.secondPitch.midi, overrideDir || q.direction, {
      onNote: (midi) => { if (pianoExpandedOnOtherTabs) piano?.flashNote(midi, 'active', 380); }
    });
  } else {
    audio.playScaleCadenceAndTarget(q.cadenceChords, q.targetPitch.midi, {
      onStep: (kind, val) => { if (kind === 'target' && pianoExpandedOnOtherTabs) piano?.flashNote(val, 'active', 450); }
    });
  }
}

function answerEarQuestion(choiceId) {
  const q = earState.question;
  if (!q || earState.answered) return;
  earState.answered = true;
  earState.guessedId = choiceId;
  if (q.type === 'interval') {
    const isOk = choiceId === q.interval.id;
    earState.correct = isOk;
    const guessedObj = getIntervalsForDifficulty('advanced').find((i) => i.id === choiceId);
    recordResult(appState, {
      moduleId: 'ear', itemKey: q.targetKey, expectedLabel: q.interval.name,
      guessedLabel: guessedObj ? guessedObj.name : choiceId, correct: isOk
    });
    piano?.setHighlights({ root: q.basePitch.midi, [isOk ? 'correct' : 'target']: [q.secondPitch.midi] });
    renderEarView();
    updateHeaderStats();
    audio.playFeedbackTone(isOk);
  } else {
    const isOk = choiceId === q.degree.id;
    earState.correct = isOk;
    const guessedObj = getScaleDegreesForDifficulty('advanced', q.tonality).find((d) => d.id === choiceId);
    recordResult(appState, {
      moduleId: 'ear', itemKey: q.targetKey,
      expectedLabel: `${q.degree.degree} ${q.degree.solfege}`,
      guessedLabel: guessedObj ? `${guessedObj.degree} ${guessedObj.solfege}` : choiceId, correct: isOk
    });
    piano?.setHighlights({ root: q.tonicPitch.midi, [isOk ? 'correct' : 'target']: [q.targetPitch.midi] });
    renderEarView();
    updateHeaderStats();
    audio.playFeedbackTone(isOk);
    setTimeout(() => {
      if (activeTab === 'ear' && earState.question === q) audio.playResolution(q.resolutionPitches);
    }, 260);
  }
}

function renderEarView() {
  const container = $('view-ear');
  if (!container || !earState.question) return;
  const q = earState.question;
  const isIntervals = earState.subMode === 'intervals';
  const summaryText = isIntervals ? `Intervals • ${earState.difficulty} • ${earState.direction}` : `Scale Degrees • ${earState.difficulty} • ${earState.tonality}`;
  const subControls = isIntervals
    ? renderSegmented('ear-dir', [['ascending', 'Asc'], ['descending', 'Desc'], ['harmonic', 'Harm'], ['mixed', 'Mixed']], earState.direction)
    : renderSegmented('ear-tonality', [['major', 'Major'], ['minor', 'Minor']], earState.tonality);
  const controlsHtml = `
<div class="c-row-wrap">
${renderSegmented('ear-sub', [['intervals', 'Intervals'], ['degrees', 'Scale Degrees']], earState.subMode)}
${renderSegmented('ear-diff', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], earState.difficulty)}
</div>
<div class="c-row-wrap">${subControls}</div>`;
  let promptStageHtml = '', choicesHtml = '', revealHtml = '';
  if (q.type === 'interval') {
    const list = getIntervalsForDifficulty(earState.difficulty);
    let staffDisplay = `<div class="text-center space-y-1.5" style="padding:18px 0">
<div class="text-sm font-medium c-muted">Listen to the interval (${escapeHtml(q.direction)}) and identify it below</div>
<div class="text-xs c-muted">Base reference pitch is kept internal until revealed</div>
</div>`;
    if (earState.answered) {
      const clef = q.lowPitch.midi < 58 && q.highPitch.midi >= 62 ? 'grand' : q.lowPitch.midi < 58 ? 'bass' : 'treble';
      staffDisplay = q.direction === 'harmonic'
        ? renderChordStaff({ pitches: [q.lowPitch, q.highPitch], clef, state: earState.correct ? 'correct' : 'active', caption: `${q.basePitch.displayName} → ${q.secondPitch.displayName}` })
        : renderMelodyStaff({ notes: [{ pitch: q.basePitch }, { pitch: q.secondPitch }], clef, noteStates: ['default', earState.correct ? 'correct' : 'active'], showNoteNames: true, noteStyle: 'half' });
    }
    promptStageHtml = `
<div class="c-between">
<div class="c-row-wrap">
<button type="button" id="earPlayBtn" class="cadence-btn cadence-btn-primary">▶ Play Interval <kbd class="cadence-kbd c-hide-mobile">Space</kbd></button>
${q.direction === 'harmonic' ? `<button type="button" id="earPlayMelodicBtn" class="cadence-btn">Play Melodic</button>` : ''}
</div>
<button type="button" id="earNextBtn" class="cadence-btn">${earState.answered ? 'Next Question →' : 'Skip →'}</button>
</div>
<div class="c-staff-wrap">${staffDisplay}</div>`;
    choicesHtml = `<div class="c-grid-choices">${list.map((item, idx) => {
      const cls = `cadence-answer-btn${earState.answered ? (item.id === q.interval.id ? ' is-correct' : item.id === earState.guessedId ? ' is-wrong' : '') : ''}`;
      return `<button type="button" class="${cls}" data-ear-choice="${item.id}" ${earState.answered ? 'disabled' : ''}>
<div class="c-between w-full"><span class="font-bold text-sm">${escapeHtml(item.short)}</span>${idx < 9 ? `<kbd class="cadence-kbd c-hide-mobile">${idx + 1}</kbd>` : ''}</div>
<span class="text-xs c-muted">${escapeHtml(item.name)}</span>
</button>`;
    }).join('')}</div>`;
    if (earState.answered) {
      const guessedObj = list.find((i) => i.id === earState.guessedId);
      revealHtml = `<div class="cadence-subtle-panel c-pad-sm c-between">
<div>
<div class="text-sm font-bold ${earState.correct ? 'c-ok' : 'c-err'}">${earState.correct ? 'Correct!' : `Not quite — that was a ${escapeHtml(q.interval.name)} (${q.interval.short})`}</div>
<div class="text-xs c-muted">${q.interval.semitones} semitones • ${escapeHtml(q.interval.character)} • Mnemonic: <strong>${escapeHtml(q.interval.mnemonic)}</strong></div>
</div>
${!earState.correct && guessedObj ? `<div class="c-row-wrap">
<button type="button" id="earCmpGuessBtn" class="cadence-btn cadence-btn-sm">Hear Your Guess (${escapeHtml(guessedObj.short)})</button>
<button type="button" id="earCmpActualBtn" class="cadence-btn cadence-btn-primary cadence-btn-sm">Hear Actual (${escapeHtml(q.interval.short)})</button>
</div>` : ''}
</div>`;
    }
  } else {
    const list = getScaleDegreesForDifficulty(earState.difficulty, earState.tonality);
    let staffDisplay = `<div class="text-center space-y-1.5" style="padding:18px 0">
<div class="text-sm font-medium c-muted">Hear the tonic cadence (${escapeHtml(q.keySig.label)}) followed by the target scale degree</div>
<div class="text-xs c-muted">Focus on how the note wants to resolve back to Do (1)</div>
</div>`;
    if (earState.answered) {
      staffDisplay = renderMelodyStaff({
        notes: [{ pitch: q.tonicPitch }, { pitch: q.targetPitch }], clef: q.tonicPitch.midi < 58 ? 'bass' : 'treble',
        keySig: q.keySig, noteStates: ['default', earState.correct ? 'correct' : 'active'], showNoteNames: true, noteStyle: 'half'
      });
    }
    promptStageHtml = `
<div class="c-between">
<div class="c-row-wrap">
<button type="button" id="earPlayBtn" class="cadence-btn cadence-btn-primary">▶ Cadence &amp; Note <kbd class="cadence-kbd c-hide-mobile">Space</kbd></button>
<button type="button" id="earReplayTargetBtn" class="cadence-btn">Replay Note</button>
</div>
<button type="button" id="earNextBtn" class="cadence-btn">${earState.answered ? 'Next Question →' : 'Skip →'}</button>
</div>
<div class="c-staff-wrap">${staffDisplay}</div>`;
    choicesHtml = `<div class="c-grid-4">${list.map((item, idx) => {
      const cls = `cadence-answer-btn${earState.answered ? (item.id === q.degree.id ? ' is-correct' : item.id === earState.guessedId ? ' is-wrong' : '') : ''}`;
      return `<button type="button" class="${cls}" data-ear-choice="${item.id}" ${earState.answered ? 'disabled' : ''}>
<div class="c-between w-full"><span class="font-bold text-sm">${escapeHtml(item.degree)} • ${escapeHtml(item.solfege)}</span>${idx < 9 ? `<kbd class="cadence-kbd c-hide-mobile">${idx + 1}</kbd>` : ''}</div>
<span class="text-xs c-muted">${escapeHtml(q.tonality === 'minor' ? 'Minor' : 'Major')} degree</span>
</button>`;
    }).join('')}</div>`;
    if (earState.answered) {
      const guessedObj = list.find((d) => d.id === earState.guessedId);
      revealHtml = `<div class="cadence-subtle-panel c-pad-sm c-between">
<div>
<div class="text-sm font-bold ${earState.correct ? 'c-ok' : 'c-err'}">${earState.correct ? `Correct! ${escapeHtml(q.degree.degree)} (${escapeHtml(q.degree.solfege)})` : `That was ${escapeHtml(q.degree.degree)} (${escapeHtml(q.degree.solfege)} — ${q.targetPitch.displayName}) in ${escapeHtml(q.keySig.label)}`}</div>
<div class="text-xs c-muted">Resolution: ${q.resolutionPitches.map((p) => p.displayName).join(' → ')}</div>
</div>
<div class="c-row-wrap">
<button type="button" id="earPlayResolutionBtn" class="cadence-btn cadence-btn-sm">Hear Resolution</button>
${!earState.correct && guessedObj ? `<button type="button" id="earCmpDegreeGuessBtn" class="cadence-btn cadence-btn-sm">Hear ${escapeHtml(guessedObj.solfege)}</button>` : ''}
</div>
</div>`;
    }
  }
  container.innerHTML = `
${renderOptionsBar(summaryText, earState.optionsOpen, 'ear', controlsHtml)}
<div class="cadence-surface c-pad space-y-4">${promptStageHtml}${choicesHtml}${revealHtml}</div>`;
}

/* ==================== CHORD IDENTIFICATION ==================== */
function nextChordQuestion(autoPlay = true) {
  piano?.setHighlights({});
  const picker = (items, getKey) => pickWeighted(items, getKey, appState.modules.chords, appState.prefs.focusWeak);
  chordState.question = generateChordQuestion({ difficulty: chordState.difficulty, includeInversions: chordState.inversions, pickItem: picker });
  Object.assign(chordState, { selectedQuality: null, selectedInversion: 0, answered: false, correct: false, guessedQualityId: null, guessedInversion: 0 });
  renderChordView();
  if (autoPlay && chordState.promptMode !== 'sight') playChordPrompt();
}

function playChordPrompt(overrideStyle = null) {
  const q = chordState.question;
  if (!q) return;
  audio.playChord(q.pitches.map((p) => p.midi), {
    style: overrideStyle || chordState.voicing,
    onNote: (midis) => { if (pianoExpandedOnOtherTabs && chordState.answered) piano?.flashNote(midis[0], 'active', 260); }
  });
}

function submitChordAnswer(qualityId, inversionIdx = 0) {
  const q = chordState.question;
  if (!q || chordState.answered) return;
  chordState.answered = true;
  chordState.guessedQualityId = qualityId;
  chordState.guessedInversion = chordState.inversions ? inversionIdx : 0;
  const isOk = qualityId === q.quality.id && (!chordState.inversions || inversionIdx === q.inversion);
  chordState.correct = isOk;
  const guessedQ = CHORD_QUALITIES.find((x) => x.id === qualityId);
  recordResult(appState, {
    moduleId: 'chords', itemKey: q.targetKey, expectedLabel: q.quality.name,
    guessedLabel: guessedQ?.name || qualityId, correct: isOk
  });
  const midis = q.pitches.map((p) => p.midi);
  piano?.setHighlights({ root: q.rootMidi, [isOk ? 'correct' : 'target']: midis.filter((m) => m !== q.rootMidi) });
  renderChordView();
  updateHeaderStats();
  audio.playFeedbackTone(isOk);
}

function renderChordView() {
  const container = $('view-chords');
  if (!container || !chordState.question) return;
  const q = chordState.question;
  const list = getChordQualitiesForDifficulty(chordState.difficulty);
  const summaryText = `${chordState.difficulty} • ${chordState.promptMode} • ${chordState.inversions ? 'Inversions' : 'Root Only'}`;
  const controlsHtml = `
<div class="c-row-wrap">
${renderSegmented('chord-diff', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], chordState.difficulty)}
${renderSegmented('chord-mode', [['ear', 'By Ear'], ['sight', 'By Sight'], ['both', 'Ear + Sight']], chordState.promptMode)}
</div>
<div class="c-row-wrap">
${renderSegmented('chord-inv', [['root', 'Root Only'], ['inv', 'Inversions']], chordState.inversions ? 'inv' : 'root')}
${renderSegmented('chord-voicing', [['block', 'Block'], ['arpeggio', 'Arp'], ['both', 'Both']], chordState.voicing)}
</div>`;
  const showStaff = chordState.answered || chordState.promptMode === 'sight' || chordState.promptMode === 'both';
  const staffDisplay = showStaff
    ? renderChordStaff({
      pitches: q.pitches, clef: 'auto',
      state: chordState.answered ? (chordState.correct ? 'correct' : 'active') : 'default',
      caption: chordState.answered ? `${q.symbol} • ${q.pitches.map((p) => p.displayName).join(' – ')}` : 'Identify the notated chord'
    })
    : `<div class="text-center space-y-1.5" style="padding:20px 0">
<div class="text-sm font-medium c-muted">Listen carefully to the chord quality${chordState.inversions ? ' and bass inversion' : ''}</div>
<div class="text-xs c-muted">Press Space to replay or Arpeggiate to hear each voice</div>
</div>`;
  const inversionHtml = chordState.inversions ? `<div class="space-y-1.5">
<div class="text-xs font-semibold c-muted">2. Select Inversion</div>
<div class="c-row-wrap">
${[0, 1, 2, 3].map((inv) => {
  const disabled = chordState.answered || (inv === 3 && chordState.difficulty !== 'advanced');
  return `<button type="button" class="cadence-btn cadence-btn-sm ${chordState.selectedInversion === inv ? 'cadence-btn-primary' : ''}" data-chord-inv-pick="${inv}" ${disabled ? 'disabled' : ''}>${escapeHtml(INVERSION_NAMES[inv])}</button>`;
}).join('')}
${!chordState.answered ? `<button type="button" id="chordCheckBtn" class="cadence-btn cadence-btn-primary cadence-btn-sm" style="margin-left:auto" ${!chordState.selectedQuality ? 'disabled' : ''}>Check Chord</button>` : ''}
</div>
</div>` : '';
  let revealHtml = '';
  if (chordState.answered) {
    const guessedQ = CHORD_QUALITIES.find((x) => x.id === chordState.guessedQualityId);
    revealHtml = `<div class="cadence-subtle-panel c-pad-sm c-between">
<div>
<div class="text-sm font-bold ${chordState.correct ? 'c-ok' : 'c-err'}">
${chordState.correct ? `Correct! ${escapeHtml(q.symbol)} (${escapeHtml(q.quality.name)}${chordState.inversions ? `, ${INVERSION_NAMES[q.inversion]}` : ''})`
  : `That was ${escapeHtml(q.symbol)} — ${escapeHtml(q.quality.name)}${chordState.inversions ? ` (${INVERSION_NAMES[q.inversion]})` : ''}`}
</div>
<div class="text-xs c-muted">Formula: <span class="font-mono">${escapeHtml(q.quality.formula)}</span> • Notes: <strong>${q.pitches.map((p) => p.displayName).join(' – ')}</strong></div>
</div>
${!chordState.correct && guessedQ ? `<div class="c-row-wrap">
<button type="button" id="chordCmpGuessBtn" class="cadence-btn cadence-btn-sm">Hear Your Guess (${escapeHtml(guessedQ.short)})</button>
<button type="button" id="chordCmpActualBtn" class="cadence-btn cadence-btn-primary cadence-btn-sm">Hear Actual (${escapeHtml(q.quality.short)})</button>
</div>` : ''}
</div>`;
  }
  container.innerHTML = `
${renderOptionsBar(summaryText, chordState.optionsOpen, 'chords', controlsHtml)}
<div class="cadence-surface c-pad space-y-4">
<div class="c-between">
<div class="c-row-wrap">
<button type="button" id="chordPlayBtn" class="cadence-btn cadence-btn-primary">▶ Play Chord <kbd class="cadence-kbd c-hide-mobile">Space</kbd></button>
<button type="button" id="chordArpBtn" class="cadence-btn">Arpeggiate</button>
</div>
<button type="button" id="chordNextBtn" class="cadence-btn">${chordState.answered ? 'Next Chord →' : 'Skip →'}</button>
</div>
<div class="c-staff-wrap">${staffDisplay}</div>
<div class="space-y-2">
${chordState.inversions ? `<div class="text-xs font-semibold c-muted">1. Select Quality</div>` : ''}
<div class="c-grid-choices">${list.map((item, idx) => {
  const cls = `cadence-answer-btn${chordState.answered ? (item.id === q.quality.id ? ' is-correct' : item.id === chordState.guessedQualityId ? ' is-wrong' : '') : chordState.selectedQuality === item.id ? ' is-selected' : ''}`;
  return `<button type="button" class="${cls}" data-chord-quality="${item.id}" ${chordState.answered ? 'disabled' : ''}>
<div class="c-between w-full"><span class="font-bold text-sm">${escapeHtml(item.name)}</span>${idx < 9 ? `<kbd class="cadence-kbd c-hide-mobile">${idx + 1}</kbd>` : ''}</div>
<span class="text-xs font-mono c-muted">${escapeHtml(item.formula)}</span>
</button>`;
}).join('')}</div>
</div>
${inversionHtml}${revealHtml}
</div>`;
}

/* ==================== CHORD PROGRESSIONS ==================== */
function nextProgressionQuestion(autoPlay = true) {
  piano?.setHighlights({});
  const picker = (items, getKey) => pickWeighted(items, getKey, appState.modules.progressions, appState.prefs.focusWeak);
  progState.question = generateProgressionQuestion({ difficulty: progState.difficulty, keyMode: progState.keyMode, pickItem: picker });
  Object.assign(progState, { slots: [null, null, null, null], activeSlot: 0, playingBar: -2, answered: false, correct: false, guessedChoiceId: null });
  renderProgressionView();
  if (autoPlay) playProgressionPrompt(true);
}

function playProgressionPrompt(withTonicIntro = false) {
  const q = progState.question;
  if (!q) return;
  audio.playProgression(q.voicedChords, {
    bpm: progState.bpm, playTonicIntro: withTonicIntro, tonicMidis: q.tonicChord?.midis || null, loop: progState.loop,
    onChordStart: (barIdx, chord) => {
      progState.playingBar = barIdx;
      document.querySelectorAll('[data-prog-slot]').forEach((el) => el.classList.toggle('is-playing', Number(el.dataset.progSlot) === barIdx));
      if (chord && pianoExpandedOnOtherTabs && progState.answered) {
        piano?.setHighlights({ root: chord.bassPitch.midi, target: chord.upperPitches.map((p) => p.midi) });
      }
      if (progState.answered && $('progStaffWrap')) {
        $('progStaffWrap').innerHTML = renderProgressionStaff({ voicedChords: q.voicedChords, keySig: q.keySig, activeIndex: barIdx });
      }
    },
    onComplete: () => {
      progState.playingBar = -2;
      document.querySelectorAll('[data-prog-slot]').forEach((el) => el.classList.remove('is-playing'));
    }
  });
}

function submitBuilderProgression() {
  const q = progState.question;
  if (!q || progState.answered || progState.slots.some((s) => !s)) return;
  progState.answered = true;
  const expected = q.progression.tokens;
  const isOk = expected.every((tok, idx) => progState.slots[idx] === tok);
  progState.correct = isOk;
  recordResult(appState, { moduleId: 'progressions', itemKey: q.targetKey, expectedLabel: expected.join(' – '), guessedLabel: progState.slots.join(' – '), correct: isOk });
  renderProgressionView();
  updateHeaderStats();
  audio.playFeedbackTone(isOk);
}

function submitChoiceProgression(choiceId) {
  const q = progState.question;
  if (!q || progState.answered) return;
  progState.answered = true;
  progState.guessedChoiceId = choiceId;
  const choice = q.choices.find((c) => c.id === choiceId);
  const isOk = choiceId === q.progression.id;
  progState.correct = isOk;
  recordResult(appState, { moduleId: 'progressions', itemKey: q.targetKey, expectedLabel: q.progression.tokens.join(' – '), guessedLabel: choice ? choice.label : choiceId, correct: isOk });
  renderProgressionView();
  updateHeaderStats();
  audio.playFeedbackTone(isOk);
}

function renderProgressionView() {
  const container = $('view-progressions');
  if (!container || !progState.question) return;
  const q = progState.question;
  const summaryText = `${progState.difficulty} • ${progState.format === 'builder' ? 'Build Sequence' : 'Multiple Choice'} • ${progState.bpm} BPM`;
  const controlsHtml = `
<div class="c-row-wrap">
${renderSegmented('prog-diff', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], progState.difficulty)}
${renderSegmented('prog-fmt', [['builder', 'Build Sequence'], ['choice', 'Multiple Choice']], progState.format)}
${renderSegmented('prog-key', [['fixed', 'C / Am'], ['random', 'Random Keys']], progState.keyMode)}
</div>
<div class="c-row-wrap">
<select id="progBpmSelect" class="cadence-select" aria-label="Tempo BPM">${[72, 88, 104, 120].map((b) => `<option value="${b}" ${progState.bpm === b ? 'selected' : ''}>${b} BPM</option>`).join('')}</select>
<button type="button" id="progLoopBtn" class="cadence-btn cadence-btn-sm ${progState.loop ? 'cadence-btn-primary' : ''}">Loop ${progState.loop ? 'On' : 'Off'}</button>
</div>`;
  const timelineHtml = `<div class="c-grid-4">${[0, 1, 2, 3].map((idx) => {
    const ch = q.voicedChords[idx];
    const filledTok = progState.slots[idx];
    let cls = 'prog-slot';
    if (progState.playingBar === idx) cls += ' is-playing';
    if (progState.answered) cls += (progState.format === 'choice' ? progState.correct : filledTok === ch.token) ? ' is-correct' : ' is-wrong';
    else if (progState.format === 'builder') {
      if (filledTok) cls += ' is-filled';
      if (progState.activeSlot === idx) cls += ' is-editing';
    }
    const primary = progState.answered ? ch.token : (progState.format === 'builder' ? (filledTok || `Bar ${idx + 1}`) : `Bar ${idx + 1}`);
    const sub = progState.answered
      ? (progState.format === 'builder' && filledTok && filledTok !== ch.token ? `${ch.symbol} (yours: ${filledTok})` : ch.symbol)
      : (progState.format === 'builder' && filledTok ? 'Tap to edit' : 'Listen');
    return `<button type="button" class="${cls}" data-prog-slot="${idx}">
<span class="text-base font-bold ${!filledTok && !progState.answered ? 'c-muted' : ''}">${escapeHtml(primary)}</span>
<span class="text-xs c-muted">${escapeHtml(sub)}</span>
</button>`;
  }).join('')}</div>`;
  let inputAreaHtml = '';
  if (!progState.answered) {
    if (progState.format === 'builder') {
      const palette = getProgressionPalette(progState.difficulty, q.progression.mode);
      inputAreaHtml = `<div class="space-y-3">
<div class="c-between text-xs c-muted">
<span>Select Roman numerals for Bar ${progState.activeSlot + 1} (${escapeHtml(q.keySig.label)})</span>
<div class="c-row">
<button type="button" id="progBackspaceBtn" class="cadence-btn cadence-btn-sm">Backspace</button>
<button type="button" id="progClearBtn" class="cadence-btn cadence-btn-sm">Clear</button>
</div>
</div>
<div class="c-row-wrap">${palette.map((tok) => `<button type="button" class="cadence-btn font-bold text-sm" data-prog-tok="${escapeHtml(tok)}">${escapeHtml(tok)}</button>`).join('')}</div>
<div class="c-row justify-end"><button type="button" id="progCheckBtn" class="cadence-btn cadence-btn-primary" ${progState.slots.every(Boolean) ? '' : 'disabled'}>Check Progression</button></div>
</div>`;
    } else {
      inputAreaHtml = `<div class="c-grid-2">${q.choices.map((ch) => `<button type="button" class="cadence-answer-btn" data-prog-choice="${ch.id}">
<span class="font-bold text-sm">${escapeHtml(ch.label)}</span>
<span class="text-xs c-muted">${escapeHtml(q.keySig.label)}</span>
</button>`).join('')}</div>`;
    }
  } else {
    inputAreaHtml = `<div class="cadence-subtle-panel c-pad-sm space-y-3">
<div>
<div class="text-sm font-bold ${progState.correct ? 'c-ok' : 'c-err'}">${progState.correct ? 'Correct!' : 'Revealed:'} ${escapeHtml(q.progression.tokens.join(' – '))} (${escapeHtml(q.progression.name)})</div>
<div class="text-xs c-muted">${escapeHtml(q.progression.note)} • Click any bar above to audition that chord on the piano</div>
</div>
<div id="progStaffWrap" class="c-staff-wrap">${renderProgressionStaff({ voicedChords: q.voicedChords, keySig: q.keySig, activeIndex: progState.playingBar })}</div>
</div>`;
  }
  container.innerHTML = `
${renderOptionsBar(summaryText, progState.optionsOpen, 'progressions', controlsHtml)}
<div class="cadence-surface c-pad space-y-4">
<div class="c-between">
<div class="c-row-wrap">
<button type="button" id="progPlayBtn" class="cadence-btn cadence-btn-primary">▶ Play Progression <kbd class="cadence-kbd c-hide-mobile">Space</kbd></button>
<button type="button" id="progStopBtn" class="cadence-btn">Stop</button>
<button type="button" id="progTonicBtn" class="cadence-btn">Play Tonic (${q.progression.mode === 'minor' ? 'i' : 'I'})</button>
</div>
<div class="c-row">
<span class="text-xs font-semibold c-muted">${escapeHtml(q.keySig.label)}</span>
<button type="button" id="progNextBtn" class="cadence-btn">${progState.answered ? 'Next Progression →' : 'Skip →'}</button>
</div>
</div>
${timelineHtml}${inputAreaHtml}
</div>`;
}

/* ==================== PROGRESS & WEAK SPOTS ==================== */
function renderProgressView() {
  const container = $('view-progress');
  if (!container) return;
  const s = getOverallSummary(appState);
  const weakSpots = getWeakSpots(appState, 6);
  const confusions = getTopConfusions(appState, 5);
  const moduleMeta = [
    { id: 'sight', name: 'Sight Reading' }, { id: 'ear', name: 'Ear Training' },
    { id: 'chords', name: 'Chord Identification' }, { id: 'progressions', name: 'Chord Progressions' }
  ];
  container.innerHTML = `
<div class="c-grid-4">
<div class="cadence-surface c-pad-sm"><div class="text-xs c-muted">Overall Accuracy</div><div class="c-stat-val">${s.totalAttempts ? `${s.accuracy}%` : '—'}</div></div>
<div class="cadence-surface c-pad-sm"><div class="text-xs c-muted">Active Streak</div><div class="c-stat-val">${s.activeStreak}</div></div>
<div class="cadence-surface c-pad-sm"><div class="text-xs c-muted">Best Streak</div><div class="c-stat-val">${s.bestStreak}</div></div>
<div class="cadence-surface c-pad-sm"><div class="text-xs c-muted">Total Answered</div><div class="c-stat-val">${s.totalAttempts}</div></div>
</div>
<div class="c-grid-md-2">
<div class="cadence-surface c-pad space-y-3">
<div class="c-between"><h2 class="text-sm font-bold">Skill Mastery by Module</h2><span class="text-xs c-muted">60s Rush Best: ${appState.modules.sight.bestRushScore}</span></div>
<div class="space-y-3">${moduleMeta.map((m) => {
  const st = appState.modules[m.id];
  const acc = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) : 0;
  return `<div class="space-y-1.5">
<div class="c-between text-xs">
<div><span class="font-semibold">${escapeHtml(m.name)}</span> <span class="c-muted">(${st.attempts} drills)</span></div>
<div class="c-row"><span class="font-mono font-semibold tabular-nums">${st.attempts ? `${acc}%` : '—'}</span><button type="button" class="cadence-btn cadence-btn-sm" data-jump-mod="${m.id}">Train →</button></div>
</div>
<div class="cadence-bar-track"><div class="cadence-bar-fill" style="width:${acc}%"></div></div>
</div>`;
}).join('')}</div>
</div>
<div class="cadence-surface c-pad space-y-3">
<div class="c-between"><h2 class="text-sm font-bold">Weak Spots &amp; Confusions</h2><span class="text-xs c-muted">${appState.prefs.focusWeak ? 'Adaptive Focus: On' : 'Adaptive Focus: Balanced'}</span></div>
${weakSpots.length === 0 && confusions.length === 0
  ? `<div class="cadence-subtle-panel c-pad text-xs c-muted">Complete a few drills across modules to surface weak spots and confusion pairs.</div>`
  : `<div class="space-y-2">
${weakSpots.map((w) => `<div class="cadence-subtle-panel c-pad-sm c-between text-xs">
<div class="min-w-0"><div class="font-semibold truncate">${escapeHtml(w.label)}</div><div class="c-muted">${escapeHtml(w.moduleId)} • ${w.accuracy}% (${w.correct}/${w.attempts})</div></div>
<button type="button" class="cadence-btn cadence-btn-primary cadence-btn-sm shrink-0" data-practice-weak="${w.moduleId}">Practice Weak Spots</button>
</div>`).join('')}
${confusions.length > 0 ? `<div class="pt-1 border-t space-y-1">
<div class="text-xs font-semibold c-muted">Frequent Mix-Ups</div>
${confusions.map((c) => `<div class="c-between text-xs"><span>${escapeHtml(c.expected)} → guessed ${escapeHtml(c.guessed)}</span><span class="font-mono c-muted">${c.count}×</span></div>`).join('')}
</div>` : ''}
</div>`}
</div>
</div>
<div class="cadence-surface c-pad space-y-3">
<div class="c-between">
<h2 class="text-sm font-bold">Recent Activity</h2>
<div class="c-row">
${resetConfirmArmed
  ? `<span class="text-xs c-err font-medium">Reset all scores?</span>
<button type="button" id="confirmResetBtn" class="cadence-btn cadence-btn-sm c-err" style="border-color:var(--error,#b91c1c)">Confirm Reset</button>
<button type="button" id="cancelResetBtn" class="cadence-btn cadence-btn-sm">Cancel</button>`
  : `<button type="button" id="armResetBtn" class="cadence-btn cadence-btn-sm">Reset Progress</button>`}
</div>
</div>
${appState.recent.length === 0 ? `<p class="text-xs c-muted">No completed drills yet.</p>` : `<div class="c-grid-2">
${appState.recent.slice(0, 10).map((r) => `<div class="c-between px-2 py-1 rounded-lg text-xs" style="background:var(--content,#f4efe6)">
<span class="truncate"><strong>${escapeHtml(r.moduleId)}</strong>: ${escapeHtml(r.expectedLabel)}</span>
<span class="font-semibold shrink-0 ${r.correct ? 'c-ok' : 'c-err'}">${r.correct ? '✓' : `✗ (${escapeHtml(r.guessedLabel)})`}</span>
</div>`).join('')}
</div>`}
</div>`;
}

/* ==================== DELEGATED EVENTS & BOOTSTRAP ==================== */
function handleDelegatedClick(e) {
  const target = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
  if (!target || !target.closest) return;
  const pop = $('settingsPopover');
  const toggleBtn = $('settingsToggleBtn');
  if (pop && !pop.classList.contains('hidden') && !pop.contains(target) && !toggleBtn?.contains(target)) {
    pop.classList.add('hidden');
    toggleBtn?.setAttribute('aria-expanded', 'false');
  }
  const tabBtn = target.closest('[data-tab]');
  if (tabBtn) return switchTab(tabBtn.dataset.tab);
  if (target.closest('#settingsToggleBtn')) {
    const willOpen = pop?.classList.contains('hidden');
    pop?.classList.toggle('hidden', !willOpen);
    toggleBtn?.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    return;
  }
  if (target.closest('#settingsCloseBtn')) {
    pop?.classList.add('hidden');
    toggleBtn?.setAttribute('aria-expanded', 'false');
    return;
  }
  if (target.closest('#togglePianoDockBtn')) {
    pianoExpandedOnOtherTabs = !pianoExpandedOnOtherTabs;
    updatePianoDockVisibility();
    return;
  }
  const optToggle = target.closest('[data-toggle-opts]');
  if (optToggle) {
    const k = optToggle.dataset.toggleOpts;
    if (k === 'sight') { sightState.optionsOpen = !sightState.optionsOpen; renderSightView(); }
    else if (k === 'ear') { earState.optionsOpen = !earState.optionsOpen; renderEarView(); }
    else if (k === 'chords') { chordState.optionsOpen = !chordState.optionsOpen; renderChordView(); }
    else if (k === 'progressions') { progState.optionsOpen = !progState.optionsOpen; renderProgressionView(); }
    return;
  }
  const segBtn = target.closest('[data-seg]');
  if (segBtn) {
    const { seg, val } = segBtn.dataset;
    if (seg.startsWith('sight-')) {
      if (seg === 'sight-diff') sightState.difficulty = val;
      if (seg === 'sight-clef') { sightState.clef = val; alignPianoToClef(val); }
      if (seg === 'sight-fmt') sightState.format = val;
      if (seg === 'sight-mode') { sightState.mode = val; stopRushTimer(); sightState.rushRemaining = 60; sightState.rushFinished = false; }
      nextSightQuestion();
    } else if (seg.startsWith('ear-')) {
      if (seg === 'ear-sub') earState.subMode = val;
      if (seg === 'ear-diff') earState.difficulty = val;
      if (seg === 'ear-dir') earState.direction = val;
      if (seg === 'ear-tonality') earState.tonality = val;
      nextEarQuestion(true);
    } else if (seg.startsWith('chord-')) {
      if (seg === 'chord-diff') chordState.difficulty = val;
      if (seg === 'chord-mode') chordState.promptMode = val;
      if (seg === 'chord-inv') chordState.inversions = val === 'inv';
      if (seg === 'chord-voicing') chordState.voicing = val;
      nextChordQuestion(chordState.promptMode !== 'sight');
    } else if (seg.startsWith('prog-')) {
      if (seg === 'prog-diff') progState.difficulty = val;
      if (seg === 'prog-fmt') progState.format = val;
      if (seg === 'prog-key') progState.keyMode = val;
      nextProgressionQuestion(true);
    }
    return;
  }
  if (target.closest('#sightHearNoteBtn')) { const p = sightState.question?.notes[sightState.cursorIndex]?.pitch; if (p) audio.playNote(p.midi, { duration: 1.1 }); return; }
  if (target.closest('#sightRefCBtn')) { piano?.flashNote(60, 'target', 450); audio.playNote(60, { duration: 1.0 }); return; }
  if (target.closest('#sightNamesBtn')) { sightState.showNoteNames = !sightState.showNoteNames; renderSightView(); return; }
  if (target.closest('#sightInputToggleBtn')) { sightState.inputMode = sightState.inputMode === 'piano' ? 'buttons' : 'piano'; renderSightView(); return; }
  if (target.closest('#sightNextBtn')) { nextSightQuestion(); return; }
  if (target.closest('#rushStartBtn')) { startRush(); return; }
  if (target.closest('#rushStopBtn')) { finishRush(); return; }
  const accBtn = target.closest('[data-sight-acc]');
  if (accBtn) { sightState.btnAcc = Number(accBtn.dataset.sightAcc); renderSightView(); return; }
  const letterBtn = target.closest('[data-sight-letter]');
  if (letterBtn) {
    const t = sightState.question?.notes[sightState.cursorIndex]?.pitch;
    const guessed = createPitch(letterBtn.dataset.sightLetter, sightState.btnAcc ?? 0, t ? t.octave : 4);
    evaluateSightAnswer(guessed, true);
    audio.playNote(guessed.midi, { duration: 0.7 });
    return;
  }
  if (target.closest('#earPlayBtn')) { playEarPrompt(); return; }
  if (target.closest('#earPlayMelodicBtn')) { playEarPrompt('ascending'); return; }
  if (target.closest('#earReplayTargetBtn')) { if (earState.question?.targetPitch) audio.playNote(earState.question.targetPitch.midi, { duration: 1.3 }); return; }
  if (target.closest('#earNextBtn')) { nextEarQuestion(true); return; }
  const earChoice = target.closest('[data-ear-choice]');
  if (earChoice) { answerEarQuestion(earChoice.dataset.earChoice); return; }
  if (target.closest('#earCmpGuessBtn')) {
    const q = earState.question;
    const g = getIntervalsForDifficulty('advanced').find((i) => i.id === earState.guessedId);
    if (q && g) {
      const alt = q.direction === 'descending' ? transposeByInterval(q.basePitch, -g.diatonicStep, -g.semitones) : transposeByInterval(q.basePitch, g.diatonicStep, g.semitones);
      audio.playInterval(q.basePitch.midi, alt.midi, q.direction);
    }
    return;
  }
  if (target.closest('#earCmpActualBtn')) { playEarPrompt(); return; }
  if (target.closest('#earPlayResolutionBtn')) { if (earState.question?.resolutionPitches) audio.playResolution(earState.question.resolutionPitches); return; }
  if (target.closest('#earCmpDegreeGuessBtn')) {
    const q = earState.question;
    const g = getScaleDegreesForDifficulty('advanced', q?.tonality).find((d) => d.id === earState.guessedId);
    if (q && g) audio.playNote(transposeByInterval(q.tonicPitch, g.diatonicStep, g.semitones).midi, { duration: 1.2 });
    return;
  }
  if (target.closest('#chordPlayBtn')) { playChordPrompt(); return; }
  if (target.closest('#chordArpBtn')) { playChordPrompt('arpeggio'); return; }
  if (target.closest('#chordNextBtn')) { nextChordQuestion(chordState.promptMode !== 'sight'); return; }
  const qBtn = target.closest('[data-chord-quality]');
  if (qBtn) {
    if (!chordState.inversions) submitChordAnswer(qBtn.dataset.chordQuality, 0);
    else { chordState.selectedQuality = qBtn.dataset.chordQuality; renderChordView(); }
    return;
  }
  const invBtn = target.closest('[data-chord-inv-pick]');
  if (invBtn) { chordState.selectedInversion = Number(invBtn.dataset.chordInvPick); renderChordView(); return; }
  if (target.closest('#chordCheckBtn')) { if (chordState.selectedQuality) submitChordAnswer(chordState.selectedQuality, chordState.selectedInversion); return; }
  if (target.closest('#chordCmpGuessBtn')) {
    const q = chordState.question;
    if (q) audio.playChord(buildComparisonChord(q.rootPitch, chordState.guessedQualityId, chordState.guessedInversion).pitches.map((p) => p.midi), { style: chordState.voicing });
    return;
  }
  if (target.closest('#chordCmpActualBtn')) { playChordPrompt(); return; }
  if (target.closest('#progLoopBtn')) { progState.loop = !progState.loop; renderProgressionView(); return; }
  if (target.closest('#progPlayBtn')) { playProgressionPrompt(false); return; }
  if (target.closest('#progStopBtn')) {
    audio.stopAll();
    progState.playingBar = -2;
    document.querySelectorAll('[data-prog-slot]').forEach((el) => el.classList.remove('is-playing'));
    return;
  }
  if (target.closest('#progTonicBtn')) {
    const q = progState.question;
    const tonic = q?.tonicChord || q?.voicedChords[0];
    if (tonic) audio.playChord(tonic.midis, { style: 'block' });
    return;
  }
  if (target.closest('#progNextBtn')) { nextProgressionQuestion(true); return; }
  const slotBtn = target.closest('[data-prog-slot]');
  if (slotBtn) {
    const idx = Number(slotBtn.dataset.progSlot);
    if (progState.answered) {
      const ch = progState.question?.voicedChords[idx];
      if (ch) {
        piano?.setHighlights({ root: ch.bassPitch.midi, target: ch.upperPitches.map((p) => p.midi) });
        progState.playingBar = idx;
        renderProgressionView();
        audio.playChord(ch.midis, { style: 'block' });
      }
    } else if (progState.format === 'builder') {
      progState.activeSlot = idx;
      renderProgressionView();
    }
    return;
  }
  const tokBtn = target.closest('[data-prog-tok]');
  if (tokBtn) {
    progState.slots[progState.activeSlot] = tokBtn.dataset.progTok;
    const nextEmpty = progState.slots.findIndex((s) => !s);
    if (nextEmpty !== -1) progState.activeSlot = nextEmpty;
    else if (progState.activeSlot < 3) progState.activeSlot += 1;
    renderProgressionView();
    return;
  }
  if (target.closest('#progBackspaceBtn')) {
    if (progState.slots[progState.activeSlot]) progState.slots[progState.activeSlot] = null;
    else if (progState.activeSlot > 0) { progState.activeSlot -= 1; progState.slots[progState.activeSlot] = null; }
    renderProgressionView();
    return;
  }
  if (target.closest('#progClearBtn')) { progState.slots = [null, null, null, null]; progState.activeSlot = 0; renderProgressionView(); return; }
  if (target.closest('#progCheckBtn')) { submitBuilderProgression(); return; }
  const progChoice = target.closest('[data-prog-choice]');
  if (progChoice) { submitChoiceProgression(progChoice.dataset.progChoice); return; }
  const jumpBtn = target.closest('[data-jump-mod]');
  if (jumpBtn) { switchTab(jumpBtn.dataset.jumpMod); return; }
  const weakBtn = target.closest('[data-practice-weak]');
  if (weakBtn) {
    appState.prefs.focusWeak = true;
    saveProgress(appState);
    syncAudioAndPianoPrefs();
    switchTab(weakBtn.dataset.practiceWeak);
    return;
  }
  if (target.closest('#armResetBtn')) { resetConfirmArmed = true; renderProgressView(); return; }
  if (target.closest('#cancelResetBtn')) { resetConfirmArmed = false; renderProgressView(); return; }
  if (target.closest('#confirmResetBtn')) {
    appState = resetAllProgress(appState);
    resetConfirmArmed = false;
    updateHeaderStats();
    renderProgressView();
    return;
  }
}

function handleDelegatedChange(e) {
  const t = e.target;
  if (!t) return;
  if (t.id === 'sightKeySelect') { sightState.keyId = t.value; nextSightQuestion(); }
  else if (t.id === 'progBpmSelect') { progState.bpm = Number(t.value); }
  else if (t.id === 'timbreSelect') {
    appState.prefs.timbre = t.value;
    saveProgress(appState);
    syncAudioAndPianoPrefs();
    audio.playNote(60, { duration: 0.8 });
  } else if (t.id === 'prefAutoAdvance') {
    appState.prefs.autoAdvance = t.checked;
    saveProgress(appState);
  } else if (t.id === 'prefSoundCues') {
    appState.prefs.soundCues = t.checked;
    saveProgress(appState);
    syncAudioAndPianoPrefs();
  } else if (t.id === 'prefPianoLabels') {
    appState.prefs.showPianoLabels = t.checked;
    saveProgress(appState);
    syncAudioAndPianoPrefs();
  } else if (t.id === 'prefFocusWeak') {
    appState.prefs.focusWeak = t.checked;
    saveProgress(appState);
  }
}

function initApp() {
  if (appInitialized) return;
  appInitialized = true;
  const root = $('app') || document;
  root.addEventListener('click', handleDelegatedClick);
  root.addEventListener('change', handleDelegatedChange);
  root.addEventListener('input', (e) => {
    if (e.target?.id === 'volumeSlider') {
      appState.prefs.volume = Number(e.target.value) / 100;
      saveProgress(appState);
      syncAudioAndPianoPrefs();
    }
  });
  document.addEventListener('click', (e) => {
    const pop = $('settingsPopover'), toggleBtn = $('settingsToggleBtn');
    if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target) && !toggleBtn?.contains(e.target)) {
      pop.classList.add('hidden');
      toggleBtn?.setAttribute('aria-expanded', 'false');
    }
  });
  try {
    piano = new PianoKeyboard($('pianoContainer'), {
      baseOctave: 4,
      showLabels: appState.prefs.showPianoLabels,
      onNotePlay: (midi) => {
        if (activeTab === 'sight') evaluateSightAnswer(midi, false);
        audio.playNote(midi, { duration: 0.95 });
      },
      onMidiStatus: (connected, name) => {
        const badge = $('midiBadge');
        if (!badge) return;
        badge.classList.toggle('hidden', !connected);
        badge.classList.toggle('inline-flex', connected);
        if (connected) badge.title = `MIDI Connected: ${name || 'Device'}`;
      }
    });
  } catch (_) {}
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'Space' && tag !== 'BUTTON') {
      if (activeTab === 'ear') { e.preventDefault(); playEarPrompt(); }
      else if (activeTab === 'chords') { e.preventDefault(); playChordPrompt(); }
      else if (activeTab === 'progressions') { e.preventDefault(); playProgressionPrompt(false); }
    } else if (e.code === 'Enter' && tag !== 'BUTTON') {
      if (activeTab === 'ear' && earState.answered) { e.preventDefault(); nextEarQuestion(true); }
      else if (activeTab === 'chords' && chordState.answered) { e.preventDefault(); nextChordQuestion(chordState.promptMode !== 'sight'); }
      else if (activeTab === 'progressions' && progState.answered) { e.preventDefault(); nextProgressionQuestion(true); }
    } else if (/^Digit[1-9]$/.test(e.code)) {
      const idx = Number(e.code.replace('Digit', '')) - 1;
      if (activeTab === 'ear' && !earState.answered) $('view-ear')?.querySelectorAll('[data-ear-choice]')[idx]?.click();
      else if (activeTab === 'chords' && !chordState.answered && !chordState.inversions) $('view-chords')?.querySelectorAll('[data-chord-quality]')[idx]?.click();
    }
  });
  try {
    syncAudioAndPianoPrefs();
    updateHeaderStats();
    switchTab('sight');
  } catch (_) {}
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
}
