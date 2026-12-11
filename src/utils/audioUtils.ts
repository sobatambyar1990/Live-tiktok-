export interface VisemeShape {
  open: number;
  width: number;
}

export function charToViseme(ch: string): VisemeShape {
  switch (ch.toLowerCase()) {
    case 'a':
      return { open: 0.96, width: 1.06 };
    case 'e':
      return { open: 0.64, width: 1.14 };
    case 'i':
      return { open: 0.44, width: 1.18 };
    case 'o':
      return { open: 0.84, width: 0.68 };
    case 'u':
      return { open: 0.58, width: 0.6 };
    case 'm':
    case 'b':
    case 'p':
      return { open: 0.04, width: 0.92 };
    case 'f':
    case 'v':
      return { open: 0.22, width: 0.96 };
    default:
      return { open: 0.38, width: 0.96 };
  }
}

/**
 * Encodes Float32 PCM samples at given sampleRate into a 16-bit mono WAV Blob.
 */
export function encodeWavBlob(samples: Float32Array, sampleRate = 16000): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function float32ToInt16Bytes(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(samples.length * 2);
  const out = new Int16Array(buffer);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return new Uint8Array(buffer);
}

export function downsampleFloat32(
  input: Float32Array,
  inputRate: number,
  targetRate = 16000
): Float32Array {
  if (inputRate === targetRate) return input;
  const ratio = inputRate / targetRate;
  const length = Math.round(input.length / ratio);
  const result = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j += 1) {
      sum += input[j];
      count += 1;
    }
    result[i] = count > 0 ? sum / count : 0;
  }
  return result;
}

export class WindowsMicRecorder {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private chunks: Float32Array[] = [];
  private sampleRate = 16000;

  async start(
    onRms: (rms: number) => void,
    onPcmChunk?: (pcmBytes: Uint8Array<ArrayBuffer>) => void
  ): Promise<void> {
    this.stop();
    this.chunks = [];
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    this.ctx = new AudioContext();
    this.sampleRate = this.ctx.sampleRate;
    this.source = this.ctx.createMediaStreamSource(this.stream);
    this.processor = this.ctx.createScriptProcessor(2048, 1, 1);

    this.processor.onaudioprocess = (event) => {
      const channel = event.inputBuffer.getChannelData(0);
      let sq = 0;
      for (let i = 0; i < channel.length; i += 1) {
        sq += channel[i] * channel[i];
      }
      const rms = Math.min(1, Math.sqrt(sq / channel.length) * 3.5);
      onRms(rms);

      const copy = new Float32Array(channel.length);
      copy.set(channel);
      this.chunks.push(copy);

      if (onPcmChunk) {
        const down = downsampleFloat32(copy, this.sampleRate, 16000);
        onPcmChunk(float32ToInt16Bytes(down));
      }
    };

    this.source.connect(this.processor);
    this.processor.connect(this.ctx.destination);
  }

  stop(): Blob | null {
    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    const totalLen = this.chunks.reduce((acc, c) => acc + c.length, 0);
    const rate = this.sampleRate;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    if (totalLen === 0) return null;

    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of this.chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    const down = downsampleFloat32(merged, rate, 16000);
    this.chunks = [];
    return encodeWavBlob(down, 16000);
  }
}
