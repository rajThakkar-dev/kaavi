// A short spectral-flux history follows transients instead of a canned tempo.
export class BeatDetector {
  constructor() {
    this.previous = null;
    this.fluxHistory = [];
    this.lastBeat = -Infinity;
    this.noiseFloor = 0.004;
  }

  sample(waveform, spectrum, now, sampleRate = 48000) {
    let sum = 0;
    for (const value of waveform) sum += value * value;
    const rms = Math.sqrt(sum / waveform.length);
    const active = rms > Math.max(0.006, this.noiseFloor * 2.4);
    if (!active) this.noiseFloor += (rms - this.noiseFloor) * 0.025;

    const binHz = sampleRate / (spectrum.length * 2);
    const low = Math.max(1, Math.floor(45 / binHz));
    const high = Math.min(spectrum.length, Math.ceil(2200 / binHz));
    let flux = 0;
    if (this.previous) {
      for (let index = low; index < high; index++) {
        flux += Math.max(0, spectrum[index] - this.previous[index]) / 255;
      }
      flux /= Math.max(1, high - low);
    }
    this.previous = spectrum.slice();
    const mean = this.fluxHistory.reduce((total, value) => total + value, 0) / Math.max(1, this.fluxHistory.length);
    const beat = active && flux > Math.max(0.012, mean * 1.65) && now - this.lastBeat > 240;
    this.fluxHistory.push(flux);
    if (this.fluxHistory.length > 35) this.fluxHistory.shift();
    if (beat) this.lastBeat = now;
    return { active, beat, energy: Math.min(1, rms * 5) };
  }
}

export async function captureSystemAudio() {
  await window.pet.armAudioCapture();
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  stream.getVideoTracks().forEach(track => track.stop());
  return stream;
}

export class MusicMode {
  constructor(pet, physics, settings, capture = captureSystemAudio) {
    Object.assign(this, { pet, physics, settings, capture });
    this.button = document.querySelector('#music-toggle');
    this.status = document.querySelector('#music-status');
    this.generation = 0;
    this.enabled = false;
    this.hidden = false;
    this.motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    this.button.onclick = () => this.enabled || this.starting ? this.stop() : this.start();
    this.motionPreference.addEventListener('change', () => this.refresh());
    this.status.textContent = window.pet.musicSupported ? 'Off · reacts to PC audio' : 'System audio music mode is available on Windows';
    this.button.disabled = !window.pet.musicSupported;
  }

  async start() {
    const generation = ++this.generation;
    this.starting = true;
    this.button.textContent = 'Cancel';
    this.status.textContent = 'Connecting to PC audio…';
    let stream;
    let context;
    try {
      stream = await this.capture();
      if (generation !== this.generation) { stream.getTracks().forEach(track => track.stop()); return; }
      if (!stream.getAudioTracks().length) throw new Error('No system audio track');
      context = new AudioContext();
      await context.resume();
      if (generation !== this.generation) {
        stream.getTracks().forEach(track => track.stop());
        await context.close();
        return;
      }
      this.stream = stream;
      this.context = context;
      this.source = context.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
      this.analyser = context.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.25;
      this.source.connect(this.analyser);
      // No connection to the speakers, so captured audio is never played back.
      this.waveform = new Float32Array(this.analyser.fftSize);
      this.spectrum = new Uint8Array(this.analyser.frequencyBinCount);
      this.detector = new BeatDetector();
      this.enabled = true;
      this.starting = false;
      this.button.textContent = 'Stop';
      this.button.setAttribute('aria-pressed', 'true');
      this.lastSound = -Infinity;
      this.pulse = 0;
      this.phase = 0;
      this.lastTime = performance.now();
      stream.getAudioTracks()[0].addEventListener('ended', () => {
        if (generation === this.generation) this.stop('Audio device disconnected · start again');
      });
      this.loop = setInterval(() => this.tick(), 40);
      this.tick();
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (context && context.state !== 'closed') await context.close();
      if (generation === this.generation) this.stop('Couldn’t capture PC audio · check your audio device and try again');
    }
  }

  tick() {
    if (!this.enabled) return;
    const now = performance.now();
    const elapsed = Math.min(200, now - this.lastTime);
    this.lastTime = now;
    this.analyser.getFloatTimeDomainData(this.waveform);
    this.analyser.getByteFrequencyData(this.spectrum);
    const signal = this.detector.sample(this.waveform, this.spectrum, now, this.context.sampleRate);
    if (signal.active) this.lastSound = now;
    const audible = now - this.lastSound < 1600;
    const blocked = this.pet.quiet || this.hidden;
    const available = this.physics.mode === 'rest' && ['idle', 'sleeping', 'dancing', 'stretching', 'music'].includes(this.pet.state);
    const moving = audible && !blocked && available && !this.motionPreference.matches;
    this.pet.el.classList.toggle('listening', audible && !blocked && available);
    if (moving) {
      if (this.pet.state !== 'music') this.pet.set('music');
      this.pet.el.classList.add('music-active');
      this.phase += elapsed * 0.0025;
      this.pulse *= Math.exp(-elapsed / 160);
      if (signal.beat) this.pulse = 0.35 + signal.energy * 0.65;
      const strength = this.settings.musicIntensity;
      const rotation = Math.sin(this.phase) * (0.6 + signal.energy * 2) * strength;
      const lift = this.pulse * (this.settings.musicBounce ? 10 : 3) * strength;
      this.pet.el.style.setProperty('--music-rotation', `${rotation.toFixed(2)}deg`);
      this.pet.el.style.setProperty('--music-lift', `${(-lift).toFixed(2)}px`);
      this.pet.el.style.setProperty('--music-tail', `${(this.pulse * 17 * strength).toFixed(2)}deg`);
    } else {
      this.clearMotion();
    }
    const text = blocked ? 'Paused during focus / quiet mode' : audible ? 'Vibing to PC audio' : 'Waiting for PC audio…';
    if (this.status.textContent !== text) this.status.textContent = text;
  }

  refresh(settings = this.settings) {
    this.settings = settings;
    if (this.pet.quiet || this.hidden) {
      this.pet.el.classList.remove('listening');
      this.clearMotion();
    }
    if (this.enabled) this.tick();
  }

  clearMotion() {
    this.pulse = 0;
    this.pet.el.classList.remove('music-active');
    for (const name of ['--music-rotation', '--music-lift', '--music-tail']) this.pet.el.style.removeProperty(name);
    if (this.pet.state === 'music') this.pet.set('idle');
  }

  stop(message = 'Off · reacts to PC audio') {
    ++this.generation;
    this.enabled = false;
    this.starting = false;
    clearInterval(this.loop);
    this.stream?.getTracks().forEach(track => track.stop());
    this.source?.disconnect();
    this.analyser?.disconnect();
    this.context?.close().catch(() => {});
    this.stream = this.context = this.source = this.analyser = null;
    this.pet.el.classList.remove('listening');
    this.clearMotion();
    this.button.textContent = 'Start';
    this.button.setAttribute('aria-pressed', 'false');
    this.status.textContent = message;
  }
}
