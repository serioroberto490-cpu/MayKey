import { chordNotes, fitRegister, isBlack, keyboardNotes, layouts, letters, pianoKeys,
  pianoStart, qualities, scaleNotes, tonicMidi, tonicName } from './music.mjs';
import { Piano } from './piano.mjs';

const keyboard = document.querySelector('#keyboard');
const status = document.querySelector('#status');
const credits = document.querySelector('#credits-dialog');
const higher = document.querySelector('#higher');
const lower = document.querySelector('#lower');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const voices = new Map();
const modifiers = new Set();
const keyButtons = new Map();
const state = { letter: 'C', accidental: 0, mode: 'major', shift: 0, layout: 'degrees', quality: 'major' };
const layoutButtons = [...document.querySelectorAll('[data-layout]')];
const qualityButtons = [...document.querySelectorAll('[data-quality]')];
const rootPicker = document.querySelector('#root-picker');
const choir = document.querySelector('.choir');
const choirFile = await fetch('/choir.svg');
const artwork = new DOMParser().parseFromString(await choirFile.text(), 'image/svg+xml');
choir.append(document.importNode(artwork.documentElement, true));
const singers = choir.querySelectorAll('[data-singer]');
const descriptions = {
  degrees: ['Suona la scala con il tastierino.', 'Il vichingo dalla barba rossa ha le tempie rasate e un mantello di pelliccia.'],
  piano: ['Due ottave: parti da Z e prosegui da Q.', 'Super Geco sfoggia una cresta punk.'],
  chords: ['Accordi con A–G, gradi con il tastierino.', 'Il mascherato indossa giacca bianca e camicia viola.'],
};
for (const letter of letters) {
  for (const accidental of [0, 1, -1]) {
    const option = document.createElement('option');
    option.textContent = tonicName({ letter, accidental });
    option.value = `${letter}:${accidental}`;
    rootPicker.append(option);
  }
}
let piano;

try {
  const saved = JSON.parse(localStorage.getItem('maykey.settings'));
  if (saved && [...letters].includes(saved.letter) && [-1, 0, 1].includes(saved.accidental) &&
      ['major', 'dorian'].includes(saved.mode) && Number.isInteger(saved.shift) && Math.abs(saved.shift) <= 4) {
    Object.assign(state, { letter: saved.letter, accidental: saved.accidental, mode: saved.mode, shift: saved.shift });
    if (layouts.includes(saved.layout)) state.layout = saved.layout;
    if (Object.hasOwn(qualities, saved.quality)) state.quality = saved.quality;
    fitRegister(state);
  }
} catch (error) {
  console.warn('Preferenze MayKey non leggibili', error);
}

function refreshActiveKeys() {
  const activePads = new Set([...voices.values()].map(({ pad }) => pad === 9 ? 2 : pad));
  for (const singer of singers) {
    singer.classList.toggle('singing', activePads.has(Number(singer.dataset.singer)));
  }
  const active = new Set([...voices.values()].flatMap(voice => voice.notes));
  document.querySelector('#symbol').textContent = [...voices.values()].map(v => v.symbol).filter(Boolean).join(' · ');
  for (const [midi, button] of keyButtons) {
    button.classList.toggle('key-down', active.has(midi));
  }
}

function drawKeyboard() {
  const notes = keyboardNotes(state, keyboard.clientWidth);
  const whiteCount = notes.filter(note => !isBlack(note.midi)).length;
  const focusedMidi = document.activeElement?.dataset.midi;
  keyButtons.clear();
  let whiteIndex = 0;
  for (const note of notes) {
    const black = isBlack(note.midi);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.midi = note.midi;
    button.dataset.rootName = note.rootName;
    button.classList.add('key', black ? 'black' : 'white');
    button.classList.toggle('in-scale', note.highlighted);
    button.classList.toggle('tonic', note.tonic);
    if (black) {
      button.style.left = `${100 * whiteIndex / whiteCount}%`;
      button.style.width = `${59 / whiteCount}%`;
    } else {
      whiteIndex++;
    }

    const name = document.createElement('span');
    name.className = 'note-name';
    name.textContent = note.name;
    const label = document.createElement('span');
    label.className = 'key-label';
    label.setAttribute('aria-hidden', 'true');
    const showDegree = state.layout !== 'piano' && note.pad;
    if (showDegree) {
      button.dataset.pad = note.pad;
      const degree = document.createElement('span');
      degree.className = 'degree';
      degree.textContent = note.degree;
      const pad = document.createElement('span');
      pad.className = 'pad';
      pad.textContent = `${note.pad}`;
      label.append(degree, pad);
    } else if (note.shortcut) {
      label.textContent = note.shortcut;
    }
    const accessibleName = showDegree ? `${note.name}, grado ${note.degree}, Num ${note.pad}` :
      [note.name, note.shortcut].filter(Boolean).join(', ');
    button.setAttribute('aria-label', accessibleName);
    button.title = accessibleName;
    button.append(name, label);
    keyButtons.set(note.midi, button);
  }
  keyboard.replaceChildren(...keyButtons.values());
  if (focusedMidi) keyButtons.get(Number(focusedMidi))?.focus();
  refreshActiveKeys();
}

