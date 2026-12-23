import { BassHits } from './bass.js';
class BassProcessor extends AudioWorkletProcessor {
  constructor() { super(); this.d = new BassHits(sampleRate); this.mono = new Float32Array(128); this.c = 0; this.port.onmessage = () => this.d.reset(); }
  process([input]) {
    const n = input.length; if (!n) return true;
    const L = input[0], R = input[1] || L, m = this.mono;
    for (let i = 0; i < m.length; i++) m[i] = (L[i] + R[i]) * .5;
    this.d.process(m, (_t, s) => this.port.postMessage({ hit: s }));
    if (++this.c % 6 === 0) this.port.postMessage({ level: this.d.level });
    return true;
  }
}
registerProcessor('bass-hits', BassProcessor);
