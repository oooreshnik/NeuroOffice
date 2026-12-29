import { Mp3Encoder } from '@breezystack/lamejs';
import type { ExportBitrate, MasteringParams } from '../types';

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

export function makeSaturationCurve(amountPercent: number): Float32Array<ArrayBuffer> {
  const samples = 4096;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const norm = Math.max(0, Math.min(100, amountPercent)) / 100;
  if (norm < 0.01) {
    for (let i = 0; i < samples; i++) {
      curve[i] = (i * 2) / samples - 1;
    }
    return curve;
  }
  const drive = 1 + norm * 3.8;
  const normOut = Math.tanh(drive);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    // Subtle asymmetric tube warmth blend
    const shaped = Math.tanh(x * drive) / normOut;
    curve[i] = x * (1 - norm * 0.55) + shaped * (norm * 0.55);
  }
  return curve;
}

export function createRoomImpulseBuffer(
  ctx: BaseAudioContext,
  durationSec = 1.65,
  decay = 2.8,
): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * durationSec));
  const impulse = ctx.createBuffer(2, length, rate);

  // Deterministic pseudo-random generator for clean, repeatable room tail
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      // Slight pre-delay ramp for cleaner vocal intelligibility
      const attack = i < rate * 0.012 ? i / (rate * 0.012) : 1;
      const noise = rand() * 2 - 1;
      lp = lp * 0.58 + noise * 0.42;
      data[i] = lp * env * attack * 0.65;
    }
  }
  return impulse;
}

export interface MasteringGraph {
  input: AudioNode;
  output: AudioNode;
  lowShelf: BiquadFilterNode;
  midPeak: BiquadFilterNode;
  highShelf: BiquadFilterNode;
  shaper: WaveShaperNode;
  compressor: DynamicsCompressorNode;
  dryGain: GainNode;
  wetGain: GainNode;
  convolver: ConvolverNode;
  outputGain: GainNode;
}

export function buildMasteringGraph(
  ctx: BaseAudioContext,
  impulse: AudioBuffer,
): MasteringGraph {
  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 140;

  const midPeak = ctx.createBiquadFilter();
  midPeak.type = 'peaking';
  midPeak.frequency.value = 1800;
  midPeak.Q.value = 1.1;

  const highShelf = ctx.createBiquadFilter();
  highShelf.type = 'highshelf';
  highShelf.frequency.value = 6500;

  const shaper = ctx.createWaveShaper();
  shaper.oversample = '2x';

  const compressor = ctx.createDynamicsCompressor();
  compressor.knee.value = 18;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.16;

  const dryGain = ctx.createGain();
  const wetGain = ctx.createGain();
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;

  const outputGain = ctx.createGain();

  lowShelf.connect(midPeak);
  midPeak.connect(highShelf);
  highShelf.connect(shaper);
  shaper.connect(compressor);

  compressor.connect(dryGain);
  compressor.connect(convolver);
  convolver.connect(wetGain);

  dryGain.connect(outputGain);
  wetGain.connect(outputGain);

  return {
    input: lowShelf,
    output: outputGain,
    lowShelf,
    midPeak,
    highShelf,
    shaper,
    compressor,
    dryGain,
    wetGain,
    convolver,
    outputGain,
  };
}

export function applyMasteringParams(
  graph: MasteringGraph,
  params: MasteringParams,
  bypass: boolean,
  currentTime: number,
  immediate = false,
): void {
  const setParam = (p: AudioParam, value: number) => {
    if (immediate) {
      p.setValueAtTime(value, currentTime);
    } else {
      p.setTargetAtTime(value, currentTime, 0.025);
    }
  };

  if (bypass) {
    setParam(graph.lowShelf.gain, 0);
    setParam(graph.midPeak.gain, 0);
    setParam(graph.highShelf.gain, 0);
    graph.shaper.curve = makeSaturationCurve(0);
    setParam(graph.compressor.threshold, 0);
    setParam(graph.compressor.ratio, 1);
    setParam(graph.dryGain.gain, 1);
    setParam(graph.wetGain.gain, 0);
    setParam(graph.outputGain.gain, 1);
    return;
  }

  setParam(graph.lowShelf.gain, params.lowGain);
  setParam(graph.midPeak.gain, params.midGain);
  setParam(graph.highShelf.gain, params.highGain);

  graph.shaper.curve = makeSaturationCurve(params.warmth);

  const compNorm = Math.max(0, Math.min(100, params.compression)) / 100;
  setParam(graph.compressor.threshold, -6 - compNorm * 28);
  setParam(graph.compressor.ratio, 1 + compNorm * 7);

  const roomWet = (Math.max(0, Math.min(100, params.room)) / 100) * 0.55;
  setParam(graph.dryGain.gain, 1 - roomWet * 0.35);
  setParam(graph.wetGain.gain, roomWet);

  // Subtle makeup gain compensating compression
  const makeupDb = compNorm * 2.2;
  setParam(graph.outputGain.gain, dbToGain(params.outputGain + makeupDb));
}

