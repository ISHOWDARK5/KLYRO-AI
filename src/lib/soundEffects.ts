/**
 * KLYRO AI — Web Audio API Sound Effects Service
 * Synthesizes subtle, non-intrusive acoustic feedback for message sending and completion.
 */

const SEND_SFX_KEY = 'klyro_sfx_send';
const COMPLETE_SFX_KEY = 'klyro_sfx_complete';

export interface SoundSettings {
  sendSoundEnabled: boolean;
  completeSoundEnabled: boolean;
}

export function getSoundSettings(): SoundSettings {
  try {
    const sendVal = localStorage.getItem(SEND_SFX_KEY);
    const completeVal = localStorage.getItem(COMPLETE_SFX_KEY);
    return {
      sendSoundEnabled: sendVal === null ? true : sendVal === 'true',
      completeSoundEnabled: completeVal === null ? true : completeVal === 'true',
    };
  } catch {
    return { sendSoundEnabled: true, completeSoundEnabled: true };
  }
}

export function saveSoundSettings(settings: Partial<SoundSettings>): SoundSettings {
  const current = getSoundSettings();
  const next = { ...current, ...settings };
  try {
    localStorage.setItem(SEND_SFX_KEY, String(next.sendSoundEnabled));
    localStorage.setItem(COMPLETE_SFX_KEY, String(next.completeSoundEnabled));
  } catch {
    // ignore storage errors
  }
  return next;
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Subtle ascending soft pop when dispatching a message.
 */
export function playSendSound(force = false): void {
  if (!force && !getSoundSettings().sendSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    // ignore audio playback issues
  }
}

/**
 * Gentle two-note harmonic chime when AI response streaming finishes.
 */
export function playCompleteSound(force = false): void {
  if (!force && !getSoundSettings().completeSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25]; // C5 -> E5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.07;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.075, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.25);
    });
  } catch {
    // ignore audio playback issues
  }
}
