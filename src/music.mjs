export const letters = 'CDEFGAB';
const naturalPitches = [0, 2, 4, 5, 7, 9, 11];
const modes = {
  major: [0, 2, 4, 5, 7, 9, 11, 12, 14],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12, 14],
  dominant: [0, 2, 4, 5, 7, 9, 10, 12, 14],
};
const blackPitches = new Set([1, 3, 6, 8, 10]);
const sharpNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const flatNames = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const minMidi = 36;
export const maxMidi = 96;
export const layouts = ['degrees', 'piano', 'chords'];
export const pianoKeys = 'ZSXDCVGBHNJMQ2W3ER5T6Y7UI';
export const qualities = {
  major: { name: 'Maggiore', suffix: '', intervals: [0, 4, 7], scale: 'major' },
  minor: { name: 'Minore', suffix: 'm', intervals: [0, 3, 7], scale: 'dorian' },
  seventh: { name: 'Settima di dominante', suffix: '7', intervals: [0, 4, 7, 10], scale: 'dominant' },
};

export function chordNotes(root, quality) {
  return qualities[quality].intervals.map(interval => root + interval);
}

export function pianoStart(state) {
  return 60 + state.shift * 12;
}

const accidental = amount => amount < 0 ? '♭'.repeat(-amount) : '♯'.repeat(amount);
export const isBlack = midi => blackPitches.has(midi % 12);
export const tonicName = state => state.letter + accidental(state.accidental);

export function tonicMidi(state) {
  return 60 + naturalPitches[letters.indexOf(state.letter)] + state.accidental + 12 * state.shift;
}

export function fitRegister(state) {
  const root = tonicMidi(state);
  const lowestShift = Math.ceil((minMidi + 6 - root) / 12);
  const highestShift = Math.floor((maxMidi - 15 - root) / 12);
  state.shift += Math.max(lowestShift, Math.min(0, highestShift));
}

export function scaleNotes(state) {
  const start = letters.indexOf(state.letter);
  const root = tonicMidi(state);
  const naturalRoot = root - state.accidental;
  const mode = state.layout === 'chords' ? qualities[state.quality].scale : state.mode;
  return modes[mode].map((interval, index) => {
    const letterIndex = (start + index) % 7;
    const diatonicOctave = Math.floor((start + index) / 7);
    const natural = naturalRoot - naturalPitches[start] + naturalPitches[letterIndex] + 12 * diatonicOctave;
    return {
      midi: root + interval,
      name: letters[letterIndex] + accidental(root + interval - natural),
      degree: accidental(interval - modes.major[index]) + (index + 1),
      pad: index + 1,
    };
  });
}

export function keyboardNotes(state, width = 0) {
  const scale = scaleNotes(state);
  const root = scale[0].midi;
  // Keep the ninth and its sharp visible even in the smallest window.
  const radius = 15 + Math.max(0, Math.floor((width - 620) / 80));
  const span = Math.min(maxMidi - minMidi, 2 * radius);
  let first = Math.max(minMidi, Math.min(root - radius, maxMidi - span));
  let last = first + span;
  if (state.layout === 'piano') {
    last = Math.max(last, pianoStart(state) + pianoKeys.length - 1);
  }
  if (isBlack(first) && first > minMidi) first--;
  if (isBlack(last) && last < maxMidi) last++;

  const useFlats = state.accidental < 0 ||
    (state.accidental === 0 && scale.some(note => note.name.includes('♭')));
  const chromatic = useFlats ? flatNames : sharpNames;
  const chord = state.layout === 'chords';
  const chordPitches = chord ? new Set(chordNotes(root, state.quality)) : null;
  const scaleByPitch = new Map(scale.map(note => [note.midi, note]));
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const midi = first + index;
    const mapped = scaleByPitch.get(midi);
    const related = scale.find(note => note.midi % 12 === midi % 12);
    const offset = midi - pianoStart(state);
    const shortcut = state.layout === 'piano' ? pianoKeys[offset] :
      chord && offset >= 0 && offset < 12 && !isBlack(midi) ? sharpNames[midi % 12] : '';
    const name = related?.name ?? chromatic[midi % 12];
    return {
      midi, name, rootName: name.length > 2 ? chromatic[midi % 12] : name,
      pad: mapped?.pad, degree: mapped?.degree, shortcut,
      tonic: midi === root,
      highlighted: chord ? chordPitches.has(midi) : Boolean(related),
    };
  });
}
