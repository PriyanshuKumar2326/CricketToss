import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Share,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Clipboard from '@react-native-clipboard/clipboard';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import {
  addParticipantNames,
  createDifferentTeams,
  createTeams,
  formatTeamResults,
  getBalancedTeamSizes,
  parseTeamGeneratorSnapshot,
  removeParticipantName,
  renameParticipantName,
  serializeTeamGeneratorSnapshot,
} from '@/lib/teamGenerator';
import type { GeneratedTeam, TeamGeneratorSnapshot, TeamMode } from '@/lib/teamGenerator';
import type { RootStackParamList } from '@/navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList, 'TeamGenerator'>;
type Notice = { kind: 'success' | 'error'; text: string };
const TEAM_GENERATOR_STORAGE_KEY = '@cricket_toss_team_generator';

const TeamGeneratorScreen: React.FC = () => {
  const navigation = useNavigation<Navigation>();
  const { width } = useWindowDimensions();
  const [isHydrated, setIsHydrated] = useState(false);
  const hydrationReady = useRef(false);
  const [participants, setParticipants] = useState<string[]>([]);
  const [participantDraft, setParticipantDraft] = useState('');
  const [editingParticipant, setEditingParticipant] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [mode, setMode] = useState<TeamMode>('teamCount');
  const [teamCountInput, setTeamCountInput] = useState('2');
  const [teamSizeInput, setTeamSizeInput] = useState('3');
  const [teams, setTeams] = useState<GeneratedTeam[]>([]);
  const [resultsVersion, setResultsVersion] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let isMounted = true;

    const restoreSnapshot = async () => {
      try {
        const snapshot = parseTeamGeneratorSnapshot(
          await AsyncStorage.getItem(TEAM_GENERATOR_STORAGE_KEY)
        );
        if (!isMounted) return;

        if (snapshot) {
          setParticipants(snapshot.participants);
          setMode(snapshot.mode);
          setTeamCountInput(snapshot.teamCountInput);
          setTeamSizeInput(snapshot.teamSizeInput);
          setTeams(snapshot.teams);
          setResultsVersion(snapshot.resultsVersion);
        }
      } catch {
        if (isMounted) {
          setNotice({ kind: 'error', text: 'Could not restore the previous team setup.' });
        }
      } finally {
        if (isMounted) {
          hydrationReady.current = true;
          setIsHydrated(true);
        }
      }
    };

    void restoreSnapshot();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated || !hydrationReady.current) return;

    const snapshot: TeamGeneratorSnapshot = {
      participants,
      mode,
      teamCountInput,
      teamSizeInput,
      teams,
      resultsVersion,
    };

    void AsyncStorage.setItem(
      TEAM_GENERATOR_STORAGE_KEY,
      serializeTeamGeneratorSnapshot(snapshot)
    ).catch(() => {
      setNotice({ kind: 'error', text: 'Could not save the team setup on this device.' });
    });
  }, [isHydrated, mode, participants, resultsVersion, teamCountInput, teamSizeInput, teams]);

  const requestedValue = Number(mode === 'teamCount' ? teamCountInput : teamSizeInput);
  const teamSizes = getBalancedTeamSizes(participants.length, mode, requestedValue);
  const configurationIsValid = teamSizes.length >= 2;
  const isWideLayout = width >= 680;

  const configurationMessage = (() => {
    if (participants.length < 2) {
      return 'Add at least two participants to make teams.';
    }

    if (mode === 'teamCount') {
      if (!Number.isInteger(requestedValue) || requestedValue < 2) {
        return 'Choose at least 2 teams.';
      }
      if (requestedValue > participants.length) {
        return (
          'With ' +
          participants.length +
          ' participants, choose no more than ' +
          participants.length +
          ' teams.'
        );
      }
      return 'Team sizes: ' + teamSizes.join(' · ') + ' members.';
    }

    if (!Number.isInteger(requestedValue) || requestedValue < 1) {
      return 'Choose at least 1 participant per team.';
    }
    if (requestedValue >= participants.length) {
      return 'Choose fewer participants per team than the total participant count.';
    }
    return (
      'Creates ' +
      teamSizes.length +
      ' balanced teams, with up to ' +
      requestedValue +
      ' participants per team.'
    );
  })();

  const updateConfigurationBounds = (participantCount: number) => {
    if (participantCount < 2) {
      setTeamCountInput('1');
      setTeamSizeInput('1');
      return;
    }

    setTeamCountInput(currentValue => {
      const parsedValue = Number(currentValue);
      const nextValue = Number.isInteger(parsedValue) && parsedValue >= 2 ? parsedValue : 2;
      return String(Math.min(nextValue, participantCount));
    });
    setTeamSizeInput(currentValue => {
      const parsedValue = Number(currentValue);
      const nextValue = Number.isInteger(parsedValue) && parsedValue >= 1 ? parsedValue : 3;
      return String(Math.min(nextValue, participantCount - 1));
    });
  };

  const addParticipants = () => {
    const result = addParticipantNames(participants, participantDraft);
    if (result.added.length === 0) {
      setNotice({
        kind: 'error',
        text:
          result.duplicatesSkipped > 0
            ? 'Those names are already on the list.'
            : 'Enter one or more names to add.',
      });
      return;
    }

    const nextParticipants = [...participants, ...result.added];
    setParticipants(nextParticipants);
    updateConfigurationBounds(nextParticipants.length);
    setParticipantDraft('');
    setTeams([]);
    setNotice({
      kind: 'success',
      text:
        result.added.length +
        (result.added.length === 1 ? ' participant added.' : ' participants added.') +
        (result.duplicatesSkipped > 0
          ? ' ' +
            result.duplicatesSkipped +
            (result.duplicatesSkipped === 1
              ? ' duplicate was skipped.'
              : ' duplicates were skipped.')
          : ''),
    });
  };

  const removeParticipant = (participant: string) => {
    const nextParticipants = removeParticipantName(participants, participant);
    setParticipants(nextParticipants);
    updateConfigurationBounds(nextParticipants.length);
    setTeams([]);
    setEditingParticipant(null);
    setNotice({ kind: 'success', text: participant + ' removed.' });
  };

  const beginEditing = (participant: string) => {
    setEditingParticipant(participant);
    setEditDraft(participant);
    setNotice(null);
  };

  const cancelEditing = () => {
    setEditingParticipant(null);
    setEditDraft('');
    setNotice(null);
  };

  const saveParticipantEdit = (participant: string) => {
    const result = renameParticipantName(participants, participant, editDraft);
    if (result.error) {
      const message =
        result.error === 'empty'
          ? 'A participant name cannot be empty.'
          : result.error === 'duplicate'
            ? 'That name is already on the list.'
            : 'Edit one participant name at a time.';
      setNotice({ kind: 'error', text: message });
      return;
    }

    setParticipants(result.participants);
    setTeams([]);
    setEditingParticipant(null);
    setEditDraft('');
    setNotice({ kind: 'success', text: 'Participant name updated.' });
  };

  const handleTeamCountChange = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (participants.length > 0 && digits && Number(digits) > participants.length) {
      setTeamCountInput(String(participants.length));
      setNotice({
        kind: 'error',
        text: 'The number of teams cannot exceed the participant count.',
      });
    } else {
      setTeamCountInput(digits);
      setNotice(null);
    }
    setTeams([]);
  };

  const handleTeamSizeChange = (value: string) => {
    const digits = value.replace(/\D/g, '');
    const maximumTeamSize = participants.length - 1;
    if (participants.length > 1 && digits && Number(digits) > maximumTeamSize) {
      setTeamSizeInput(String(maximumTeamSize));
      setNotice({
        kind: 'error',
        text: 'Team size was limited so the generator creates at least two teams.',
      });
    } else {
      setTeamSizeInput(digits);
      setNotice(null);
    }
    setTeams([]);
  };

  const selectMode = (nextMode: TeamMode) => {
    setMode(nextMode);
    setTeams([]);
    setNotice(null);
  };

  const resetSetup = () => {
    setParticipants([]);
    setParticipantDraft('');
    setEditingParticipant(null);
    setEditDraft('');
    setMode('teamCount');
    setTeamCountInput('2');
    setTeamSizeInput('3');
    setTeams([]);
    setNotice({ kind: 'success', text: 'Team setup has been reset.' });
  };

  const generate = (shuffleAgain = false) => {
    if (!configurationIsValid) {
      setNotice({ kind: 'error', text: configurationMessage });
      return;
    }

    const nextTeams = shuffleAgain
      ? createDifferentTeams(participants, mode, requestedValue, teams)
      : createTeams(participants, mode, requestedValue);

    if (nextTeams.length === 0) {
      setNotice({ kind: 'error', text: 'Add at least two participants to generate teams.' });
      return;
    }

    setTeams(nextTeams);
    setResultsVersion(version => version + 1);
    setNotice({
      kind: 'success',
      text: shuffleAgain ? 'Teams shuffled.' : 'Balanced teams generated.',
    });
  };

  const copyResults = () => {
    const formattedResults = formatTeamResults(teams);
    if (!formattedResults) return;

    try {
      Clipboard.setString(formattedResults);
      setNotice({ kind: 'success', text: 'Team results copied to the clipboard.' });
    } catch {
      setNotice({ kind: 'error', text: 'Could not copy results on this device.' });
    }
  };

  const shareResults = async () => {
    const formattedResults = formatTeamResults(teams);
    if (!formattedResults) return;

    if (typeof Share.share !== 'function') {
      Clipboard.setString(formattedResults);
      setNotice({ kind: 'success', text: 'Sharing is unavailable; results were copied.' });
      return;
    }

    try {
      const result = await Share.share({
        title: 'Random team results',
        message: formattedResults,
      });
      if (result.action !== Share.dismissedAction) {
        setNotice({ kind: 'success', text: 'Team results shared.' });
      }
    } catch {
      try {
        Clipboard.setString(formattedResults);
        setNotice({ kind: 'success', text: 'Sharing failed; results were copied.' });
      } catch {
        setNotice({ kind: 'error', text: 'Could not share or copy results.' });
      }
    }
  };

  if (!isHydrated) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#36e27b" size="large" />
        <Text className="mt-3 text-sm font-medium text-muted-foreground">
          Restoring your teams…
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 px-5 pb-8 pt-2">
          <Animated.View
            entering={FadeInDown.duration(400)}
            className="flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="h-11 w-11 rounded-2xl border-border bg-card"
                onPress={() => navigation.navigate('Toss')}
                accessibilityLabel="Back to coin toss"
              >
                <Text className="text-xl">←</Text>
              </Button>
              <View>
                <Text className="text-[11px] font-bold uppercase tracking-[2px] text-muted-foreground">
                  Match day
                </Text>
                <Text className="text-base font-bold text-foreground">Random Teams</Text>
              </View>
            </View>
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 rounded-2xl border-border bg-card"
              onPress={() => navigation.navigate('Toss')}
              accessibilityLabel="Open coin toss"
            >
              <Text className="text-lg">🪙</Text>
            </Button>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(70).duration(450)} className="mt-8">
            <Badge
              variant="secondary"
              className="self-start border border-primary/20 bg-primary/10"
            >
              <Text className="text-[10px] font-bold uppercase tracking-[1.5px] text-primary">
                Office · Sports · College
              </Text>
            </Badge>
            <Text variant="h1" className="mt-4 text-left text-4xl leading-[44px]">
              Make your teams.
            </Text>
            <Text className="mt-2 text-base leading-6 text-muted-foreground">
              Add the group, choose a team size, and let the draw decide.
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(130).duration(450)} className="mt-7">
            <Card className="rounded-3xl border-border/80 bg-card">
              <CardHeader className="pb-1">
                <View className="flex-row items-center justify-between gap-3">
                  <CardTitle className="text-xl font-bold">Participants</CardTitle>
                  <Badge variant="secondary" className="border border-primary/20 bg-primary/10">
                    <Text className="text-[10px] font-bold text-primary">
                      {participants.length} {participants.length === 1 ? 'person' : 'people'}
                    </Text>
                  </Badge>
                </View>
                <CardDescription className="mt-2 leading-5">
                  Add names one by one, or separate several with commas or new lines.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-3">
                <TextInput
                  value={participantDraft}
                  onChangeText={setParticipantDraft}
                  multiline
                  textAlignVertical="top"
                  autoCapitalize="words"
                  placeholder="e.g. Rahul, Aman, Priyanshu"
                  placeholderTextColor="#8490a3"
                  selectionColor="#36e27b"
                  accessibilityLabel="Participant names"
                  className="min-h-[104px] rounded-2xl border border-input bg-background px-4 py-3 text-base leading-6 text-foreground"
                />
                <Button
                  className="h-12 rounded-2xl"
                  onPress={addParticipants}
                  accessibilityLabel="Add participant names"
                >
                  <Text className="font-bold">Add names</Text>
                  <Text className="text-lg">＋</Text>
                </Button>
              </CardContent>

              {participants.length === 0 ? (
                <CardContent className="items-center rounded-2xl bg-secondary/40 py-5">
                  <Text className="text-2xl">👥</Text>
                  <Text className="mt-2 text-center text-sm font-semibold text-foreground">
                    Your participant list is empty
                  </Text>
                  <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
                    Add at least two people to start making teams.
                  </Text>
                </CardContent>
              ) : (
                <CardContent className="gap-2">
                  {participants.map((participant, index) => {
                    const isEditing = editingParticipant === participant;
                    return (
                      <View
                        key={participant}
                        className="flex-row items-center gap-2 rounded-2xl border border-border bg-secondary/35 px-3 py-2"
                      >
                        <View className="h-7 w-7 items-center justify-center rounded-xl bg-primary/10">
                          <Text className="text-xs font-bold text-primary">{index + 1}</Text>
                        </View>
                        {isEditing ? (
                          <TextInput
                            value={editDraft}
                            onChangeText={setEditDraft}
                            autoFocus
                            autoCapitalize="words"
                            selectTextOnFocus
                            accessibilityLabel={'Edit ' + participant}
                            className="h-10 flex-1 rounded-xl border border-input bg-background px-3 text-sm text-foreground"
                          />
                        ) : (
                          <Text className="flex-1 text-sm font-medium text-foreground">
                            {participant}
                          </Text>
                        )}
                        {isEditing ? (
                          <>
                            <Button
                              variant="secondary"
                              size="icon"
                              className="h-9 w-9 rounded-xl"
                              onPress={() => saveParticipantEdit(participant)}
                              accessibilityLabel={'Save ' + participant}
                            >
                              <Text className="text-base font-bold">✓</Text>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-xl"
                              onPress={cancelEditing}
                              accessibilityLabel={'Cancel editing ' + participant}
                            >
                              <Text className="text-lg">×</Text>
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-xl"
                              onPress={() => beginEditing(participant)}
                              accessibilityLabel={'Edit ' + participant}
                            >
                              <Text className="text-base">✎</Text>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-xl"
                              onPress={() => removeParticipant(participant)}
                              accessibilityLabel={'Remove ' + participant}
                            >
                              <Text className="text-xl text-muted-foreground">×</Text>
                            </Button>
                          </>
                        )}
                      </View>
                    );
                  })}
                </CardContent>
              )}
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(190).duration(450)} className="mt-4">
            <Card className="rounded-3xl border-border/80 bg-card">
              <CardHeader className="pb-1">
                <CardTitle className="text-xl font-bold">Team setup</CardTitle>
                <CardDescription className="mt-2 leading-5">
                  Balance the group by team count or by the number of people per team.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-4">
                <View className="flex-row gap-2">
                  <Button
                    variant={mode === 'teamCount' ? 'default' : 'outline'}
                    className="h-11 flex-1 rounded-2xl px-3"
                    onPress={() => selectMode('teamCount')}
                    accessibilityLabel="Choose number of teams"
                    accessibilityState={{ selected: mode === 'teamCount' }}
                  >
                    <Text className="text-center text-xs font-bold">Number of teams</Text>
                  </Button>
                  <Button
                    variant={mode === 'teamSize' ? 'default' : 'outline'}
                    className="h-11 flex-1 rounded-2xl px-3"
                    onPress={() => selectMode('teamSize')}
                    accessibilityLabel="Choose participants per team"
                    accessibilityState={{ selected: mode === 'teamSize' }}
                  >
                    <Text className="text-center text-xs font-bold">People per team</Text>
                  </Button>
                </View>

                <View className="flex-row items-center gap-4 rounded-2xl border border-border bg-secondary/35 px-4 py-3">
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">
                      {mode === 'teamCount' ? 'Number of teams' : 'People per team'}
                    </Text>
                    <Text className="mt-1 text-xs text-muted-foreground">
                      {mode === 'teamCount'
                        ? 'Choose how many groups to make.'
                        : 'The result is balanced around this size.'}
                    </Text>
                  </View>
                  <TextInput
                    value={mode === 'teamCount' ? teamCountInput : teamSizeInput}
                    onChangeText={
                      mode === 'teamCount' ? handleTeamCountChange : handleTeamSizeChange
                    }
                    keyboardType="number-pad"
                    selectTextOnFocus
                    maxLength={3}
                    accessibilityLabel={
                      mode === 'teamCount' ? 'Number of teams' : 'People per team'
                    }
                    className="h-12 w-[72px] rounded-xl border border-input bg-background text-center text-lg font-bold text-foreground"
                  />
                </View>

                <Text
                  className={
                    configurationIsValid
                      ? 'text-xs leading-5 text-muted-foreground'
                      : 'text-xs leading-5 text-amber-300'
                  }
                >
                  {configurationMessage}
                </Text>
              </CardContent>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(250).duration(450)} className="mt-5">
            <View className="flex-row gap-3">
              <Button
                disabled={!configurationIsValid}
                className="h-14 flex-1 rounded-2xl"
                onPress={() => generate(false)}
                accessibilityLabel="Generate teams"
              >
                <Text className="text-base font-extrabold">Generate teams</Text>
                <Text className="text-lg">✦</Text>
              </Button>
              <Button
                variant="outline"
                className="h-14 rounded-2xl px-5"
                onPress={resetSetup}
                accessibilityLabel="Reset participants and team setup"
              >
                <Text className="font-bold">Reset</Text>
              </Button>
            </View>
            {notice && (
              <Text
                accessibilityRole="alert"
                className={
                  notice.kind === 'error'
                    ? 'mt-3 text-center text-sm font-medium text-amber-300'
                    : 'mt-3 text-center text-sm font-medium text-primary'
                }
              >
                {notice.text}
              </Text>
            )}
          </Animated.View>

          {teams.length === 0 ? (
            <Animated.View entering={FadeInUp.delay(310).duration(400)} className="mt-5">
              <Card className="rounded-3xl border-border/80 bg-card">
                <CardContent className="items-center py-7">
                  <Text className="text-3xl">🏏</Text>
                  <CardTitle className="mt-3 text-center text-lg font-bold">
                    Your teams will appear here
                  </CardTitle>
                  <CardDescription className="mt-2 text-center leading-5">
                    {participants.length < 2
                      ? 'Add at least two participants to create a fair draw.'
                      : 'Set the team format, then tap Generate teams.'}
                  </CardDescription>
                </CardContent>
              </Card>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInUp.delay(310).duration(400)} className="mt-6">
              <View className="flex-row items-center justify-between">
                <Text className="text-xl font-bold text-foreground">Generated teams</Text>
                <Badge variant="secondary" className="border border-primary/20 bg-primary/10">
                  <Text className="text-[10px] font-bold text-primary">{teams.length} teams</Text>
                </Badge>
              </View>

              <View className="mt-3 flex-row flex-wrap justify-between gap-3">
                {teams.map((team, index) => (
                  <Animated.View
                    key={resultsVersion + '-' + team.id}
                    entering={ZoomIn.delay(index * 65).duration(330)}
                    style={{ width: isWideLayout ? '48%' : '100%' }}
                  >
                    <Card className="rounded-3xl border-border/80 bg-card py-4">
                      <CardHeader className="flex-row items-center justify-between gap-3 px-4">
                        <CardTitle className="text-lg font-bold">Team {team.id}</CardTitle>
                        <Badge
                          variant="secondary"
                          className="border border-primary/20 bg-primary/10"
                        >
                          <Text className="text-[10px] font-bold text-primary">
                            {team.members.length} {team.members.length === 1 ? 'member' : 'members'}
                          </Text>
                        </Badge>
                      </CardHeader>
                      <CardContent className="gap-2 px-4">
                        {team.members.map((member, memberIndex) => (
                          <View key={member} className="flex-row items-center gap-2">
                            <View className="h-6 w-6 items-center justify-center rounded-lg bg-secondary">
                              <Text className="text-[10px] font-bold text-muted-foreground">
                                {memberIndex + 1}
                              </Text>
                            </View>
                            <Text className="flex-1 text-sm font-medium text-foreground">
                              {member}
                            </Text>
                          </View>
                        ))}
                      </CardContent>
                    </Card>
                  </Animated.View>
                ))}
              </View>

              <View className="mt-4 flex-row gap-3">
                <Button
                  variant="secondary"
                  className="h-12 flex-1 rounded-2xl"
                  onPress={() => generate(true)}
                  accessibilityLabel="Shuffle teams again"
                >
                  <Text className="font-bold">Shuffle again</Text>
                  <Text className="text-lg">↻</Text>
                </Button>
                <Button
                  variant="outline"
                  className="h-12 flex-1 rounded-2xl"
                  onPress={copyResults}
                  accessibilityLabel="Copy team results"
                >
                  <Text className="font-bold">Copy results</Text>
                </Button>
              </View>
              <Button
                variant="outline"
                className="mt-3 h-12 rounded-2xl"
                onPress={() => void shareResults()}
                accessibilityLabel="Share team results"
              >
                <Text className="font-bold">Share results</Text>
                <Text className="text-lg">↗</Text>
              </Button>
            </Animated.View>
          )}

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

export default TeamGeneratorScreen;
