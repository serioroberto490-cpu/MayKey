export class Piano {
  constructor() {
    this.context = new AudioContext({ latencyHint: 'interactive' });
    const master = this.context.createGain();
    master.gain.value = 0.72;
    const limiter = this.context.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    master.connect(limiter).connect(this.context.destination);
    this.output = master;
    this.samples = [];
  }

  async load() {
    const response = await fetch('/piano/bank.json');
    if (!response.ok) throw new Error('Manifest dei campioni mancante');
    const bank = await response.json();
    // The computer keyboard sends no velocity. Use the same medium layer for every note.
    const layer = bank.samples.filter(sample => sample.layer === 8);
    if (!layer.length) throw new Error('Layer del pianoforte mancante');
    this.samples = await Promise.all(layer.map(async sample => {
      const file = await fetch(`/piano/${sample.file}`);
      if (!file.ok) throw new Error(`Campione mancante: ${sample.file}`);
      const buffer = await this.context.decodeAudioData(await file.arrayBuffer());
      return { ...sample, buffer };
    }));
    for (let midi = bank.min_midi; midi <= bank.max_midi; midi++) {
      if (!this.samples.some(sample => Math.abs(sample.anchor_midi - midi) <= bank.max_transposition_semitones)) {
        throw new Error(`Campione senza copertura: ${midi}`);
      }
    }
  }

  note(midi, startAt = this.context.currentTime) {
    if (this.context.state !== 'running') {
      this.context.resume().catch(error => console.error(error));
    }
    const sample = this.samples.reduce((closest, candidate) =>
      Math.abs(candidate.anchor_midi - midi) < Math.abs(closest.anchor_midi - midi)
        ? candidate : closest);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = sample.buffer;
    const tune = pitch => {
      source.playbackRate.value = 2 ** ((pitch - sample.anchor_midi + sample.tune_cents / 100) / 12);
    };
    tune(midi);
    source.connect(gain).connect(this.output);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(startAt);
    const release = (fast = false) => {
      const now = this.context.currentTime;
      gain.gain.setTargetAtTime(0, now, fast ? 0.002 : 0.045);
      source.stop(now + (fast ? 0.012 : 0.28));
    };
    return { tune, release };
  }
}
