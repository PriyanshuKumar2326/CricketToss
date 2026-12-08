import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  playSoundEffect,
  preloadSoundEffects,
  releaseSoundEffects,
  stopAllSoundEffects,
  stopSoundEffect,
} from '@/lib/soundEffects';

const SOUND_SETTINGS_KEY = '@cricket_toss_sound_settings';

export interface SoundSettings {
  soundEffectsEnabled: boolean;
  coinTossSoundEnabled: boolean;
  buttonSoundsEnabled: boolean;
}

type SoundPreference = keyof SoundSettings;

interface SoundSettingsContextValue extends SoundSettings {
  isLoading: boolean;
  setSoundPreference: (preference: SoundPreference, enabled: boolean) => void;
  playCoinSound: (sound: 'spin' | 'land') => void;
  playButtonSound: () => void;
  stopAllSounds: () => void;
}

const DEFAULT_SETTINGS: SoundSettings = {
  soundEffectsEnabled: true,
  coinTossSoundEnabled: true,
  buttonSoundsEnabled: true,
};

const SoundSettingsContext = createContext<SoundSettingsContextValue | undefined>(undefined);

export const SoundSettingsProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const settingsLoaded = useRef(false);

  useEffect(() => {
    let isMounted = true;
    preloadSoundEffects();

    const restoreSettings = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem(SOUND_SETTINGS_KEY);
        if (!isMounted || !storedSettings) return;

        const parsed: unknown = JSON.parse(storedSettings);
        if (!parsed || typeof parsed !== 'object') return;
        const candidate = parsed as Partial<SoundSettings>;
        if (
          typeof candidate.soundEffectsEnabled === 'boolean' &&
          typeof candidate.coinTossSoundEnabled === 'boolean' &&
          typeof candidate.buttonSoundsEnabled === 'boolean'
        ) {
          const restored = {
            soundEffectsEnabled: candidate.soundEffectsEnabled,
            coinTossSoundEnabled: candidate.coinTossSoundEnabled,
            buttonSoundsEnabled: candidate.buttonSoundsEnabled,
          };
          settingsRef.current = restored;
          setSettings(restored);
        }
      } catch {
        // Preferences default to on if the saved settings cannot be read.
      } finally {
        if (isMounted) {
          settingsLoaded.current = true;
          setIsLoading(false);
        }
      }
    };

    void restoreSettings();
    return () => {
      isMounted = false;
      releaseSoundEffects();
    };
  }, []);

  const setSoundPreference = useCallback((preference: SoundPreference, enabled: boolean) => {
    const next = { ...settingsRef.current, [preference]: enabled };
    settingsRef.current = next;
    setSettings(next);

    void AsyncStorage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(next)).catch(() => undefined);

    if (!next.soundEffectsEnabled) {
      stopAllSoundEffects();
    } else if (preference === 'coinTossSoundEnabled' && !enabled) {
      stopSoundEffect('coinFlip');
      stopSoundEffect('coinLand');
    } else if (preference === 'buttonSoundsEnabled' && !enabled) {
      stopSoundEffect('buttonClick');
    }
  }, []);

  const playCoinSound = useCallback((sound: 'spin' | 'land') => {
    if (
      !settingsLoaded.current ||
      !settingsRef.current.soundEffectsEnabled ||
      !settingsRef.current.coinTossSoundEnabled
    ) {
      return;
    }

    void playSoundEffect(sound === 'spin' ? 'coinFlip' : 'coinLand', sound === 'spin' ? 0.24 : 0.3);
  }, []);

  const playButtonSound = useCallback(() => {
    if (
      !settingsLoaded.current ||
      !settingsRef.current.soundEffectsEnabled ||
      !settingsRef.current.buttonSoundsEnabled
    ) {
      return;
    }

    void playSoundEffect('buttonClick', 0.16);
  }, []);

  const stopAllSounds = useCallback(() => stopAllSoundEffects(), []);

  return (
    <SoundSettingsContext.Provider
      value={{
        ...settings,
        isLoading,
        setSoundPreference,
        playCoinSound,
        playButtonSound,
        stopAllSounds,
      }}
    >
      {children}
    </SoundSettingsContext.Provider>
  );
};

export function useSoundSettings(): SoundSettingsContextValue {
  const context = useContext(SoundSettingsContext);
  if (!context) {
    throw new Error('useSoundSettings must be used within a SoundSettingsProvider');
  }
  return context;
}
