// Sleep-mode noise bed: infinite, non-repeating coloured noise for the Sleep arc.
//
// White noise (xorshift32) → spectral-slope filter → 12 dB/oct high-pass → 12 dB/oct low-pass.
// - Slope: a cascade of first-order pole/zero pairs, three per decade. A pair spanning a ratio z/p
//   inside a pole spacing D averages 20·log10(z/p)/log10(D) dB/decade, so z/p is chosen for the
//   requested dB/octave (the method behind Kellet's pink filter, generalised to any slope).
// - Level: the processor computes its own K-weighted loudness (ITU-R BS.1770) from the filter
//   response and scales to the requested LUFS, so every colour and band lands on target exactly.
// - Stereo (headphones only): L = m + k·s, R = m − k·s with s an independent bed above 250 Hz;
//   k = 0.285 gives an interaural correlation of ~0.85 above 250 Hz and mono below 200 Hz.
// No allocation in process(); stops for good after a 'stop' message.

const K_SHELF = { b: [1.53512485958697, -2.69169618940638, 1.19839281085285], a: [-1.69065929318241, 0.73248077421585] };
const K_HIGHPASS = { b: [1, -2, 1], a: [-1.99004745483398, 0.99007225036621] };
const SIDE_K = 0.285;

function biquadCoefs(type, f, sr) {
  const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * Math.SQRT1_2);
  const a0 = 1 + alpha;
  const b =
    type === 'lowpass'
      ? [(1 - cos) / 2 / a0, (1 - cos) / a0, (1 - cos) / 2 / a0]
      : [(1 + cos) / 2 / a0, -(1 + cos) / a0, (1 + cos) / 2 / a0];
  return { b, a: [(-2 * cos) / a0, (1 - alpha) / a0] };
}

/** First-order sections (b0, b1, a1) approximating a power slope of `slopeDb` dB/octave. */
function slopeSections(slopeDb, sr) {
  const spacing = Math.pow(10, 1 / 3);
  const ratio = Math.pow(10, (slopeDb / (20 * Math.log10(2))) / 3);
  const sections = [];
  for (let p = 15; p < 16000; p *= spacing) {
    const z = p * ratio;
    // Bilinear transform with pre-warping: s = cot(πf/sr)·(1−z⁻¹)/(1+z⁻¹) per corner.
    const a = 1 / Math.tan((Math.PI * Math.min(z, sr * 0.49)) / sr);
    const c = 1 / Math.tan((Math.PI * Math.min(p, sr * 0.49)) / sr);
    sections.push([(1 + a) / (1 + c), (1 - a) / (1 + c), (1 - c) / (1 + c)]);
  }
  return sections;
}

/** |H(e^jw)|² of a biquad or first-order section. */
function biquadPower(c, w) {
  const re = (k) => Math.cos(k * w);
  const im = (k) => -Math.sin(k * w);
  const nr = c.b[0] + c.b[1] * re(1) + c.b[2] * re(2);
  const ni = c.b[1] * im(1) + c.b[2] * im(2);
  const dr = 1 + c.a[0] * re(1) + c.a[1] * re(2);
  const di = c.a[0] * im(1) + c.a[1] * im(2);
  return (nr * nr + ni * ni) / (dr * dr + di * di);
}

function sectionPower(s, w) {
  const nr = s[0] + s[1] * Math.cos(w);
  const ni = -s[1] * Math.sin(w);
  const dr = 1 + s[2] * Math.cos(w);
  const di = -s[2] * Math.sin(w);
  return (nr * nr + ni * ni) / (dr * dr + di * di);
}

class Chain {
  constructor(sections, biquads) {
    this.sections = sections;
    this.sx = new Float64Array(sections.length);
    this.sy = new Float64Array(sections.length);
    this.biquads = biquads;
    this.bs = new Float64Array(biquads.length * 4);
  }

