import React, { useEffect, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useHackMode } from '@/hooks/useHackMode';
import { useSoundSettings } from '@/hooks/useSoundSettings';
import { TossChoice, useToss } from '@/hooks/useToss';
import { RootStackParamList } from '@/navigation/types';

const TossScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Toss'>>();
  const { isHackModeEnabled, isLoading: hackModeLoading } = useHackMode();
  const { userChoice, result, isAnimating, performToss, resetToss } = useToss();
  const { playCoinSound, playButtonSound, stopAllSounds } = useSoundSettings();

  const coinRotation = useSharedValue(0);
  const coinScale = useSharedValue(1);
  const wasAnimating = useRef(false);

  useEffect(() => {
    if (isAnimating && !wasAnimating.current) {
      wasAnimating.current = true;
      playCoinSound('spin');
    } else if (!isAnimating && wasAnimating.current) {
      wasAnimating.current = false;
      if (result) playCoinSound('land');
    }
  }, [isAnimating, playCoinSound, result]);

  useEffect(
    () => () => {
      wasAnimating.current = false;
      stopAllSounds();
    },
    [stopAllSounds]
  );

  useEffect(() => {
    if (!isAnimating) return;

    coinRotation.value = 0;
    coinScale.value = 1;
    coinRotation.value = withTiming(1800, {
      duration: 1500,
      easing: Easing.out(Easing.cubic),
    });
    coinScale.value = withSequence(
      withTiming(0.82, { duration: 180 }),
      withSpring(1, { damping: 9, stiffness: 170 })
    );
  }, [coinRotation, coinScale, isAnimating]);

  const coinStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { rotateY: `${coinRotation.value}deg` },
      { scale: coinScale.value },
    ],
  }));

  const handleChoice = (choice: TossChoice) => {
    if (isAnimating || hackModeLoading) return;
    performToss(choice, isHackModeEnabled);
  };

  const handleReset = () => {
    playButtonSound();
    resetToss();
    coinRotation.value = 0;
    coinScale.value = withSpring(1, { damping: 12 });
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 px-5 pb-6 pt-2">
          <Animated.View
            entering={FadeInDown.duration(450)}
            className="flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10">
                <Text className="text-xl">🏏</Text>
              </View>
              <View>
                <Text className="text-[11px] font-bold uppercase tracking-[2px] text-muted-foreground">
                  Match day
                </Text>
                <Text className="text-base font-bold text-foreground">Toss Studio</Text>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <Button
                variant="outline"
                size="default"
                className="h-11 rounded-2xl border-border bg-card px-2.5"
                onPress={() => navigation.navigate('TeamGenerator')}
                accessibilityLabel="Open random team generator"
              >
                <Text className="text-lg">👥</Text>
                <Text className="text-xs font-bold">Teams</Text>
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-11 w-11 rounded-2xl border-border bg-card"
                onPress={() => navigation.navigate('Settings')}
                accessibilityLabel="Open settings"
              >
                <Text className="text-lg">⚙</Text>
              </Button>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(100).duration(500)} className="mt-8">
            <Text className="text-xs font-bold uppercase tracking-[3px] text-primary">
              Cricket toss
            </Text>
            <Text variant="h1" className="mt-2 text-left text-4xl leading-[44px]">
              Call it in the air.
            </Text>
            <Text className="mt-2 text-base leading-6 text-muted-foreground">
              Pick a side. Let the moment decide.
            </Text>
          </Animated.View>

          <View className="flex-1 items-center justify-center py-5">
            <View className="relative h-[288px] w-[288px] items-center justify-center">
              <View className="absolute h-[288px] w-[288px] rounded-full border border-primary/10" />
              <View className="absolute h-[244px] w-[244px] rounded-full border border-primary/20" />
              <View className="absolute h-[204px] w-[204px] rounded-full bg-primary/10" />

              <Animated.View
                entering={ZoomIn.delay(140).duration(500)}
                style={[
                  coinStyle,
                  {
                    shadowColor: '#36E27B',
                    shadowOpacity: 0.26,
                    shadowRadius: 26,
                    shadowOffset: { width: 0, height: 10 },
                    elevation: 18,
                  },
                ]}
                className="h-[184px] w-[184px] items-center justify-center rounded-full border-[7px] border-amber-200 bg-amber-400"
              >
                <View className="absolute inset-[7px] items-center justify-center rounded-full border border-amber-100/70 bg-amber-300">
                  <View className="absolute inset-2 rounded-full border border-amber-600/20" />
                  <Text className="text-6xl">
                    {result === 'heads' ? '🏏' : result === 'tails' ? '🏆' : '✦'}
                  </Text>
                  <Text className="mt-1 text-sm font-black uppercase tracking-[3px] text-slate-950">
                    {result ? result : isAnimating ? 'flipping' : 'ready'}
                  </Text>
                </View>
              </Animated.View>
            </View>

            <View className="mt-1 min-h-8 items-center justify-center">
              <Text className="text-xs font-semibold uppercase tracking-[2px] text-muted-foreground">
                {isAnimating ? 'In the air…' : 'Heads or tails?'}
              </Text>
            </View>
          </View>

          {!result && !isAnimating && (
            <Animated.View entering={FadeInUp.delay(180).duration(450)}>
              <Text className="mb-3 text-center text-sm font-semibold text-muted-foreground">
                Make your call
              </Text>
              <View className="flex-row gap-3">
                <Button
                  size="lg"
                  className="h-[68px] flex-1 rounded-2xl"
                  onPress={() => handleChoice('heads')}
                >
                  <Text className="text-xl">🏏</Text>
                  <Text className="text-base font-extrabold tracking-[1px]">HEADS</Text>
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  className="h-[68px] flex-1 rounded-2xl border border-border"
                  onPress={() => handleChoice('tails')}
                >
                  <Text className="text-xl">🏆</Text>
                  <Text className="text-base font-extrabold tracking-[1px]">TAILS</Text>
                </Button>
              </View>
            </Animated.View>
          )}

          {result && !isAnimating && (
            <Animated.View entering={ZoomIn.springify().damping(16)}>
              <Card className="rounded-3xl border-border/80 bg-card">
                <CardHeader className="pb-3">
                  <Text className="text-xs font-bold uppercase tracking-[2px] text-muted-foreground">
                    Toss result
                  </Text>
                  <CardTitle className="text-3xl font-black uppercase tracking-[1px] text-foreground">
                    {result}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-5">
                  <Text className="text-sm text-muted-foreground">
                    You called {userChoice?.toUpperCase()}.
                  </Text>
                </CardContent>
              </Card>
              <Button
                variant="outline"
                size="lg"
                className="mt-3 h-14 rounded-2xl border-border bg-secondary/50"
                onPress={handleReset}
              >
                <Text className="font-bold">Flip again</Text>
                <Text className="text-lg">↻</Text>
              </Button>
            </Animated.View>
          )}

          <Text className="mt-6 text-center text-[10px] font-semibold uppercase tracking-[2px] text-muted-foreground/70">
            Made for the first call of the match
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default TossScreen;