function updateSettings() {
  fitRegister(state);
  const chords = state.layout === 'chords';
  const manual = state.layout === 'piano';
  for (const button of layoutButtons) {
    const selected = button.dataset.layout === state.layout;
    button.setAttribute('aria-pressed', String(selected));
    if (selected) document.querySelector('#headline').textContent = button.querySelector('b').textContent;
  }
  const [subtitle, singer] = descriptions[state.layout];
  document.querySelector('#subtitle').textContent = subtitle;
  choir.dataset.scene = state.layout;
  keyboard.dataset.scene = state.layout;
  choir.setAttribute('aria-label', `Otto coristi con spartiti. ${singer}`);
  for (const hint of document.querySelectorAll('[data-hints]')) hint.hidden = hint.dataset.hints !== state.layout;
  document.querySelector('#root-caption').textContent = chords ? 'FONDAMENTALE' : 'TONALITÀ';
  document.querySelector('#tonic').hidden = manual;
  rootPicker.hidden = !manual;
  rootPicker.value = `${state.letter}:${state.accidental}`;
  document.querySelector('#tonic').textContent = chords ? tonicName(state) :
    `${tonicName(state)} ${state.mode === 'major' ? 'maggiore' : 'dorico'}`;
  document.querySelector('#qualities').hidden = !chords;
  modeButtons[0].parentElement.hidden = chords;
  document.querySelector('#quality').textContent = qualities[state.quality].name;
  for (const button of qualityButtons) button.setAttribute('aria-pressed', String(button.dataset.quality === state.quality));
  for (const badge of document.querySelectorAll('[data-mode] kbd')) badge.hidden = manual;
  document.querySelector('#octave').textContent = `Ottava ${4 + state.shift}`;
  for (const button of modeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
  }
  for (const [button, step] of [[lower, -1], [higher, 1]]) {
    const next = { ...state, shift: state.shift + step };
    fitRegister(next);
    button.disabled = next.shift === state.shift;
  }
  drawKeyboard();
  try {
    localStorage.setItem('maykey.settings', JSON.stringify(state));
  } catch (error) {
    console.warn('Preferenze MayKey non salvate', error);
  }
}

function press(id, midi, name, pad) {
  if (!piano || voices.has(id)) return;
  const chord = state.layout === 'chords' && !pad;
  const notes = chord ? chordNotes(midi, state.quality) : [midi];
  const releases = notes.map(note => piano.note(note));
  voices.set(id, { notes, releases, pad, symbol: chord ? name + qualities[state.quality].suffix : '' });
  refreshActiveKeys();
}

function release(id) {
  const voice = voices.get(id);
  if (!voice) return;
  for (const stop of voice.releases) stop();
  voices.delete(id);
  refreshActiveKeys();
}

function releaseAll() {
  for (const id of voices.keys()) release(id);
  modifiers.clear();
}

function changeOctave(step) {
  releaseAll();
  state.shift += step;
  updateSettings();
}

function switchLayout(layout) {
  releaseAll();
  state.layout = layout;
  updateSettings();
}

