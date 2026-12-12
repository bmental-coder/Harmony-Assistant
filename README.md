# Harmony Assistant v2.3

Open index.html in a modern browser after extracting the entire project. No build, account or external libraries required. Run node test.js , node routing.test.js and node drills.test.js for the theory, voicing and MIDI regression suite.

## Try it

1. Play the starter I–V–vi–IV progression. Choose a different key to transpose it.
2. Select a palette chord to audition it. Choose beats and inversion, then Add chord to append. Auto picks a nearby closed voicing using the preceding chord.
3. Select a progression tile to edit that occurrence. Choose a new chord or voicing and click Replace. Arrows reorder it. Clear and edits can be undone.
4. Toggle Sevenths to change the palette. Existing steps retain their own quality. The extra major-key palette offers borrowed iv, V7/V and V7/vi with fixed qualities. Remove these before changing modes.
5. Save song downloads editable JSON. Open restores it. Export MIDI writes a single-track standard MIDI file using the current tempo and voicings. Browser autosave depends on local storage availability. Keep JSON backups.

Space toggles playback when focus is outside controls. Ctrl/Cmd+Z undoes and Shift reverses it. Maximum 512 steps per section. The melodic minor scale uses its ascending form.

## MIDI input

For Web MIDI, run python -m http.server 8000 --bind 127.0.0.1 from this directory, open http://localhost:8000 in Chrome or Edge, then choose Connect MIDI and allow access. Only the selected input is monitored. Keyboard audio is off by default. C3–B5 light up orange. The computer synth monitor has fixed decay. Practice evaluates incoming attacks locally without saving performances. Live MIDI output is optional.

## Design

- theory.js handles spelling, chord construction and greedy voice leading.
- sound.js contains the Web Audio synth and MIDI encoder.
- script.js handles the interface, song state, undo and storage.

Playback uses browser timers. Keep the tab active. Use exported MIDI for precise DAW sequencing. Changing modes reinterprets degrees in the target scale. Wheel outlines match exact spellings.

## Arranging and practicing in v2.1

- Select a section to edit it. Rename it, set 1–8 repeats, move it earlier or later, or duplicate it for independent variations. Use up to 32 sections. Whole song and Current section both honor repeats. MIDI export always flattens the full arrangement. Older single-section v2 files open as Verse. New saves use schema 3 and require v2.1 or later.
- Suggestions rank root motion, dominant resolutions and shared tones. Select a step to explore what could follow it. Click a suggestion to hear it, then Insert after. Add chord always appends to the active section.
- Nashville labels use the parallel major scale as the reference in every mode. For example, in C minor, E-flat major is ♭3. A minus denotes minor and raised ⁷ indicates a seventh. The labels describe chord roots and qualities, independent of inversion.
- Connect MIDI, select a range, then choose Practice MIDI. After four clicks, play each chord once at the start of its duration. Practice runs one pass even with Loop enabled. Let it finish for the report.
- Accuracy counts correct pitch classes divided by expected pitch classes plus extra pitches and out-of-window attacks. The window is ±45% of a beat capped at 250 ms. Octave duplicates within the window count once. Timing shows the first correct note relative to the scheduled onset. Inversions, sustain, note length and velocity are not graded. Input latency is not compensated. Keep the tab in the foreground.

## Audio & MIDI in 2.2

Click Connect MIDI and select your input. When playing a keyboard with its own speakers, keep Keyboard monitoring Off. Highlights and practice scoring still work. To play demonstrations through the same instrument, select its MIDI output, set Chords & piano to MIDI output, then press Test chord. Start with channel 1 and Keep device voice, which sends no program changes. The instrument's MIDI receive voice can differ from its local keyboard voice. Other instrument choices send standard program numbers without bank selection. Reverting to Keep device voice does not restore a previous patch.

The practice metronome can use the computer synth, MIDI output or silence independently. MIDI thru forwards played notes on the chosen channel, without pedals or controllers. Avoid routing the output back to the input. Dynamic velocity follows incoming attacks. Fixed uses velocity 86. Level scales new attacks and does not change hardware master volume. Stop all app notes releases notes tracked by this page.

Routing preferences are separate from songs and saved locally when available. Connect MIDI again after reloading. If a selected output is missing, external playback stays silent until the output is available or you choose the computer synth.

## Practice Studio in 2.3

Connect MIDI first, leave monitoring off for a locally sounding keyboard, then open Practice Studio. Choose C, Block triads, Right and Follow me. Press Start and hold C4 E4 G4 together. Release the chord and play D4 F4 A4. Follow me requires the exact set of MIDI notes, including octave. You can also latch notes with the on-screen keys. Stop before changing settings. The original progression practice remains available in the main editor.

- The twelve major keys offer a one-octave scale, block triads or sevenths, broken triads, up/down arpeggios, first and second triad inversions, and a full scale on each degree. For individual scales, major chords use major, minor chords use natural minor and diminished uses Locrian. Read accidentals relative to the parent key signature.
- Both hands mirror the pattern one octave apart for scales and two for chord exercises. The instrument reports pitch, not which hand played it. Follow the octave numbers shown above the staff. Left and right are assigned to bass and treble respectively.
- Each target lasts one quarter note in 4/4. Timed mode counts four beats, then scores exact attacks within 46% of a beat on either side. Green indicates within 100 ms or 20% of a beat, whichever is smaller. Amber marks wider deviations. Pitch score counts hits divided by targets plus extras. Timing is separate. There is no pedal, sustain-length or latency grading.
- Choose fifths, fourths or chromatic order to continue after a perfect pitch run, up to 12 keys. Stop cancels automatic continuation. Single key returns directly to measure one after each pass until Stop. Timed mode counts in once and keeps the beat across passes. Follow me waits for the opening notes again. Next key advances by fifths in Single key.
- drills.js generates events and grades them. staff.js draws the limited exercise notation directly as SVG. practice.js manages the keyboard and cursor. No external notation library, downloaded fonts or third-party practice code are bundled. This renderer does not import sheet music.

### Free Play

Connect MIDI and open Practice Studio. Before Start and after Stop, the 88-key piano shows pressed notes in mint and teal with their octave names. The staff previews the exercise. Free Play does not score, advance the exercise or change keyboard monitoring. Highlights follow physical key releases, independent of the sustain pedal.
