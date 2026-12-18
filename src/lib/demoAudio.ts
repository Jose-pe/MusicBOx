import { DemoSynthProfile } from '../types/music';

const blobUrlCache = new Map<string, string>();

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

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
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

const PROGRESSIONS: Record<DemoSynthProfile['style'], number[][]> = {
  jazz: [
    [0, 4, 7, 11, 14],
    [2, 5, 9, 12, 16],
    [7, 11, 14, 17, 21],
    [0, 4, 7, 11, 14],
  ],
  rock: [
    [0, 3, 7, 12],
    [8, 12, 15, 20],
    [5, 8, 12, 17],
    [7, 10, 14, 19],
  ],
  ambient: [
    [0, 7, 11, 14],
    [5, 12, 16, 19],
    [9, 12, 16, 23],
    [7, 11, 14, 19],
  ],
  acoustic: [
    [0, 4, 7, 12, 16],
    [9, 12, 16, 21],
    [5, 9, 12, 17],
    [7, 11, 14, 19],
  ],
  synth: [
    [0, 3, 7, 10],
    [5, 8, 12, 15],
    [10, 14, 17, 22],
    [7, 10, 14, 17],
  ],
  bossa: [
    [0, 4, 7, 11],
    [2, 5, 9, 12],
    [7, 11, 14, 16],
    [4, 7, 11, 14],
  ],
};

/**
 * Generates a warm, pleasant musical preview WAV Blob URL for demo tracks
 * so playback, scrubbing, volume, and track transitions work immediately.
 */
export function getDemoTrackUrl(trackId: string, profile: DemoSynthProfile): string {
  const cached = blobUrlCache.get(trackId);
  if (cached) return cached;

  const sampleRate = 22050;
  const durationSec = 28; // smooth 28s musical loopable preview
  const totalSamples = sampleRate * durationSec;
  const buffer = new Float32Array(totalSamples);

  const beatSec = 60 / profile.bpm;
  const barSec = beatSec * 4;
  const chords = PROGRESSIONS[profile.style];
  const root = profile.rootMidi;

  // Precompute simple deterministic melody pattern from seed
  const melodyOffsets = [0, 2, 1, 3, 2, 0, 3, 1].map(
    (n, idx) => (n + profile.seed + idx) % 4
  );

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barSec) % chords.length;
    const barTime = t % barSec;
    const beatTime = t % beatSec;
    const stepIdx = Math.floor(t / (beatSec / 2)) % 8;
    const stepTime = t % (beatSec / 2);

    const chord = chords[barIdx];
    let sample = 0;

    // 1. Warm electric piano / pad chord bed
    const chordEnv =
      Math.min(1, barTime / 0.08) * Math.exp(-barTime * (profile.style === 'ambient' ? 0.35 : 0.75));
    for (let n = 0; n < chord.length; n++) {
      const freq = midiToFreq(root + chord[n]);
      const wave =
        Math.sin(2 * Math.PI * freq * t) * 0.75 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.18;
      sample += (wave * chordEnv) / (chord.length * 2.4);
    }

    // 2. Warm round bass on root note
    const bassFreq = midiToFreq(root - 12 + chord[0]);
    const bassEnv = Math.min(1, beatTime / 0.02) * Math.exp(-beatTime * 3.2);
    sample += Math.sin(2 * Math.PI * bassFreq * t) * 0.24 * bassEnv;

    // 3. Melodic pluck / arpeggio
    const melNote = chord[melodyOffsets[stepIdx] % chord.length] + 12;
    const melFreq = midiToFreq(root + melNote);
    const melDecay = profile.style === 'acoustic' || profile.style === 'bossa' ? 5.5 : 3.8;
    const melEnv = Math.min(1, stepTime / 0.012) * Math.exp(-stepTime * melDecay);
    const harmonic =
      profile.style === 'synth'
        ? Math.sin(2 * Math.PI * melFreq * t) * 0.65 +
          Math.sin(2 * Math.PI * melFreq * 3 * t) * 0.15
        : Math.sin(2 * Math.PI * melFreq * t) * 0.8 +
          Math.sin(2 * Math.PI * melFreq * 2 * t) * 0.12;
    sample += harmonic * 0.16 * melEnv;

    // 4. Subtle soft pulse kick (for groove styles)
    if (profile.style !== 'ambient') {
      const kickEnv = Math.exp(-beatTime * 22);
      const kickPitch = 52 + 80 * Math.exp(-beatTime * 40);
      sample += Math.sin(2 * Math.PI * kickPitch * beatTime) * 0.14 * kickEnv;
    }

    // Gentle fade in & fade out
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, (durationSec - t) / 1.2);
    buffer[i] = Math.tanh(sample * 1.15) * 0.85 * fadeIn * fadeOut;
  }

  const blob = encodeWav(buffer, sampleRate);
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(trackId, url);
  return url;
}
