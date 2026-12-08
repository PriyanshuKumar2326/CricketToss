import React from 'react';
import './global.css';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PortalHost } from '@rn-primitives/portal';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import TossScreen from './src/screens/TossScreen';
import TeamGeneratorScreen from './src/screens/TeamGeneratorScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { HackModeProvider } from './src/hooks/useHackMode';
import { SoundSettingsProvider } from './src/hooks/useSoundSettings';
import { RootStackParamList } from './src/navigation/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const App: React.FC = () => (
  <SafeAreaProvider>
    <SoundSettingsProvider>
      <HackModeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#0b1220" />
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              contentStyle: { backgroundColor: '#0b1220' },
            }}
          >
            <Stack.Screen name="Toss" component={TossScreen} options={{ title: 'Cricket Toss' }} />
            <Stack.Screen
              name="TeamGenerator"
              component={TeamGeneratorScreen}
              options={{ title: 'Random Team Generator' }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ title: 'Settings' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
        <PortalHost />
      </HackModeProvider>
    </SoundSettingsProvider>
  </SafeAreaProvider>
);

export default App;
