import { KEY_SIG_POSITIONS, resolveAccidentalForKey } from './theory.js';

const STAFF_STEP = 6; // 12px between staff lines
const TREBLE_TOP_DIATONIC = 38; // F5
const BASS_TOP_DIATONIC = 26;   // A3

export function getStaffY(diatonicIndex, staff, topY) {
  const ref = staff === 'bass' ? BASS_TOP_DIATONIC : TREBLE_TOP_DIATONIC;
  return topY + (ref - diatonicIndex) * STAFF_STEP;
}

export function getLedgerLineDiatonicIndices(diatonicIndex, staff) {
  const lines = [];
  if (staff === 'bass') {
    for (let d = 16; d >= diatonicIndex; d -= 2) lines.push(d);
    for (let d = 28; d <= diatonicIndex; d += 2) lines.push(d);
  } else {
    for (let d = 28; d >= diatonicIndex; d -= 2) lines.push(d);
    for (let d = 40; d <= diatonicIndex; d += 2) lines.push(d);
  }
  return lines;
}

function svgTrebleClef(x, g4Y) {
  return `<g transform="translate(${x}, ${g4Y})" class="cadence-clef" fill="currentColor" stroke="currentColor" aria-hidden="true">
    <circle cx="-4.2" cy="20.5" r="2.7" stroke="none" />
    <path d="M -3.5 20.5 C -1.5 24, 3.8 22.8, 2.6 15.5 L -1.5 -34 C -2 -44.5, 1.2 -49.5, 5 -46.5 C 8.5 -43.5, 7.2 -33.5, 0.8 -23.5 C -6.8 -12.5, -11.5 -3.5, -9.5 4.8 C -7.5 11.8, 1.5 13.2, 7.2 8.5 C 11.5 4.5, 10.5 -5, 3 -7.5 C -2.5 -9, -5.5 -4.2, -3.5 0.6 C -1.8 4.2, 2.8 4, 3.8 0.2" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 4.5 -46.5 C 7 -43.5, 6.2 -35.5, 0.8 -24.5" fill="none" stroke-width="4.2" stroke-linecap="round" />
  </g>`;
}

function svgBassClef(x, f3Y) {
  return `<g transform="translate(${x}, ${f3Y})" class="cadence-clef" fill="currentColor" stroke="currentColor" aria-hidden="true">
    <circle cx="-7.5" cy="0" r="3.4" stroke="none" />
    <path d="M -8 -1 C -9 -8.2, -2.8 -12.5, 2.5 -11.5 C 8 -10.5, 10 -3, 7 5.5 C 4 14, -2 22.5, -10.5 29" fill="none" stroke-width="2.8" stroke-linecap="round" />
    <circle cx="13.5" cy="-6" r="2.2" stroke="none" />
    <circle cx="13.5" cy="6" r="2.2" stroke="none" />
  </g>`;
}

function svgGrandBrace(x, topY, bottomY) {
  const midY = (topY + bottomY) / 2;
  const h = bottomY - topY;
  const c1 = topY + h * 0.16;
  const c2 = midY - h * 0.12;
  const c3 = midY + h * 0.12;
  const c4 = bottomY - h * 0.16;
  return `<g fill="currentColor" stroke="currentColor" aria-hidden="true">
    <path d="M ${x + 1} ${topY} C ${x - 8} ${c1}, ${x - 2} ${c2}, ${x - 10} ${midY} C ${x - 2} ${c3}, ${x - 8} ${c4}, ${x + 1} ${bottomY} C ${x - 5} ${c4}, ${x + 1} ${c3}, ${x - 7.5} ${midY} C ${x + 1} ${c2}, ${x - 5} ${c1}, ${x + 1} ${topY} Z" stroke="none" />
    <line x1="${x + 4}" y1="${topY}" x2="${x + 4}" y2="${bottomY}" stroke-width="1.8" />
  </g>`;
}