export function extractWaveformPeaks(buffer: AudioBuffer, bars = 136): number[] {
  const ch0 = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(ch0.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = Math.min(ch0.length, start + blockSize);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(ch0[j]);
      if (abs > peak) peak = abs;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return peaks.map((p) => Math.max(0.06, Math.min(1, p / maxPeak)));
}

export function computeEqCurveDb(freq: number, params: MasteringParams): number {
  // Smooth shelf + peaking approximation matching BiquadFilterNode geometry for SVG plot
  const logF = Math.log10(freq);
  const lowWeight = 1 / (1 + Math.exp((logF - Math.log10(140)) * 3.8));
  const highWeight = 1 / (1 + Math.exp(-(logF - Math.log10(6500)) * 3.8));
  const midDist = (logF - Math.log10(1800)) / 0.42;
  const midWeight = Math.exp(-midDist * midDist * 1.4);
  const total = params.lowGain * lowWeight + params.midGain * midWeight + params.highGain * highWeight;
  return Math.max(-13, Math.min(13, total));
}

export async function decodeWavBlob(blob: Blob): Promise<AudioBuffer> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    return await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function renderMasteredBuffer(
  wavBlob: Blob,
  params: MasteringParams,
): Promise<AudioBuffer> {
  const decoded = await decodeWavBlob(wavBlob);
  const speed = Math.max(0.65, Math.min(1.65, params.speed));
  const detuneCents = params.pitch * 100;
  const rateFactor = speed * Math.pow(2, detuneCents / 1200);
  const tailSec = params.room > 2 ? 1.4 : 0.15;
  const outLength = Math.max(1, Math.ceil((decoded.duration / rateFactor + tailSec) * decoded.sampleRate));

  const offline = new OfflineAudioContext(
    Math.min(2, Math.max(1, params.room > 1 ? 2 : decoded.numberOfChannels)),
    outLength,
    decoded.sampleRate,
  );

  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.playbackRate.value = speed;
  source.detune.value = detuneCents;

  const impulse = createRoomImpulseBuffer(offline);
  const graph = buildMasteringGraph(offline, impulse);
  applyMasteringParams(graph, params, false, 0, true);

  source.connect(graph.input);
  graph.output.connect(offline.destination);
  source.start(0);

  return offline.startRendering();
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const numFrames = buffer.length;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function floatToInt16(data: Float32Array): Int16Array {
  const out = new Int16Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

export function audioBufferToMp3Blob(buffer: AudioBuffer, bitrate: ExportBitrate = 192): Blob {
  const channels = buffer.numberOfChannels >= 2 ? 2 : 1;
  const encoder = new Mp3Encoder(channels, buffer.sampleRate, bitrate);
  const left = floatToInt16(buffer.getChannelData(0));
  const right = channels === 2 ? floatToInt16(buffer.getChannelData(1)) : undefined;

  const blockSize = 1152;
  const parts: Uint8Array[] = [];

  for (let i = 0; i < left.length; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const rightChunk = right ? right.subarray(i, i + blockSize) : undefined;
    const encoded = encoder.encodeBuffer(leftChunk, rightChunk);
    if (encoded.length > 0) {
      parts.push(new Uint8Array(encoded));
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    parts.push(new Uint8Array(flushed));
  }

  return new Blob(parts as BlobPart[], { type: 'audio/mpeg' });
}

export async function exportTrackAudio(
  wavBlob: Blob,
  params: MasteringParams,
  options: { format: 'mp3' | 'wav'; mastered: boolean; bitrate?: ExportBitrate },
): Promise<Blob> {
  if (options.format === 'wav' && !options.mastered) {
    return wavBlob;
  }
  const buffer = options.mastered
    ? await renderMasteredBuffer(wavBlob, params)
    : await decodeWavBlob(wavBlob);

  if (options.format === 'wav') {
    return audioBufferToWavBlob(buffer);
  }
  return audioBufferToMp3Blob(buffer, options.bitrate ?? 192);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function sanitizeFilename(name: string): string {
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\-_]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || 'tembr-audio';
}

export function formatTimecode(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

export function formatDateRu(ts: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}
