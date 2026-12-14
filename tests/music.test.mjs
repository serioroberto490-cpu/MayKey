import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitRegister, keyboardNotes, letters, maxMidi, minMidi, scaleNotes } from '../src/music.mjs';

test('la scala di Sol maggiore ha La come secondo grado e Fa diesis al settimo', () => {
  const scale = scaleNotes({ letter: 'G', accidental: 0, mode: 'major', shift: 0 });
  assert.deepEqual(scale.map(note => note.name), ['G', 'A', 'B', 'C', 'D', 'E', 'F♯', 'G', 'A']);
  assert.deepEqual(scale.map(note => note.pad), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('Sol dorico scrive Si bemolle e Fa come ♭3 e ♭7', () => {
  const scale = scaleNotes({ letter: 'G', accidental: 0, mode: 'dorian', shift: 0 });
  assert.deepEqual(scale.map(note => note.name), ['G', 'A', 'B♭', 'C', 'D', 'E', 'F', 'G', 'A']);
  assert.deepEqual(scale.map(note => note.degree), ['1', '2', '♭3', '4', '5', '6', '♭7', '8', '9']);
});

test('allargando la finestra si espande la tastiera nelle tre modalità', () => {
  for (const layout of ['degrees', 'piano', 'chords']) {
    const state = { letter: 'G', accidental: 0, mode: 'major', layout, quality: 'major', shift: 0 };
    const small = keyboardNotes(state, 620);
    const large = keyboardNotes(state, 1600);
    assert.ok(large.length > small.length && large.at(-1).midi > small.at(-1).midi);
    if (layout === 'piano') {
      const mapped = small.filter(note => note.shortcut);
      assert.equal(mapped[0].shortcut, 'Z');
      assert.equal(mapped[0].midi, 48);
      assert.equal(mapped[12].shortcut, 'Q');
      assert.equal(mapped[24].shortcut, 'I');
      assert.ok(small[0].midi <= 42 && small.at(-1).midi >= 78);
    } else {
      assert.ok(large[0].midi < small[0].midi);
    }
    assert.ok(small[0].midi <= 67 - 6 && small.at(-1).midi >= 67 + 6);
  }
});

test('tutte le toniche, modi e registri coprono anche le note alterate', () => {
  for (const letter of letters) {
    for (const accidental of [-1, 0, 1]) {
      for (const mode of ['major', 'dorian']) {
        for (let shift = -4; shift <= 4; shift++) {
          const state = { letter, accidental, mode, shift };
          fitRegister(state);
          const keys = new Set(keyboardNotes(state).map(note => note.midi));
          const root = scaleNotes(state)[0].midi;
          assert.ok(keys.has(root - 6) && keys.has(root + 6));
          assert.ok(Math.min(...keys) >= minMidi);
          assert.ok(Math.max(...keys) <= maxMidi);
          for (const { midi } of scaleNotes(state)) {
            assert.ok(keys.has(midi - 1) && keys.has(midi) && keys.has(midi + 1));
          }
        }
      }
    }
  }
});

test('la settima di dominante di Mi evidenzia Mi, Sol diesis, Si e Re', () => {
  const state = { letter: 'E', accidental: 0, mode: 'dorian', shift: 0, layout: 'chords', quality: 'seventh' };
  assert.deepEqual(keyboardNotes(state).filter(key => key.highlighted).map(key => key.name),
    ['E', 'G♯', 'B', 'D']);
});