function svgAccidental(acc, x, y, color = 'currentColor') {
  if (acc === 1) {
    return `<g transform="translate(${x}, ${y})" stroke="${color}" fill="none" aria-hidden="true">
      <line x1="-2.2" y1="-9" x2="-2.2" y2="9" stroke-width="1.4" stroke-linecap="round" />
      <line x1="2.2" y1="-10" x2="2.2" y2="8" stroke-width="1.4" stroke-linecap="round" />
      <line x1="-5" y1="-2" x2="5" y2="-4.6" stroke-width="2.4" stroke-linecap="butt" />
      <line x1="-5" y1="4.6" x2="5" y2="2" stroke-width="2.4" stroke-linecap="butt" />
    </g>`;
  }
  if (acc === -1) {
    return `<g transform="translate(${x}, ${y})" stroke="${color}" fill="none" aria-hidden="true">
      <line x1="-2.6" y1="-14" x2="-2.6" y2="4.6" stroke-width="1.5" stroke-linecap="round" />
      <path d="M -2.6 -1.5 C 1.4 -4.6, 5.2 -2, 4.2 1.8 C 3.2 4.6, -0.5 5, -2.6 4.5" stroke-width="1.8" stroke-linecap="round" />
    </g>`;
  }
  if (acc === 0) {
    return `<g transform="translate(${x}, ${y})" stroke="${color}" fill="none" aria-hidden="true">
      <line x1="-2.2" y1="-10.5" x2="-2.2" y2="4.2" stroke-width="1.4" stroke-linecap="round" />
      <line x1="2.2" y1="-4.2" x2="2.2" y2="10.5" stroke-width="1.4" stroke-linecap="round" />
      <line x1="-2.2" y1="-2.4" x2="2.2" y2="-4" stroke-width="2.2" />
      <line x1="-2.2" y1="4" x2="2.2" y2="2.4" stroke-width="2.2" />
    </g>`;
  }
  if (acc === -2) {
    return svgAccidental(-1, x - 3.6, y, color) + svgAccidental(-1, x + 2.6, y, color);
  }
  if (acc === 2) {
    return `<g transform="translate(${x}, ${y})" stroke="${color}" fill="${color}" aria-hidden="true">
      <line x1="-4" y1="-4" x2="4" y2="4" stroke-width="1.6" />
      <line x1="-4" y1="4" x2="4" y2="-4" stroke-width="1.6" />
      <rect x="-4.8" y="-4.8" width="2.2" height="2.2" stroke="none" />
      <rect x="2.6" y="-4.8" width="2.2" height="2.2" stroke="none" />
      <rect x="-4.8" y="2.6" width="2.2" height="2.2" stroke="none" />
      <rect x="2.6" y="2.6" width="2.2" height="2.2" stroke="none" />
    </g>`;
  }
  return '';
}

function drawStaffLines(x1, x2, topY) {
  let out = '';
  for (let i = 0; i < 5; i++) {
    const y = topY + i * 12;
    out += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="currentColor" stroke-opacity="0.34" stroke-width="1.15" />`;
  }
  return out;
}

function drawKeySignature(keySig, staff, startX, topY) {
  if (!keySig || (!keySig.sharps && !keySig.flats)) return { svg: '', width: 0 };
  const isSharp = keySig.sharps > 0;
  const count = isSharp ? keySig.sharps : keySig.flats;
  const positions = KEY_SIG_POSITIONS[isSharp ? 'sharp' : 'flat'][staff === 'bass' ? 'bass' : 'treble'];
  let svg = '';
  const stepX = 10.5;
  for (let i = 0; i < count; i++) {
    const y = getStaffY(positions[i], staff, topY);
    svg += svgAccidental(isSharp ? 1 : -1, startX + i * stepX, y);
  }
  return { svg, width: count * stepX + 8 };
}

function getNoteColor(state) {
  if (state === 'correct') return 'var(--success, #15803d)';
  if (state === 'wrong') return 'var(--error, #b91c1c)';
  if (state === 'active') return 'var(--primary, #b45309)';
  if (state === 'muted') return 'var(--muted-foreground, #78716c)';
  return 'var(--foreground, #1c1917)';
}

function drawNoteheadAndLedgers({
  x,
  y,
  diatonicIndex,
  staff,
  topY,
  color,
  hollow = false,
  dx = 0
}) {
  let out = '';
  const ledgers = getLedgerLineDiatonicIndices(diatonicIndex, staff);
  for (const ld of ledgers) {
    const ly = getStaffY(ld, staff, topY);
    out += `<line x1="${x + dx - 11.5}" y1="${ly}" x2="${x + dx + 11.5}" y2="${ly}" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.3" />`;
  }
  if (hollow) {
    out += `<ellipse cx="${x + dx}" cy="${y}" rx="6.6" ry="4.7" transform="rotate(-18 ${x + dx} ${y})" fill="var(--card, #fffdf9)" stroke="${color}" stroke-width="2.1" />`;
  } else {
    out += `<ellipse cx="${x + dx}" cy="${y}" rx="6.6" ry="4.7" transform="rotate(-18 ${x + dx} ${y})" fill="${color}" />`;
  }
  return out;
}

