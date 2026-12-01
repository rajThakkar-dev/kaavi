const { test } = require('node:test');
const assert = require('node:assert/strict');

test('silence never triggers beats, pulses follow the input and respect cooldown', async () => {
  const { BeatDetector } = await import('../renderer/music.js');
  const detector = new BeatDetector();
  const silence = new Float32Array(2048);
  const quietSpectrum = new Uint8Array(1024);
  for (let time = 0; time < 1000; time += 40) {
    assert.equal(detector.sample(silence, quietSpectrum, time).beat, false);
  }
  const waveform = new Float32Array(2048).fill(0.15);
  const pulse = new Uint8Array(1024).fill(200);
  assert.equal(detector.sample(waveform, pulse, 1100).beat, true);
  detector.sample(waveform, quietSpectrum, 1140);
  assert.equal(detector.sample(waveform, pulse, 1180).beat, false);
  detector.sample(waveform, quietSpectrum, 1380);
  assert.equal(detector.sample(waveform, pulse, 1500).beat, true);
});

test('steady sustained audio does not invent a recurring beat', async () => {
  const { BeatDetector } = await import('../renderer/music.js');
  const detector = new BeatDetector();
  const waveform = new Float32Array(2048).fill(0.1);
  const spectrum = new Uint8Array(1024).fill(150);
  for (let time = 0; time < 3000; time += 40) {
    assert.equal(detector.sample(waveform, spectrum, time).beat, false);
  }
});
