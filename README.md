# Cadence — Music Skills Training Studio

**Live app:** https://edwinzeng06.github.io/cadence-music-trainer/

Cadence is a 100% client-side, zero-backend music theory and ear training web studio hosted on GitHub Pages.

## Training Modules

- **Sight Reading:** SVG-engraved grand/treble/bass staff notation across multiple keys and rhythmic subdivisions with interactive keyboard, note-button, and Web MIDI input.
- **Ear Training:** Interval, scale, and melodic recognition powered by polyphonic Web Audio synthesis.
- **Chord Identification:** Triad, seventh, and inversion identification by ear and notation.
- **Chord Progressions:** Voice-led harmonic progression drills with Roman numeral analysis and playback.
- **Progress Dashboard:** Adaptive accuracy tracking, streak history, and difficulty insights.

## Architecture & Privacy

- Pure static HTML, CSS, and native ES modules (`index.html`, `styles.css`, `app.js`, `theory.js`, `audio.js`, `notation.js`, `piano.js`, `storage.js`) with an interactive 2-octave on-screen piano and optional Web MIDI support.
- Zero external CDNs, zero trackers, zero servers, and zero billing dependencies.
- All scores and preferences are saved locally in your browser via `localStorage`.
