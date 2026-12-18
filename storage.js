const STORAGE_KEY = 'cadence_music_trainer_v1';

let memoryStore = null;

export function createEmptyModule() {
  return {
    attempts: 0,
    correct: 0,
    currentStreak: 0,
    bestStreak: 0,
    bestRushScore: 0,
    items: {},
    confusions: {}
  };
}

export function createInitialState() {
  return {
    version: 1,
    prefs: {
      timbre: 'piano',
      volume: 0.78,
      soundCues: true,
      autoAdvance: true,
      showHints: false,
      showPianoLabels: true,
      focusWeak: false
    },
    modules: {
      sight: createEmptyModule(),
      ear: createEmptyModule(),
      chords: createEmptyModule(),
      progressions: createEmptyModule()
    },
    recent: []
  };
}

export function loadProgress() {
  const base = createInitialState();
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return mergeState(base, parsed);
    }
  } catch (_) {
    if (memoryStore) return mergeState(base, memoryStore);
  }
  return base;
}

export function mergeState(base, parsed) {
  if (!parsed || typeof parsed !== 'object') return base;
  return {
    ...base,
    prefs: { ...base.prefs, ...(parsed.prefs || {}) },
    modules: {
      sight: { ...createEmptyModule(), ...(parsed.modules?.sight || {}) },
      ear: { ...createEmptyModule(), ...(parsed.modules?.ear || {}) },
      chords: { ...createEmptyModule(), ...(parsed.modules?.chords || {}) },
      progressions: { ...createEmptyModule(), ...(parsed.modules?.progressions || {}) }
    },
    recent: Array.isArray(parsed.recent) ? parsed.recent.slice(0, 20) : []
  };
}

export function saveProgress(state) {
  memoryStore = state;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch (_) {}
}

export function resetAllProgress(state) {
  const fresh = createInitialState();
  fresh.prefs = { ...fresh.prefs, ...(state?.prefs || {}) };
  saveProgress(fresh);
  return fresh;
}

export function recordResult(state, {
  moduleId,
  itemKey,
  expectedLabel,
  guessedLabel,
  correct,
  rushScore = null
}) {
  const mod = state.modules[moduleId];
  if (!mod) return state;

  mod.attempts += 1;
  if (correct) {
    mod.correct += 1;
    mod.currentStreak += 1;
    if (mod.currentStreak > mod.bestStreak) mod.bestStreak = mod.currentStreak;
  } else {
    mod.currentStreak = 0;
  }
  if (rushScore !== null && rushScore > mod.bestRushScore) {
    mod.bestRushScore = rushScore;
  }
  if (itemKey) {
    const prev = mod.items[itemKey] || {
      attempts: 0,
      correct: 0,
      lastMissedAt: 0,
      label: expectedLabel
    };
    mod.items[itemKey] = {
      attempts: prev.attempts + 1,
      correct: prev.correct + (correct ? 1 : 0),
      lastMissedAt: correct ? prev.lastMissedAt : Date.now(),
      label: expectedLabel || prev.label || itemKey
    };
  }
  if (!correct && expectedLabel && guessedLabel && expectedLabel !== guessedLabel) {
    if (!mod.confusions[expectedLabel]) mod.confusions[expectedLabel] = {};
    mod.confusions[expectedLabel][guessedLabel] =
      (mod.confusions[expectedLabel][guessedLabel] || 0) + 1;
  }

  state.recent.unshift({
    ts: Date.now(),
    moduleId,
    expectedLabel: expectedLabel || itemKey || '',
    guessedLabel: guessedLabel || '',
    correct: Boolean(correct)
  });
  if (state.recent.length > 20) state.recent.length = 20;

  saveProgress(state);
  return state;
}

export function computeItemWeight(itemStats, focusWeak = false) {
  if (!itemStats || itemStats.attempts === 0) return focusWeak ? 1.4 : 1.25;
  const acc = itemStats.correct / itemStats.attempts;
  const missRate = 1 - acc;
  const recencyBoost = itemStats.lastMissedAt && Date.now() - itemStats.lastMissedAt < 3600 * 1000 ? 0.6 : 0;
  const base = 0.55 + missRate * (focusWeak ? 4.2 : 2.2) + recencyBoost;
  return Math.max(0.25, base);
}

export function pickWeighted(items, getKey, moduleStats, focusWeak = false) {
  if (!items || !items.length) return null;
  const itemsMap = moduleStats?.items || {};
  const weights = items.map((item) => computeItemWeight(itemsMap[getKey(item)], focusWeak));
  const total = weights.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function getOverallSummary(state) {
  const mods = Object.entries(state.modules);
  let totalAttempts = 0;
  let totalCorrect = 0;
  let bestStreak = 0;
  let activeStreak = 0;
  for (const [, m] of mods) {
    totalAttempts += m.attempts;
    totalCorrect += m.correct;
    if (m.bestStreak > bestStreak) bestStreak = m.bestStreak;
    if (m.currentStreak > activeStreak) activeStreak = m.currentStreak;
  }
  const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  return { totalAttempts, totalCorrect, accuracy, bestStreak, activeStreak };
}

export function getWeakSpots(state, limit = 6) {
  const spots = [];
  for (const [moduleId, mod] of Object.entries(state.modules)) {
    for (const [key, stat] of Object.entries(mod.items || {})) {
      if (stat.attempts < 1) continue;
      const acc = Math.round((stat.correct / stat.attempts) * 100);
      const misses = stat.attempts - stat.correct;
      if (misses > 0 || acc < 85) {
        spots.push({
          moduleId,
          key,
          label: stat.label || key,
          attempts: stat.attempts,
          correct: stat.correct,
          accuracy: acc,
          misses,
          score: (100 - acc) + misses * 8
        });
      }
    }
  }
  spots.sort((a, b) => b.score - a.score);
  return spots.slice(0, limit);
}

export function getTopConfusions(state, limit = 5) {
  const list = [];
  for (const [moduleId, mod] of Object.entries(state.modules)) {
    for (const [expected, guesses] of Object.entries(mod.confusions || {})) {
      for (const [guessed, count] of Object.entries(guesses)) {
        list.push({ moduleId, expected, guessed, count });
      }
    }
  }
  list.sort((a, b) => b.count - a.count);
  return list.slice(0, limit);
}
