import React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { useHackMode } from '@/hooks/useHackMode';
import { useSoundSettings } from '@/hooks/useSoundSettings';
import { RootStackParamList } from '@/navigation/types';

const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Settings'>>();
  const { isHackModeEnabled, isLoading, toggleHackMode } = useHackMode();
  const {
    soundEffectsEnabled,
    coinTossSoundEnabled,
    buttonSoundsEnabled,
    isLoading: soundSettingsLoading,
    setSoundPreference,
  } = useSoundSettings();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 px-5 pb-8 pt-2">
          <Animated.View
            entering={FadeInDown.duration(400)}
            className="flex-row items-center gap-3"
          >
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 rounded-2xl border-border bg-card"
              onPress={() => navigation.goBack()}
              accessibilityLabel="Go back"
            >
              <Text className="text-xl">←</Text>
            </Button>
            <View>
              <Text className="text-[11px] font-bold uppercase tracking-[2px] text-muted-foreground">
                Match day
              </Text>
              <Text className="text-base font-bold text-foreground">Settings</Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(70).duration(450)} className="mt-9">
            <Badge
              variant="secondary"
              className="self-start border border-primary/20 bg-primary/10"
            >
              <Text className="text-[10px] font-bold uppercase tracking-[1.5px] text-primary">
                Toss controls
              </Text>
            </Badge>
            <Text variant="h1" className="mt-4 text-left text-4xl leading-[44px]">
              Set the tone.
            </Text>
            <Text className="mt-2 text-base leading-6 text-muted-foreground">
              Choose how your next call plays out.
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(140).duration(450)} className="mt-8">
            <Card className="rounded-3xl border-border/80 bg-card">
              <CardHeader className="pb-4">
                <View className="flex-row items-center justify-between gap-4">
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <CardTitle className="text-xl font-bold">Hack Mode</CardTitle>
                      {isHackModeEnabled && (
                        <Badge
                          variant="secondary"
                          className="border border-primary/25 bg-primary/10"
                        >
                          <Text className="text-[9px] font-extrabold uppercase tracking-[1px] text-primary">
                            Active
                          </Text>
                        </Badge>
                      )}
                    </View>
                    <CardDescription className="mt-2 leading-5">
                      {isHackModeEnabled
                        ? 'Your result will be the opposite of your call.'
                        : 'A normal toss gives either side a fair chance.'}
                    </CardDescription>
                  </View>
                  <Switch
                    checked={isHackModeEnabled}
                    disabled={isLoading}
                    onCheckedChange={enabled => void toggleHackMode(enabled)}
                    accessibilityLabel="Toggle Hack Mode"
                  />
                </View>
              </CardHeader>
              <CardContent className="pb-5">
                <View className="h-px bg-border" />
                <View className="mt-4 flex-row items-center gap-3">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-secondary">
                    <Text className="text-base">🎯</Text>
                  </View>
                  <Text className="flex-1 text-sm leading-5 text-muted-foreground">
                    Heads becomes tails, and tails becomes heads when Hack Mode is on.
                  </Text>
                </View>
              </CardContent>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(205).duration(450)} className="mt-4">
            <Card className="rounded-3xl border-border/80 bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-bold">Sound</CardTitle>
                <CardDescription className="leading-5">
                  Soft, original coin and button sounds. Your choices are saved on this device.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-4 pb-5">
                <View className="flex-row items-center justify-between gap-4">
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground">Sound effects</Text>
                    <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                      Turn all app sounds on or off.
                    </Text>
                  </View>
                  <Switch
                    checked={soundEffectsEnabled}
                    disabled={soundSettingsLoading}
                    onCheckedChange={enabled => setSoundPreference('soundEffectsEnabled', enabled)}
                    accessibilityLabel="Toggle all sound effects"
                  />
                </View>
                <View className="h-px bg-border" />
                <View className="flex-row items-center justify-between gap-4">
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground">Coin toss sounds</Text>
                    <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                      Play the flip and landing sounds.
                    </Text>
                  </View>
                  <Switch
                    checked={coinTossSoundEnabled}
                    disabled={soundSettingsLoading || !soundEffectsEnabled}
                    onCheckedChange={enabled => setSoundPreference('coinTossSoundEnabled', enabled)}
                    accessibilityLabel="Toggle coin toss sounds"
                  />
                </View>
                <View className="h-px bg-border" />
                <View className="flex-row items-center justify-between gap-4">
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground">Button sounds</Text>
                    <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                      Play a quiet click when resetting a toss.
                    </Text>
                  </View>
                  <Switch
                    checked={buttonSoundsEnabled}
                    disabled={soundSettingsLoading || !soundEffectsEnabled}
                    onCheckedChange={enabled => setSoundPreference('buttonSoundsEnabled', enabled)}
                    accessibilityLabel="Toggle button sounds"
                  />
                </View>
              </CardContent>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(270).duration(450)} className="mt-4">
            <Card className="rounded-3xl border-border/80 bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-bold">The toss</CardTitle>
                <CardDescription className="leading-5">
                  A quick guide to what each mode does.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-4 pb-5">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                    <Text className="text-lg">🪙</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground">Normal mode</Text>
                    <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                      The first toss is even; later tosses are 90% likely to switch sides and 10% to
                      repeat.
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Text className="text-lg">⚡</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground">Hack mode</Text>
                    <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                      The result flips to the side opposite your call.
                    </Text>
                  </View>
                </View>
              </CardContent>
            </Card>
          </Animated.View>

          <View className="mt-auto items-center pt-8">
            <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-muted-foreground/70">
              Cricket Toss · For a bit of fun
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsScreen;
