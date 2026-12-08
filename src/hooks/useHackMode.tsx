import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HACK_MODE_KEY = '@cricket_toss_hack_mode';

interface HackModeContextValue {
  isHackModeEnabled: boolean;
  isLoading: boolean;
  toggleHackMode: (enabled: boolean) => Promise<void>;
}

const HackModeContext = createContext<HackModeContextValue | undefined>(undefined);

export const HackModeProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [isHackModeEnabled, setIsHackModeEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadHackMode = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(HACK_MODE_KEY);
        if (isMounted) {
          setIsHackModeEnabled(storedValue === 'true');
        }
      } catch (error) {
        console.error('Failed to load hack mode:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadHackMode();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleHackMode = useCallback(async (enabled: boolean) => {
    try {
      await AsyncStorage.setItem(HACK_MODE_KEY, enabled.toString());
      setIsHackModeEnabled(enabled);
    } catch (error) {
      console.error('Failed to save hack mode:', error);
    }
  }, []);

  return (
    <HackModeContext.Provider value={{ isHackModeEnabled, isLoading, toggleHackMode }}>
      {children}
    </HackModeContext.Provider>
  );
};

export const useHackMode = (): HackModeContextValue => {
  const context = useContext(HackModeContext);
  if (!context) {
    throw new Error('useHackMode must be used within a HackModeProvider');
  }
  return context;
};