function layoutAccidentalColumns(items) {
  // Sort highest diatonic pitch first
  const sorted = items.slice().sort((a, b) => b.pitch.diatonicIndex - a.pitch.diatonicIndex);
  const cols = [];
  const offsets = new Map();
  for (const item of sorted) {
    let placed = -1;
    for (let c = 0; c < cols.length; c++) {
      if (cols[c] - item.pitch.diatonicIndex >= 5) {
        placed = c;
        cols[c] = item.pitch.diatonicIndex;
        break;
      }
    }
    if (placed === -1) {
      placed = cols.length;
      cols.push(item.pitch.diatonicIndex);
    }
    offsets.set(item, placed * 12);
  }
  return offsets;
}

export function renderMelodyStaff({
  notes = [],
  clef = 'treble',
  keySig = null,
  activeIndex = -1,
  noteStates = [],
  showNoteNames = false,
  noteStyle = 'quarter'
} = {}) {
  const isGrand = clef === 'grand';
  const trebleTop = 44;
  const bassTop = isGrand ? 132 : 44;
  const height = isGrand ? 222 : 136;
  const startX = isGrand ? 24 : 16;
  const clefX = startX + 22;

  const sigTreble = drawKeySignature(keySig, 'treble', clefX + 26, trebleTop);
  const sigBass = isGrand || clef === 'bass'
    ? drawKeySignature(keySig, 'bass', clefX + 26, bassTop)
    : { svg: '', width: 0 };
  const sigWidth = Math.max(sigTreble.width, sigBass.width);

  const firstNoteX = clefX + 34 + sigWidth;
  const count = Math.max(1, notes.length);
  const spacing = count === 1 ? 0 : count <= 4 ? 76 : 56;
  const width = Math.max(320, firstNoteX + (count - 1) * spacing + 56);
  const staffEndX = width - 16;

  let body = '';
  if (isGrand) {
    body += svgGrandBrace(startX, trebleTop, bassTop + 48);
    body += drawStaffLines(startX + 4, staffEndX, trebleTop);
    body += drawStaffLines(startX + 4, staffEndX, bassTop);
    body += svgTrebleClef(clefX, trebleTop + 36);
    body += svgBassClef(clefX, bassTop + 12);
    body += sigTreble.svg + sigBass.svg;
    body += `<line x1="${staffEndX}" y1="${trebleTop}" x2="${staffEndX}" y2="${bassTop + 48}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4" />`;
  } else {
    body += drawStaffLines(startX, staffEndX, trebleTop);
    body += clef === 'bass' ? svgBassClef(clefX, trebleTop + 12) : svgTrebleClef(clefX, trebleTop + 36);
    body += clef === 'bass' ? sigBass.svg : sigTreble.svg;
    body += `<line x1="${startX}" y1="${trebleTop}" x2="${startX}" y2="${trebleTop + 48}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4" />`;
    body += `<line x1="${staffEndX}" y1="${trebleTop}" x2="${staffEndX}" y2="${trebleTop + 48}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4" />`;
  }

  const measureState = {};
  notes.forEach((item, idx) => {
    const pitch = item.pitch || item;
    const staff = item.staff || (isGrand ? (pitch.diatonicIndex >= 28 ? 'treble' : 'bass') : clef);
    const topY = staff === 'bass' && isGrand ? bassTop : trebleTop;
    const x = count === 1 ? Math.max(firstNoteX + 20, Math.round((firstNoteX + staffEndX) / 2) - 12) : firstNoteX + idx * spacing;
    const y = getStaffY(pitch.diatonicIndex, staff, topY);
    const state = noteStates[idx] || (idx === activeIndex ? 'active' : 'default');
    const color = getNoteColor(state);

    if (idx === activeIndex) {
      const boxTop = topY - 16;
      const boxHeight = 80;
      body += `<rect x="${x - 20}" y="${boxTop}" width="40" height="${boxHeight}" rx="8" fill="var(--primary, #b45309)" fill-opacity="0.09" />`;
      body += `<path d="M ${x - 5} ${boxTop + 3} L ${x + 5} ${boxTop + 3} L ${x} ${boxTop + 10} Z" fill="var(--primary, #b45309)" />`;
    }

    const explicitAcc = keySig ? resolveAccidentalForKey(pitch, keySig, measureState) : (pitch.accidental !== 0 ? pitch.accidental : null);
    if (explicitAcc !== null) {
      body += svgAccidental(explicitAcc, x - 16, y, color);
    }

    const hollow = noteStyle === 'whole' || noteStyle === 'half';
    body += drawNoteheadAndLedgers({
      x,
      y,
      diatonicIndex: pitch.diatonicIndex,
      staff,
      topY,
      color,
      hollow
    });

    if (noteStyle !== 'whole') {
      const midDiatonic = staff === 'bass' ? 22 : 34;
      const stemDown = pitch.diatonicIndex >= midDiatonic;
      const stemX = stemDown ? x - 5.9 : x + 5.9;
      const stemY2 = stemDown ? y + 32 : y - 32;
      body += `<line x1="${stemX}" y1="${y}" x2="${stemX}" y2="${stemY2}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" />`;
    }

    if (showNoteNames) {
      const labelY = isGrand ? bassTop + 78 : height - 10;
      body += `<text x="${x}" y="${labelY}" text-anchor="middle" font-size="12" font-weight="600" fill="${color}">${pitch.displayName}</text>`;
    }
  });

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" class="cadence-svg select-none" role="img" aria-label="Music staff notation" style="max-width:${width}px;color:var(--foreground, #1c1917)">${body}</svg>`;
}

function renderStaffCluster(pitches, staff, x, topY, keySig, color, noteStyle = 'whole') {
  if (!pitches.length) return '';
  const sorted = pitches.slice().sort((a, b) => a.diatonicIndex - b.diatonicIndex);
  const midDiatonic = staff === 'bass' ? 22 : 34;
  const avgDiatonic = sorted.reduce((s, p) => s + p.diatonicIndex, 0) / sorted.length;
  const stemDown = avgDiatonic >= midDiatonic;

  // Detect seconds collisions
  const dxMap = new Map();
  let lastOffsetIdx = -99;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].diatonicIndex - sorted[i - 1].diatonicIndex === 1 && lastOffsetIdx !== i - 1) {
      dxMap.set(sorted[i], stemDown ? -11.5 : 11.5);
      lastOffsetIdx = i;
    }
  }

  const measureState = {};
  const accItems = [];
  for (const p of sorted) {
    const acc = keySig ? resolveAccidentalForKey(p, keySig, measureState) : (p.accidental !== 0 ? p.accidental : null);
    if (acc !== null) accItems.push({ pitch: p, acc });
  }
  const accColOffset = layoutAccidentalColumns(accItems);

  let out = '';
  const hollow = noteStyle === 'whole' || noteStyle === 'half';

  for (const item of accItems) {
    const y = getStaffY(item.pitch.diatonicIndex, staff, topY);
    const hasLeftShift = (dxMap.get(item.pitch) || 0) < 0;
    const baseLeft = hasLeftShift ? 27 : 16;
    const ax = x - baseLeft - (accColOffset.get(item) || 0);
    out += svgAccidental(item.acc, ax, y, color);
  }

  for (const p of sorted) {
    const y = getStaffY(p.diatonicIndex, staff, topY);
    const dx = dxMap.get(p) || 0;
    out += drawNoteheadAndLedgers({ x, y, diatonicIndex: p.diatonicIndex, staff, topY, color, hollow, dx });
  }

  if (noteStyle !== 'whole') {
    const lowY = getStaffY(sorted[0].diatonicIndex, staff, topY);
    const highY = getStaffY(sorted[sorted.length - 1].diatonicIndex, staff, topY);
    const stemX = stemDown ? x - 5.9 : x + 5.9;
    const yStart = stemDown ? highY : lowY;
    const yEnd = stemDown ? lowY + 32 : highY - 32;
    out += `<line x1="${stemX}" y1="${yStart}" x2="${stemX}" y2="${yEnd}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" />`;
  }
  return out;
}

