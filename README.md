# Harmony Assistant v2

Open index.html in a modern browser after extracting the entire project. No build, account or external libraries required. Run node test.js for the theory, voicing and MIDI regression suite.

## Try it

1. Play the starter I–V–vi–IV progression. Choose a different key to transpose it.
2. Select a palette chord to audition it. Choose beats and inversion, then Add chord to append. Auto picks a nearby closed voicing using the preceding chord.
3. Select a progression tile to edit that occurrence. Choose a new chord or voicing and click Replace. Arrows reorder it. Clear and edits can be undone.
4. Toggle Sevenths to change the palette. Existing steps retain their own quality. The extra major-key palette offers borrowed iv, V7/V and V7/vi with fixed qualities. Remove these before changing modes.
5. Save song downloads editable JSON. Open restores it. Export MIDI writes a single-track standard MIDI file using the current tempo and voicings. Browser autosave depends on local storage availability. Keep JSON backups.

Space toggles playback when focus is outside controls. Ctrl/Cmd+Z undoes and Shift reverses it. Maximum 512 steps. The melodic minor scale uses its ascending form.

## MIDI input

For Web MIDI, run python -m http.server 8000 --bind 127.0.0.1 from this directory, open http://localhost:8000 in Chrome or Edge, then choose Connect MIDI and allow access. Connected inputs trigger synthesized notes. C3–B5 light up orange. This is a note monitor with fixed decay. It does not record performances or send live MIDI output.

## Design

- theory.js handles spelling, chord construction and greedy voice leading.
- sound.js contains the Web Audio synth and MIDI encoder.
- script.js handles the interface, song state, undo and storage.

Playback uses browser timers. Keep the tab active. Use exported MIDI for precise DAW sequencing. Changing modes reinterprets degrees in the target scale. Wheel outlines match exact spellings.