  process(x) {
    let v = x;
    const n = this.sections.length;
    for (let i = 0; i < n; i += 1) {
      const s = this.sections[i];
      const y = s[0] * v + s[1] * this.sx[i] - s[2] * this.sy[i];
      this.sx[i] = v;
      this.sy[i] = y;
      v = y;
    }
    for (let i = 0; i < this.biquads.length; i += 1) {
      const c = this.biquads[i];
      const o = i * 4;
      const y = c.b[0] * v + c.b[1] * this.bs[o] + c.b[2] * this.bs[o + 1] - c.a[0] * this.bs[o + 2] - c.a[1] * this.bs[o + 3];
      this.bs[o + 1] = this.bs[o];
      this.bs[o] = v;
      this.bs[o + 3] = this.bs[o + 2];
      this.bs[o + 2] = y;
      v = y;
    }
    return v;
  }

  /** Mean K-weighted output power for unit-variance white input. */
  kPower() {
    const n = 32768;
    let sum = 0;
    for (let i = 1; i < n; i += 1) {
      const w = (Math.PI * i) / n;
      let p = biquadPower(K_SHELF, w) * biquadPower(K_HIGHPASS, w);
      for (const s of this.sections) p *= sectionPower(s, w);
      for (const c of this.biquads) p *= biquadPower(c, w);
      sum += p;
    }
    return sum / n;
  }
}

class SleepNoiseProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const o = (options && options.processorOptions) || {};
    const sr = sampleRate;
    const slope = slopeSections(o.slopeDb ?? 4, sr);
    const band = [biquadCoefs('highpass', o.hpHz ?? 90, sr), biquadCoefs('lowpass', o.lpHz ?? 3800, sr)];
    this.mid = new Chain(slope, band);
    this.stereo = Boolean(o.stereo);
    this.side = this.stereo
      ? new Chain(slopeSections(o.slopeDb ?? 4, sr), [...band, biquadCoefs('highpass', 250, sr), biquadCoefs('highpass', 250, sr)])
      : null;
    // White noise uniform in [-1, 1): variance 1/3. Loudness counts both channels (BS.1770 sums them).
    let power = (2 * this.mid.kPower()) / 3;
    if (this.side) power += (2 * SIDE_K * SIDE_K * this.side.kPower()) / 3;
    const lufsAtUnity = -0.691 + 10 * Math.log10(power);
    this.gain = Math.pow(10, ((o.lufs ?? -26) - lufsAtUnity) / 20);
    this.seedA = (o.seed ?? 0x9e3779b9) >>> 0 || 1;
    this.seedB = (this.seedA ^ 0x5bd1e995) >>> 0 || 1;
    this.alive = true;
    this.port.onmessage = (e) => {
      if (e.data && e.data.type === 'stop') this.alive = false;
    };
    // Settle the filters so the first output block is already steady noise.
    for (let i = 0; i < Math.round(sr * 0.5); i += 1) {
      this.mid.process(this.whiteA());
      if (this.side) this.side.process(this.whiteB());
    }
  }

  whiteA() {
    let x = this.seedA;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seedA = x >>> 0;
    return this.seedA / 2147483648 - 1;
  }

  whiteB() {
    let x = this.seedB;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seedB = x >>> 0;
    return this.seedB / 2147483648 - 1;
  }

  process(_inputs, outputs) {
    if (!this.alive) return false;
    const out = outputs[0];
    if (!out || out.length === 0) return true;
    const l = out[0];
    const r = out.length > 1 ? out[1] : null;
    const g = this.gain;
    for (let i = 0; i < l.length; i += 1) {
      const m = this.mid.process(this.whiteA()) * g;
      if (this.side) {
        const s = this.side.process(this.whiteB()) * g * SIDE_K;
        l[i] = m + s;
        if (r) r[i] = m - s;
      } else {
        l[i] = m;
        if (r) r[i] = m;
      }
    }
    return true;
  }
}

registerProcessor('sonoscape-sleep-noise', SleepNoiseProcessor);