export function renderChordStaff({
  pitches = [],
  clef = 'auto',
  keySig = null,
  state = 'default',
  caption = '',
  noteStyle = 'whole'
} = {}) {
  const minMidi = pitches.length ? Math.min(...pitches.map((p) => p.midi)) : 60;
  const maxMidi = pitches.length ? Math.max(...pitches.map((p) => p.midi)) : 72;
  const effectiveClef = clef === 'auto'
    ? (minMidi < 57 && maxMidi >= 62 ? 'grand' : maxMidi < 59 ? 'bass' : 'treble')
    : clef;
  const isGrand = effectiveClef === 'grand';

  const trebleTop = 36;
  const bassTop = isGrand ? 124 : 36;
  const height = isGrand ? (caption ? 216 : 196) : (caption ? 132 : 114);
  const width = 320;
  const startX = isGrand ? 22 : 16;
  const clefX = startX + 22;
  const staffEndX = width - 16;
  const color = getNoteColor(state);

  let body = '';
  if (isGrand) {
    body += svgGrandBrace(startX, trebleTop, bassTop + 48);
    body += drawStaffLines(startX + 4, staffEndX, trebleTop);
    body += drawStaffLines(startX + 4, staffEndX, bassTop);
    body += svgTrebleClef(clefX, trebleTop + 36);
    body += svgBassClef(clefX, bassTop + 12);
    body += `<line x1="${staffEndX}" y1="${trebleTop}" x2="${staffEndX}" y2="${bassTop + 48}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4" />`;
  } else {
    body += drawStaffLines(startX, staffEndX, trebleTop);
    body += effectiveClef === 'bass' ? svgBassClef(clefX, trebleTop + 12) : svgTrebleClef(clefX, trebleTop + 36);
    body += `<line x1="${startX}" y1="${trebleTop}" x2="${startX}" y2="${trebleTop + 48}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4" />`;
    body += `<line x1="${staffEndX}" y1="${trebleTop}" x2="${staffEndX}" y2="${trebleTop + 48}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4" />`;
  }

  const chordX = 185;
  if (isGrand) {
    const bassPitches = pitches.filter((p) => p.diatonicIndex < 28);
    const treblePitches = pitches.filter((p) => p.diatonicIndex >= 28);
    body += renderStaffCluster(treblePitches, 'treble', chordX, trebleTop, keySig, color, noteStyle);
    body += renderStaffCluster(bassPitches, 'bass', chordX, bassTop, keySig, color, noteStyle);
  } else {
    body += renderStaffCluster(pitches, effectiveClef, chordX, trebleTop, keySig, color, noteStyle);
  }

  if (caption) {
    body += `<text x="${chordX}" y="${height - 10}" text-anchor="middle" font-size="13" font-weight="600" fill="${color}">${caption}</text>`;
  }

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" class="cadence-svg select-none" role="img" aria-label="Chord staff notation" style="max-width:${width}px;color:var(--foreground, #1c1917)">${body}</svg>`;
}

export function renderProgressionStaff({
  voicedChords = [],
  keySig = null,
  activeIndex = -1
} = {}) {
  const trebleTop = 34;
  const bassTop = 122;
  const height = 224;
  const startX = 22;
  const clefX = startX + 22;

  const sigTreble = drawKeySignature(keySig, 'treble', clefX + 26, trebleTop);
  const sigBass = drawKeySignature(keySig, 'bass', clefX + 26, bassTop);
  const sigWidth = Math.max(sigTreble.width, sigBass.width);
  const firstX = clefX + 54 + sigWidth;
  const stepX = 112;
  const count = Math.max(1, voicedChords.length);
  const width = Math.max(460, firstX + (count - 1) * stepX + 64);
  const staffEndX = width - 16;

  let body = '';
  body += svgGrandBrace(startX, trebleTop, bassTop + 48);
  body += drawStaffLines(startX + 4, staffEndX, trebleTop);
  body += drawStaffLines(startX + 4, staffEndX, bassTop);
  body += svgTrebleClef(clefX, trebleTop + 36);
  body += svgBassClef(clefX, bassTop + 12);
  body += sigTreble.svg + sigBass.svg;
  body += `<line x1="${staffEndX}" y1="${trebleTop}" x2="${staffEndX}" y2="${bassTop + 48}" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.6" />`;

  voicedChords.forEach((chord, idx) => {
    const x = firstX + idx * stepX;
    const isActive = idx === activeIndex;
    const color = isActive ? 'var(--primary, #b45309)' : 'var(--foreground, #1c1917)';

    if (isActive) {
      body += `<rect x="${x - 36}" y="${trebleTop - 12}" width="72" height="${bassTop + 62 - (trebleTop - 12)}" rx="8" fill="var(--primary, #b45309)" fill-opacity="0.08" />`;
    }
    if (idx > 0) {
      const barX = x - stepX / 2;
      body += `<line x1="${barX}" y1="${trebleTop}" x2="${barX}" y2="${bassTop + 48}" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.1" />`;
    }

    const bassList = chord.bassPitch ? [chord.bassPitch] : [];
    const upperList = chord.upperPitches || [];
    body += renderStaffCluster(upperList, 'treble', x, trebleTop, keySig, color, 'half');
    body += renderStaffCluster(bassList, 'bass', x, bassTop, keySig, color, 'half');

    body += `<text x="${x}" y="${bassTop + 76}" text-anchor="middle" font-size="13" font-weight="700" fill="${color}">${chord.token}</text>`;
    body += `<text x="${x}" y="${bassTop + 94}" text-anchor="middle" font-size="12" font-weight="500" fill="var(--muted-foreground, #78716c)">${chord.symbol}</text>`;
  });

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" class="cadence-svg select-none" role="img" aria-label="Chord progression grand staff" style="max-width:${width}px;color:var(--foreground, #1c1917)">${body}</svg>`;
}