window.addEventListener('keydown', event => {
  if (credits.open || event.altKey || event.metaKey) return;
  const { code } = event;
  const key = event.key.toUpperCase();
  const onSwitch = layoutButtons.includes(document.activeElement);
  if ((code === 'Tab' && !event.ctrlKey && !event.shiftKey) ||
      (onSwitch && ['ArrowLeft', 'ArrowRight'].includes(code))) {
    event.preventDefault();
    if (event.repeat) return;
    const next = (layouts.indexOf(state.layout) + (code === 'ArrowLeft' ? -1 : 1) + layouts.length) % layouts.length;
    switchLayout(layouts[next]);
    layoutButtons[next].focus();
    return;
  }
  if (code === 'ArrowUp' || code === 'ArrowDown') {
    if (event.target === rootPicker) return;
    event.preventDefault();
    if (!event.repeat) changeOctave(code === 'ArrowUp' ? 1 : -1);
    return;
  }
  if (state.layout === 'piano') {
    const index = key.length === 1 ? pianoKeys.indexOf(key === ',' ? 'Q' : key) : -1;
    if (index >= 0 && !event.ctrlKey && !code.startsWith('Numpad')) {
      event.preventDefault();
      if (!event.repeat) press(code, pianoStart(state) + index);
    }
    return;
  }
  if (code === 'NumpadAdd' || code === 'NumpadSubtract') {
    event.preventDefault();
    modifiers.add(code);
    return;
  }
  const pad = /^Numpad([1-9])$/.exec(code);
  if (pad) {
    event.preventDefault();
    if (!event.repeat) {
      const note = scaleNotes(state)[Number(pad[1]) - 1];
      const alteration = Number(modifiers.has('NumpadAdd')) - Number(modifiers.has('NumpadSubtract'));
      press(code, note.midi + alteration, note.name, note.pad);
    }
    return;
  }

  if (!event.repeat && key.length === 1 && letters.includes(key)) {
    if (event.ctrlKey && event.shiftKey) return;
    event.preventDefault();
    state.letter = key;
    state.accidental = Number(event.shiftKey) - Number(event.ctrlKey);
    updateSettings();
    if (state.layout === 'chords') press(code, tonicMidi(state), tonicName(state));
    return;
  } else if (state.layout === 'chords') {
    if (event.repeat || event.ctrlKey || code.startsWith('Numpad') || !['M', 'N', ','].includes(key)) return;
    event.preventDefault();
    state.quality = key === ',' ? 'seventh' : key === 'M' ? 'minor' : 'major';
  } else if (!event.ctrlKey && !event.shiftKey && !event.repeat && (key === 'N' || key === 'M')) {
    event.preventDefault();
    state.mode = key === 'N' ? 'major' : 'dorian';
  } else {
    return;
  }
  updateSettings();
});

window.addEventListener('keyup', event => {
  modifiers.delete(event.code);
  release(event.code);
});
window.addEventListener('blur', releaseAll);
window.addEventListener('resize', drawKeyboard);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseAll();
});

keyboard.addEventListener('pointerdown', event => {
  const key = event.target.closest('.key');
  if (!key || event.button !== 0) return;
  event.preventDefault();
  keyboard.setPointerCapture(event.pointerId);
  playScreenKey(key, `pointer-${event.pointerId}`);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  keyboard.addEventListener(type, event => release(`pointer-${event.pointerId}`));
}
keyboard.addEventListener('click', event => {
  const key = event.target.closest('.key');
  if (!key || event.detail !== 0) return;
  // Keyboard activation (Space/Enter) and assistive-technology clicks.
  const id = `activation-${key.dataset.midi}`;
  playScreenKey(key, id);
  window.setTimeout(() => release(id), 280);
});

function playScreenKey(key, id) {
  const name = key.dataset.rootName;
  let midi = Number(key.dataset.midi);
  if (state.layout === 'chords') {
    state.letter = name[0];
    state.accidental = name.includes('♯') ? 1 : name.includes('♭') ? -1 : 0;
    state.shift = Math.round((midi - tonicMidi({ ...state, shift: 0 })) / 12);
    updateSettings();
    midi = tonicMidi(state);
  }
  press(id, midi, tonicName(state), state.layout === 'degrees' ? Number(key.dataset.pad) : undefined);
}
for (const button of layoutButtons) {
  button.addEventListener('click', () => switchLayout(button.dataset.layout));
}
for (const button of qualityButtons) {
  button.addEventListener('click', () => {
    state.quality = button.dataset.quality;
    updateSettings();
  });
}
rootPicker.addEventListener('change', () => {
  const [letter, accidental] = rootPicker.value.split(':');
  Object.assign(state, { letter, accidental: Number(accidental) });
  updateSettings();
  rootPicker.blur();
});
for (const button of modeButtons) {
  button.addEventListener('click', () => {
    state.mode = button.dataset.mode;
    updateSettings();
  });
}
higher.addEventListener('click', () => changeOctave(1));
lower.addEventListener('click', () => changeOctave(-1));
document.querySelector('#credits').addEventListener('click', () => {
  releaseAll();
  credits.showModal();
});

updateSettings();
fetch('/version.json')
  .then(response => response.json())
  .then(({ version }) => { document.querySelector('#version').textContent = version; })
  .catch(console.error);

try {
  const instrument = new Piano();
  await instrument.load();
  piano = instrument;
  status.dataset.state = 'ready';
  status.textContent = 'Piano pronto · offline';
} catch (error) {
  status.dataset.state = 'error';
  status.textContent = 'Audio non disponibile';
  console.error(error);
}
