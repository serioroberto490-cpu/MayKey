const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { app } = require('electron');

app.disableHardwareAcceleration();

async function checkDesktop() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'maykey-test-'));
  app.setPath('userData', profile);
  const window = await require('../src/main.cjs').ready;
  const contents = window.webContents;
  const run = script => contents.executeJavaScript(script, true);

  const waitForPiano = () => run(`new Promise((resolve, reject) => {
    const status = document.querySelector('#status');
    const timer = setInterval(() => {
      if (!status.dataset.state) return;
      clearInterval(timer);
      if (status.dataset.state === 'ready') resolve();
      else reject(new Error(status.textContent));
    }, 40);
  })`);
  await waitForPiano();
  assert.deepEqual(await run(`[
    document.querySelector('#tonic').textContent,
    document.querySelector('#version').textContent,
    document.querySelectorAll('.choir [data-singer]').length === 8,
    document.querySelector('.key.black').getBoundingClientRect().width > 0
  ]`), ['C maggiore', require('../package.json').version, true, true]);

  assert.deepEqual(await run(`(() => {
    const visibleNoses = () => [...document.querySelectorAll('use[href="#nose"]')]
      .filter(el => getComputedStyle(el).display !== 'none').length;
    const before = visibleNoses();
    document.querySelector('#clown').click();
    return [before, visibleNoses()];
  })()`), [0, 8]);
  assert.deepEqual(await run(`(() => {
    // Observe real buffer starts/stops while forwarding them to Web Audio.
    const proto = AudioBufferSourceNode.prototype;
    const running = new Set();
    const start = proto.start, stop = proto.stop;
    proto.start = function(...args) { start.apply(this, args); running.add(this); };
    proto.stop = function(...args) { stop.apply(this, args); running.delete(this); };
    const pad = (type, n) => window.dispatchEvent(new KeyboardEvent(type, {code:'Numpad'+n, key:String(n)}));
    const singing = () => [...document.querySelectorAll('.singing')].map(el => +el.dataset.singer).sort();
    const costume = () => [...document.querySelectorAll('.costume')].find(el => getComputedStyle(el).display !== 'none').classList[1];
    const initial = [singing(), costume()];
    pad('keydown', 2);
    pad('keydown', 9);
    pad('keyup', 2);
    const ninth = [singing(), document.querySelector('.key-down').dataset.midi];
    pad('keyup', 9);
    for (let n=1; n<=9; n++) pad('keydown', n);
    const all = [singing(), running.size, [...document.querySelectorAll('.key-down')].map(el => +el.dataset.midi)];
    for (const n of [2,4,5,7,8,9]) pad('keyup', n);
    const held = [singing(), running.size];
    const switchTo = layout => document.querySelector('[data-layout="'+layout+'"]').click();
    switchTo('piano');
    const manual = [singing(), costume()];
    switchTo('chords');
    const chords = costume();
    switchTo('degrees');
    delete proto.start;
    delete proto.stop;
    return [initial, ninth, all, held, manual, chords, singing(), running.size];
  })()`), [[[], 'degrees'], [[2], '74'], [[1,2,3,4,5,6,7,8],9,[60,62,64,65,67,69,71,72,74]],
    [[1,3,6],3], [[], 'piano'], 'chords', [], 0]);
  const results = await run(`(async () => {
    const key = (type, code, char, modifiers = {}) => window.dispatchEvent(
      new KeyboardEvent(type, { code, key: char, cancelable: true, ...modifiers })
    );
    const active = () => [...document.querySelectorAll('.key-down')].map(button => Number(button.dataset.midi));
    key('keydown', 'KeyG', 'g');
    key('keydown', 'Numpad2', '2');
    const major = active();
    key('keyup', 'Numpad2', '2');
    key('keydown', 'KeyN', 'n');
    key('keydown', 'Numpad3', '3');
    await new Promise(resolve => setTimeout(resolve, 90));
    key('keydown', 'NumpadAdd', '+');
    key('keydown', 'Numpad1', 'End');
    const chord = active();
    key('keyup', 'NumpadAdd', '+');
    key('keydown', 'NumpadSubtract', '-');
    key('keydown', 'Numpad8', '8');
    const altered = active();
    window.dispatchEvent(new Event('blur'));
    const released = active();
    key('keydown', 'KeyD', 'D', { shiftKey: true });
    const sharp = document.querySelector('#tonic').textContent;
    key('keydown', 'KeyD', 'd', { ctrlKey: true });
    const flat = document.querySelector('#tonic').textContent;
    key('keydown', 'KeyM', 'm');
    key('keydown', 'ArrowUp', 'ArrowUp');
    const changed = [document.querySelector('#tonic').textContent, document.querySelector('#octave').textContent];
    return { major, chord, altered, released, sharp, flat, changed };
  })()`);
  assert.deepEqual(results, {
    major: [69], chord: [68, 70], altered: [68, 70, 78], released: [],
    sharp: 'D♯ dorico', flat: 'D♭ dorico', changed: ['D♭ maggiore', 'Ottava 5'],
  });

  const layouts = await run(`(() => {
    const down = (code, key, props = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { code, key, ...props }));
    const up = code => window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    const active = () => [...document.querySelectorAll('.key-down')].map(button => Number(button.dataset.midi));
    const tap = (code, key) => { down(code, key); const notes = active(); up(code); return notes; };
    down('Tab', 'Tab');
    const manual = ['z','s','x','d','c','v','g','b','h','n','j','m',','].map(key =>
      tap(key === ',' ? 'Comma' : 'Key' + key.toUpperCase(), key)[0]);
    const upper = [...'q2w3er5t6y7ui'].map(key =>
      tap(Number(key) ? 'Digit'+key : 'Key'+key.toUpperCase(), key)[0]);
    down('Tab', 'Tab');
    down('ArrowDown', 'ArrowDown');
    down('KeyN', 'n');
    down('KeyM', 'm');
    const major = tap('KeyB', 'b');
    const major7 = tap('Numpad7','7');
    down('KeyN', 'n');
    const minor = [tap('KeyA','a'), tap('KeyD','d')];
    const minor7 = tap('Numpad7','7');
    down('KeyA','a');
    const overMinor = tap('Numpad7','7');
    up('KeyA');
    down('Comma', ',');
    down('KeyE','e');
    const seventh = [active(), document.querySelector('#symbol').textContent];
    up('KeyE');
    const dominant = [tap('Numpad3','3'), tap('Numpad7','7'), tap('Numpad9','9')];
    down('Numpad1', '1');
    down('Tab', 'Tab');
    const released = active();
    down('Tab', 'Tab');
    down('Tab', 'Tab');
    const retained = tap('KeyA','a');
    return { manual, upper, major, major7, minor, minor7, overMinor, dominant, seventh, released, retained };
  })()`);
  assert.deepEqual(layouts, {
    manual: Array.from({ length: 13 }, (_, n) => 48 + n),
    upper: Array.from({ length: 13 }, (_, n) => 60 + n),
    major7: [82], minor7: [72], overMinor: [69,72,76,79], dominant: [[68],[74],[78]],
    major: [71,75,78], minor: [[69,72,76],[62,65,69]],
    seventh: [[64,68,71,74], 'E7'], released: [], retained: [69,73,76,79],
  });
  const gestures = await run(`(() => {
    const down = (code, key = '') => window.dispatchEvent(new KeyboardEvent('keydown', {code, key}));
    const up = code => window.dispatchEvent(new KeyboardEvent('keyup', {code}));
    const active = () => [...document.querySelectorAll('.key-down')].map(button => +button.dataset.midi);
    const select = layout => document.querySelector('[data-layout="'+layout+'"]').click();
    const results = [];
    for (const layout of ['degrees', 'chords']) {
      select(layout);
      down('KeyM', 'm');
      down('KeyE', 'e');
      up('KeyE');
      for (const mod of ['NumpadAdd','NumpadSubtract']) {
        down('Numpad3');
        down(mod);
        up(mod);
        results.push(active());
        up('Numpad3');
        down(mod);
        down('Numpad3');
        results.push(active());
        up('Numpad3');
        up(mod);
      }
    }
    for (const n of [1,3,5]) down('Numpad'+n);
    results.push(active());
    up('Numpad3');
    results.push(active());
    up('Numpad1');
    up('Numpad5');
    down('KeyC','c');
    up('KeyC');
    down('Numpad1');
    down('Numpad3');
    down('KeyE','e');
    down('Numpad5');
    results.push(active(), document.querySelectorAll('.pad-down').length);
    up('KeyE');
    results.push(active());
    for (const n of [1,3,5]) up('Numpad'+n);
    down('Numpad0');
    results.push(active());
    up('Numpad0');
    results.push(active());
    down('Comma', ',');
    down('KeyA','a');
    up('KeyA');
    return results;
  })()`);
  assert.deepEqual(gestures, [
    [69],[69],[67],[67], [69],[69],[67],[67],
    [64,68,71], [64,71], [64,68,71], 3, [64,68,71], [64,68,71], [],
  ]);
  const reloaded = new Promise(resolve => contents.once('did-finish-load', resolve));
  const offsets = await run(`['degrees','piano','chords'].map(layout => {
    document.querySelector('[data-layout="'+layout+'"]').click();
    const keys = [...document.querySelectorAll('.key')].filter(k => k.querySelector('.key-label').textContent);
    const center = element => {
      const {left, right} = element.getBoundingClientRect();
      return (left + right) / 2;
    };
    return (center(keys[0]) + center(keys.at(-1))) / 2 - center(document.querySelector('.keyboard-frame'));
  })`);
  assert.ok(offsets.every(offset => Math.abs(offset) < 2), `Scostamenti in pixel: ${offsets}`);
  window.reload();
  await reloaded;
  await waitForPiano();
  assert.deepEqual(await run(`[document.querySelector('#tonic').textContent,
    document.querySelector('#quality').textContent, document.querySelector('#headline').textContent,
    document.querySelector('#clown').checked]`),
    ['A', 'Settima di dominante', 'Accordi', true]);
  if (process.env.MAYKEY_SCREENSHOT) {
    contents.debugger.attach();
    const target = process.env.MAYKEY_SCREENSHOT;
    for (const scene of target.includes('{scene}') ? ['degrees', 'piano', 'chords'] : ['chords']) {
      await run(`document.querySelector('[data-layout="${scene}"]').click()`);
      if (scene === 'degrees') {
        await run(`for (const n of [1,3,6]) window.dispatchEvent(new KeyboardEvent('keydown', {code:'Numpad'+n, key:String(n)}))`);
      }
      await run(`new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
      const { data } = await contents.debugger.sendCommand('Page.captureScreenshot', { format: 'png' });
      await fs.writeFile(target.replace('{scene}', scene), Buffer.from(data, 'base64'));
    }
    contents.debugger.detach();
  }
  console.log('Interfaccia, caricamento audio, gradi, alterazioni, accordi, ottava e rilascio verificati.');
  app.exit(0);
}

const timeout = setTimeout(() => {
  console.error('Timeout durante la verifica di MayKey.');
  app.exit(1);
}, 25_000);
checkDesktop().catch(error => {
  console.error(error);
  app.exit(1);
}).finally(() => clearTimeout(timeout));
