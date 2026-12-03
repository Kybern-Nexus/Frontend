// Original deterministic scratch score, no third-party samples. Listening review required.
export function makeSoundtrack(duration = 18, sampleRate = 48000) {
  const n = Math.floor(duration * sampleRate);
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36);
  wav.writeUInt32LE(n * 2, 40);
  const beat = 60 / 100;
  const tau = Math.PI * 2;
  const notes = [130.81, 164.81, 196, 220, 146.83, 174.61, 196, 164.81];
  let seed = 9137;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const pulse = t % beat;
    const half = (t + beat / 2) % beat;
    const b = Math.floor(t / beat);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const high = noise - last;
    last = noise;
    const kick = .22 * Math.exp(-pulse * 23) * Math.sin(tau * (49 * pulse + 4 * (1 - Math.exp(-pulse * 30))));
    const shaker = .028 * high * Math.exp(-half * 55);
    const bass = .075 * Math.sin(tau * notes[Math.floor(b / 2) % notes.length] * .5 * pulse) * Math.exp(-pulse * 6);
    const tick = (t + .15) % (beat / 2);
    const tone = notes[Math.floor((t + .15) / (beat / 2)) % notes.length] * 2;
    const pluck = .065 * (Math.sin(tau * tone * tick) + .18 * Math.sin(tau * tone * 2 * tick)) *
      Math.exp(-tick * 11) * Math.min(1, tick * 500);
    const fade = Math.min(1, t / .4, (duration - t) / .8);
    const value = Math.max(-1, Math.min(1, (kick + shaker + bass + pluck) * fade));
    wav.writeInt16LE(Math.round(value * 32767), 44 + i * 2);
  }
  return wav;
}
