const MUTE_STORAGE_KEY = 'rdelab.brain-tycoon.sound-muted.v1';
let audioContext = null;
let mutePreferenceLoaded = false;
let muted = false;
let unavailableReported = false;

function emit(name, detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }
}

function loadMutePreference() {
  if (mutePreferenceLoaded || typeof window === 'undefined') return;
  mutePreferenceLoaded = true;
  try {
    muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch (error) {
    console.error('The sound preference could not be loaded.', error);
    emit('game:sound-preference-error', { error });
  }
}

function getAudioContext() {
  if (audioContext || typeof window === 'undefined') return audioContext;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    if (!unavailableReported) {
      unavailableReported = true;
      emit('game:sound-unavailable', { message: 'Web Audio is not supported in this browser.' });
    }
    return null;
  }
  try {
    audioContext = new AudioContextConstructor();
  } catch (error) {
    unavailableReported = true;
    console.error('The game sound engine could not start.', error);
    emit('game:sound-unavailable', { error });
    return null;
  }
  return audioContext;
}

function reportResumeError(error) {
  console.error('The game sound engine could not resume.', error);
  emit('game:sound-error', { error });
}

export function unlockAudio() {
  loadMutePreference();
  const context = getAudioContext();
  if (!context || context.state === 'closed') return false;
  if (context.state === 'suspended') {
    void context.resume().catch(reportResumeError);
  }
  return true;
}

export function isMuted() {
  loadMutePreference();
  return muted;
}

export function setMuted(value) {
  loadMutePreference();
  muted = Boolean(value);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch (error) {
      console.error('The sound preference could not be saved.', error);
      emit('game:sound-preference-error', { error });
    }
    emit('game:sound-mute-change', { muted });
  }
  if (!muted) unlockAudio();
  return muted;
}

function playTones(notes) {
  loadMutePreference();
  if (muted) return false;
  const context = getAudioContext();
  if (!context || context.state === 'closed') return false;

  const schedule = () => {
    if (muted || context.state !== 'running') return;
    const sequenceStart = context.currentTime + 0.012;
    for (const note of notes) {
      const start = sequenceStart + note.delay;
      const end = start + note.duration;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = note.wave ?? 'sine';
      oscillator.frequency.setValueAtTime(note.frequency, start);
      if (note.toFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(note.toFrequency, end);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(note.volume ?? 0.08, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(end + 0.015);
    }
  };

  if (context.state === 'running') schedule();
  else void context.resume().then(schedule).catch(reportResumeError);
  return true;
}

export function playClick() {
  return playTones([
    { frequency: 760, toFrequency: 520, duration: 0.045, delay: 0, wave: 'triangle', volume: 0.035 },
  ]);
}

export function playCombo() {
  return playTones([
    { frequency: 523.25, duration: 0.1, delay: 0, wave: 'sine', volume: 0.065 },
    { frequency: 659.25, duration: 0.12, delay: 0.075, wave: 'sine', volume: 0.07 },
    { frequency: 783.99, duration: 0.19, delay: 0.15, wave: 'sine', volume: 0.075 },
  ]);
}

export function playMemoryNote(index) {
  if (!Number.isSafeInteger(index) || index < 0 || index > 24) {
    throw new RangeError('Memory note index must be between 0 and 24.');
  }
  const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
  const frequency = scale[index % scale.length] * (2 ** Math.floor(index / scale.length));
  return playTones([
    { frequency, duration: 0.14, delay: 0, wave: 'sine', volume: 0.06 },
  ]);
}

export function playGemClink() {
  return playTones([
    { frequency: 987.77, duration: 0.12, delay: 0, wave: 'triangle', volume: 0.07 },
    { frequency: 1318.51, duration: 0.24, delay: 0.055, wave: 'sine', volume: 0.055 },
    { frequency: 1975.53, duration: 0.2, delay: 0.11, wave: 'sine', volume: 0.025 },
  ]);
}

export function playVaultTumblers() {
  return playTones([
    { frequency: 155, toFrequency: 178, duration: 0.08, delay: 0, wave: 'triangle', volume: 0.07 },
    { frequency: 221, toFrequency: 248, duration: 0.075, delay: 0.09, wave: 'triangle', volume: 0.06 },
    { frequency: 329.63, toFrequency: 392, duration: 0.18, delay: 0.19, wave: 'sine', volume: 0.07 },
  ]);
}

export function playTimerTick() {
  return playTones([
    { frequency: 1120, duration: 0.025, delay: 0, wave: 'square', volume: 0.018 },
  ]);
}

export function playErrorPulse() {
  return playTones([
    { frequency: 220, toFrequency: 165, duration: 0.13, delay: 0, wave: 'sawtooth', volume: 0.055 },
    { frequency: 196, toFrequency: 146.83, duration: 0.16, delay: 0.12, wave: 'sawtooth', volume: 0.045 },
  ]);
}

export function playRankUp() {
  return playTones([
    { frequency: 523.25, duration: 0.22, delay: 0, wave: 'sine', volume: 0.07 },
    { frequency: 659.25, duration: 0.24, delay: 0.06, wave: 'sine', volume: 0.07 },
    { frequency: 783.99, duration: 0.27, delay: 0.12, wave: 'sine', volume: 0.075 },
    { frequency: 1046.5, duration: 0.44, delay: 0.2, wave: 'sine', volume: 0.08 },
  ]);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
}
