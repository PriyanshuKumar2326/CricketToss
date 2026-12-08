import Sound from 'react-native-sound';

export type SoundEffect = 'coinFlip' | 'coinLand' | 'buttonClick';

const SOUND_FILES: Record<SoundEffect, string> = {
  coinFlip: 'coin_flip.wav',
  coinLand: 'coin_land.wav',
  buttonClick: 'button_click.wav',
};

const loadedSounds = new Map<SoundEffect, Promise<Sound | null>>();
let activeSound: { effect: SoundEffect; player: Sound } | null = null;
let playbackRequest = 0;
let pendingEffect: SoundEffect | null = null;
let disposed = false;

function loadSound(effect: SoundEffect): Promise<Sound | null> {
  const existing = loadedSounds.get(effect);
  if (existing) return existing;

  const loading = new Promise<Sound | null>(resolve => {
    try {
      let player: Sound;
      player = new Sound(SOUND_FILES[effect], Sound.MAIN_BUNDLE, error => {
        if (error || disposed) {
          player.release();
          resolve(null);
          return;
        }
        resolve(player);
      });
    } catch {
      resolve(null);
    }
  });

  loadedSounds.set(effect, loading);
  return loading;
}

function stopActivePlayer() {
  const current = activeSound;
  activeSound = null;
  if (!current) return;

  try {
    current.player.stop(() => current.player.setCurrentTime(0));
  } catch {
    // Audio is optional; native playback errors should not interrupt the toss.
  }
}

export function preloadSoundEffects() {
  disposed = false;
  try {
    Sound.setCategory('Playback');
  } catch {
    // Android does not need the iOS audio session category.
  }

  (Object.keys(SOUND_FILES) as SoundEffect[]).forEach(effect => {
    void loadSound(effect);
  });
}

export async function playSoundEffect(effect: SoundEffect, volume: number) {
  if (disposed) return;
  const request = ++playbackRequest;
  pendingEffect = effect;

  try {
    const player = await loadSound(effect);
    if (!player || disposed || request !== playbackRequest) {
      if (request === playbackRequest) pendingEffect = null;
      return;
    }

    pendingEffect = null;
    stopActivePlayer();
    player.setVolume(Math.max(0, Math.min(1, volume)));
    player.setCurrentTime(0);
    activeSound = { effect, player };
    player.play(() => {
      if (activeSound?.player === player) activeSound = null;
    });
  } catch {
    if (request === playbackRequest) pendingEffect = null;
    if (activeSound?.effect === effect) activeSound = null;
  }
}

export function stopSoundEffect(effect: SoundEffect) {
  if (pendingEffect === effect) {
    pendingEffect = null;
    playbackRequest += 1;
  }
  if (activeSound?.effect === effect) {
    playbackRequest += 1;
    stopActivePlayer();
  }
}

export function stopAllSoundEffects() {
  playbackRequest += 1;
  pendingEffect = null;
  stopActivePlayer();
}

export function releaseSoundEffects() {
  disposed = true;
  playbackRequest += 1;
  pendingEffect = null;
  stopActivePlayer();

  loadedSounds.forEach(loading => {
    void loading.then(player => player?.release());
  });
  loadedSounds.clear();
}
