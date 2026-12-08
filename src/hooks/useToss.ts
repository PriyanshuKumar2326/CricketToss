import { useCallback, useEffect, useRef, useState } from 'react';
import { getNextCoinResult } from '@/lib/coinToss';

export type TossChoice = 'heads' | 'tails';
export type TossResult = 'heads' | 'tails';

interface UseTossReturn {
  userChoice: TossChoice | null;
  result: TossResult | null;
  previousResult: TossResult | null;
  isAnimating: boolean;
  performToss: (choice: TossChoice, isHackModeEnabled: boolean) => void;
  resetToss: () => void;
}

const ANIMATION_DURATION_MS = 1500;

export const useToss = (): UseTossReturn => {
  const [userChoice, setUserChoice] = useState<TossChoice | null>(null);
  const [result, setResult] = useState<TossResult | null>(null);
  const [previousResult, setPreviousResult] = useState<TossResult | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const tossInProgress = useRef(false);
  const operationId = useRef(0);
  const animationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      operationId.current += 1;
      if (animationTimer.current) clearTimeout(animationTimer.current);
    },
    []
  );

  const performToss = useCallback(
    (choice: TossChoice, isHackModeEnabled: boolean) => {
      if (tossInProgress.current) return;

      tossInProgress.current = true;
      const currentOperation = ++operationId.current;
      setUserChoice(choice);
      setIsAnimating(true);

      const selectAndRevealResult = async () => {
        let tossResult: TossResult;

        if (isHackModeEnabled) {
          tossResult = choice === 'heads' ? 'tails' : 'heads';
        } else {
          try {
            // Choose once before reveal; the animation never influences the draw.
            tossResult = await getNextCoinResult(previousResult);
          } catch {
            // Keep the toss usable if a device crypto module is unavailable.
            if (previousResult === null) {
              tossResult = Math.random() < 0.5 ? 'heads' : 'tails';
            } else {
              tossResult =
                Math.random() < 0.9
                  ? previousResult === 'heads'
                    ? 'tails'
                    : 'heads'
                  : previousResult;
            }
          }
        }

        if (currentOperation !== operationId.current) return;
        animationTimer.current = setTimeout(() => {
          if (currentOperation !== operationId.current) return;
          setResult(tossResult);
          setPreviousResult(tossResult);
          setIsAnimating(false);
          tossInProgress.current = false;
          animationTimer.current = null;
        }, ANIMATION_DURATION_MS);
      };

      void selectAndRevealResult();
    },
    [previousResult]
  );

  const resetToss = useCallback(() => {
    operationId.current += 1;
    if (animationTimer.current) clearTimeout(animationTimer.current);
    animationTimer.current = null;
    tossInProgress.current = false;
    setUserChoice(null);
    setResult(null);
    setIsAnimating(false);
  }, []);

  return {
    userChoice,
    result,
    previousResult,
    isAnimating,
    performToss,
    resetToss,
  };
};
