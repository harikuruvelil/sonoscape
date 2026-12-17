// Real-time AudioWorkletProcessor running the exact Rust `focus-engine` compiled to WebAssembly.
// Zero external imports, zero SharedArrayBuffer requirement, zero per-frame JS allocations.

class SonoscapeWorkletProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.wasm = null;
    this.ready = false;
    this.worlds = new Map();
    this.outLPtr = 0;
    this.outRPtr = 0;
    this.outCap = 0;
    this.cachedMemBuf = null;
    this.viewL = null;
    this.viewR = null;
    this.viewLen = 0;
    this.telemetryCounter = 0;
    this.telemetryCheckCounter = 0;
    this.lastTelemetryLo = -1;
    this.lastTelemetryHi = -1;
    this.port.onmessage = (event) => {
      void this.handleMessage(event.data);
    };
  }

  readError() {
    if (!this.wasm) return 'WASM not initialized';
    const ptr = this.wasm.wasm_last_error_ptr();
    const len = this.wasm.wasm_last_error_len();
    if (!ptr || !len) return 'Unknown WASM engine error';
    const bytes = new Uint8Array(this.wasm.memory.buffer, ptr, len);
    let out = '';
    for (let i = 0; i < bytes.length; i += 1) out += String.fromCharCode(bytes[i]);
    return out;
  }

  ensureOutBuffers(frames) {
    if (frames <= this.outCap && this.outLPtr && this.outRPtr) return;
    if (this.outLPtr) this.wasm.wasm_dealloc_f32(this.outLPtr, this.outCap);
    if (this.outRPtr) this.wasm.wasm_dealloc_f32(this.outRPtr, this.outCap);
    this.outCap = Math.max(frames, 256);
    this.outLPtr = this.wasm.wasm_alloc_f32(this.outCap);
    this.outRPtr = this.wasm.wasm_alloc_f32(this.outCap);
  }

  async handleMessage(msg) {
    try {
      if (msg.type === 'init_wasm') {
        const result = await WebAssembly.instantiate(msg.wasmBytes, {});
        this.wasm = result.instance.exports;
        this.ensureOutBuffers(256);
        this.ready = true;
        this.port.postMessage({ type: 'wasm_ready', reqId: msg.reqId });
        return;
      }

      if (!this.ready || !this.wasm) {
        if (msg.reqId !== undefined) {
          this.port.postMessage({ type: 'error', reqId: msg.reqId, error: 'Engine not initialized' });
        }
        return;
      }

      switch (msg.type) {
        case 'load_world': {
          const { worldKey, metaBytes, stems, reqId } = msg;
          const mPtr = this.wasm.wasm_alloc(metaBytes.byteLength);
          new Uint8Array(this.wasm.memory.buffer, mPtr, metaBytes.byteLength).set(metaBytes);
          const builder = this.wasm.world_builder_new(mPtr, metaBytes.byteLength);
          this.wasm.wasm_dealloc(mPtr, metaBytes.byteLength);
          if (!builder) {
            throw new Error(this.readError());
          }
          for (const stem of stems) {
            const n = stem.left.length;
            const lPtr = this.wasm.wasm_alloc_f32(n);
            const rPtr = this.wasm.wasm_alloc_f32(n);
            new Float32Array(this.wasm.memory.buffer, lPtr, n).set(stem.left);
            new Float32Array(this.wasm.memory.buffer, rPtr, n).set(stem.right);
            const rc = this.wasm.world_builder_set_stem_pcm(
              builder,
              stem.stemIndex,
              stem.variantIndex,
              lPtr,
              rPtr,
              n,
            );
            this.wasm.wasm_dealloc_f32(lPtr, n);
            this.wasm.wasm_dealloc_f32(rPtr, n);
            if (rc !== 0) {
              throw new Error(this.readError());
            }
          }
          const worldId = this.wasm.world_builder_finish(builder);
          if (!worldId) {
            throw new Error(this.readError());
          }
          this.worlds.set(worldKey, worldId);
          this.port.postMessage({ type: 'world_loaded', reqId, worldKey, worldId });
          break;
        }
        case 'unload_world': {
          const id = this.worlds.get(msg.worldKey);
          if (id) {
            this.wasm.world_unload(id);
            this.worlds.delete(msg.worldKey);
          }
          break;
        }
        case 'init_engine': {
          const workId = this.worlds.get(msg.workKey);
          const breakId = this.worlds.get(msg.breakKey);
          if (!workId || !breakId) {
            throw new Error(`Missing loaded worlds (${msg.workKey}, ${msg.breakKey})`);
          }
          const rc = this.wasm.engine_init(workId, breakId, msg.seedLo >>> 0, msg.seedHi >>> 0, sampleRate >>> 0);
          if (rc !== 0) throw new Error(this.readError());
          this.port.postMessage({ type: 'ok', reqId: msg.reqId });
          break;
        }
        case 'swap_work': {
          const workId = this.worlds.get(msg.workKey);
          if (!workId) throw new Error(`Work world not loaded: ${msg.workKey}`);
          const rc = this.wasm.engine_swap_work(workId, msg.seedLo >>> 0, msg.seedHi >>> 0);
          if (rc !== 0) throw new Error(this.readError());
          if (msg.reqId !== undefined) this.port.postMessage({ type: 'ok', reqId: msg.reqId });
          break;
        }
        case 'start_work':
          this.wasm.engine_start_work(msg.lengthSeconds >>> 0);
          this.telemetryCounter = 0;
          this.telemetryCheckCounter = 0;
          this.lastTelemetryLo = -1;
          this.lastTelemetryHi = -1;
          break;
        case 'set_work_length':
          this.wasm.engine_set_work_length(msg.lengthSeconds >>> 0);
          break;
        case 'start_adaptive_work':
          this.wasm.engine_start_adaptive_work();
          this.telemetryCounter = 0;
          this.telemetryCheckCounter = 0;
          this.lastTelemetryLo = -1;
          this.lastTelemetryHi = -1;
          break;
        case 'start_break':
          this.wasm.engine_start_break(msg.adaptive ? 1 : 0, msg.silent ? 1 : 0, msg.durationSeconds >>> 0);
          this.telemetryCounter = 0;
          this.telemetryCheckCounter = 0;
          this.lastTelemetryLo = -1;
          this.lastTelemetryHi = -1;
          break;
        case 'set_break_silent':
          this.wasm.engine_set_break_silent(msg.silent ? 1 : 0);
          break;
        case 'stop':
          this.wasm.engine_stop();
          break;
        case 'set_transport':
          this.wasm.engine_set_transport(msg.code >>> 0);
          break;
        case 'set_volume':
          this.wasm.engine_set_volume(msg.volume);
          break;
        case 'set_mental_goal':
          this.wasm.engine_set_mental_goal(msg.code >>> 0);
          break;
        case 'set_focus_intensity':
          this.wasm.engine_set_focus_intensity(msg.code >>> 0);
          break;
        case 'set_on_ramp_minutes':
          this.wasm.engine_set_on_ramp_minutes(msg.minutes >>> 0);
          break;
        case 'set_tone_tilt':
          this.wasm.engine_set_tone_tilt(msg.tilt);
          break;
        case 'set_underlay':
          this.wasm.engine_set_underlay(msg.styleCode >>> 0, msg.level);
          break;
        case 'set_speech_shield':
          this.wasm.engine_set_speech_shield(msg.level);
          break;
        case 'set_circadian_evening':
          this.wasm.engine_set_circadian_evening(msg.factor);
          break;
        case 'set_focus_anchor':
          this.wasm.engine_set_focus_anchor(msg.enabled ? 1 : 0);
          break;
        case 'set_anchor_distracted':
          this.wasm.engine_set_anchor_distracted(msg.distracted ? 1 : 0);
          break;
        case 'set_flow_protection':
          this.wasm.engine_set_flow_protection(msg.enabled ? 1 : 0);
          break;
        case 'set_pulse_hz_override':
          this.wasm.engine_set_pulse_hz_override(msg.hz ?? 0);
          break;
        case 'trigger_start_ritual':
          this.wasm.engine_trigger_start_ritual(msg.withExhale ? 1 : 0);
          break;
        case 'cue_return':
          this.wasm.engine_cue_return();
          break;
        case 'start_ear_rest':
          this.wasm.engine_start_ear_rest(msg.bedMode ?? -1);
          break;
        case 'end_ear_rest':
          this.wasm.engine_end_ear_rest();
          break;
        case 'set_adaptive_sound':
          this.wasm.engine_set_adaptive_sound(
            msg.energy,
            msg.extraStems >>> 0,
            msg.changeCode >>> 0,
            msg.levelDb,
          );
          break;
        case 'trigger_mrt':
          this.wasm.engine_trigger_mrt(msg.kind >>> 0, msg.seconds >>> 0);
          break;
        default:
          break;
      }
    } catch (err) {
      this.port.postMessage({
        type: 'error',
        reqId: msg?.reqId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  process(_inputs, outputs) {
    const out = outputs[0];
    if (!out || out.length === 0) return true;
    const chL = out[0];
    const chR = out.length > 1 ? out[1] : null;
    const frames = chL.length;

    if (!this.ready || !this.wasm) {
      chL.fill(0);
      if (chR) chR.fill(0);
      return true;
    }

    this.ensureOutBuffers(frames);
    const rms = this.wasm.engine_render(this.outLPtr, this.outRPtr, frames);
    const mem = this.wasm.memory.buffer;
    if (mem !== this.cachedMemBuf || frames !== this.viewLen || !this.viewL || !this.viewR) {
      this.cachedMemBuf = mem;
      this.viewLen = frames;
      this.viewL = new Float32Array(mem, this.outLPtr, frames);
      this.viewR = new Float32Array(mem, this.outRPtr, frames);
    }
    chL.set(this.viewL);
    if (chR) chR.set(this.viewR);

    this.telemetryCounter += frames;
    this.telemetryCheckCounter += frames;
    if (this.telemetryCheckCounter >= 1024 || this.telemetryCounter >= 16000) {
      this.telemetryCheckCounter = 0;
      const lo = this.wasm.engine_telemetry_lo() >>> 0;
      const hi = this.wasm.engine_telemetry_hi() >>> 0;
      const changed = lo !== this.lastTelemetryLo || hi !== this.lastTelemetryHi;
      if (changed || this.telemetryCounter >= 16000) {
        this.telemetryCounter = 0;
        this.lastTelemetryLo = lo;
        this.lastTelemetryHi = hi;
        this.port.postMessage({ type: 'telemetry', lo, hi, rms });
      }
    }
    return true;
  }
}

registerProcessor('sonoscape-engine', SonoscapeWorkletProcessor);
