export type TeamMode = 'teamCount' | 'teamSize';

export interface GeneratedTeam {
  id: number;
  members: string[];
}

export interface TeamGeneratorSnapshot {
  participants: string[];
  mode: TeamMode;
  teamCountInput: string;
  teamSizeInput: string;
  teams: GeneratedTeam[];
  resultsVersion: number;
}

const TEAM_GENERATOR_SNAPSHOT_VERSION = 1;

export function serializeTeamGeneratorSnapshot(snapshot: TeamGeneratorSnapshot): string {
  return JSON.stringify({ version: TEAM_GENERATOR_SNAPSHOT_VERSION, ...snapshot });
}

export function parseTeamGeneratorSnapshot(value: string | null): TeamGeneratorSnapshot | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object') return null;

    const data = parsed as Record<string, unknown>;
    if (
      data.version !== TEAM_GENERATOR_SNAPSHOT_VERSION ||
      !Array.isArray(data.participants) ||
      !data.participants.every(
        (participant): participant is string => typeof participant === 'string'
      ) ||
      (data.mode !== 'teamCount' && data.mode !== 'teamSize') ||
      typeof data.teamCountInput !== 'string' ||
      typeof data.teamSizeInput !== 'string' ||
      !Number.isInteger(data.resultsVersion) ||
      (data.resultsVersion as number) < 0 ||
      !Array.isArray(data.teams)
    ) {
      return null;
    }

    const teams: GeneratedTeam[] = [];
    for (const [index, rawTeam] of data.teams.entries()) {
      if (!rawTeam || typeof rawTeam !== 'object') return null;

      const teamData = rawTeam as Record<string, unknown>;
      const members = teamData.members;
      if (
        teamData.id !== index + 1 ||
        !Array.isArray(members) ||
        !members.every((member: unknown): member is string => typeof member === 'string')
      ) {
        return null;
      }

      teams.push({
        id: index + 1,
        members,
      });
    }

    const participants = data.participants as string[];
    const teamMembers = teams.flatMap(team => team.members);
    if (
      teams.length > 0 &&
      (teams.length < 2 ||
        teamMembers.length !== participants.length ||
        new Set(teamMembers).size !== participants.length ||
        teamMembers.some(member => !participants.includes(member)))
    ) {
      return null;
    }

    return {
      participants,
      mode: data.mode,
      teamCountInput: data.teamCountInput,
      teamSizeInput: data.teamSizeInput,
      teams,
      resultsVersion: data.resultsVersion as number,
    };
  } catch {
    return null;
  }
}

export interface AddedParticipants {
  added: string[];
  duplicatesSkipped: number;
}

export const normalizeParticipantName = (name: string) => name.trim().replace(/\s+/g, ' ');

export function addParticipantNames(existing: readonly string[], input: string): AddedParticipants {
  const knownNames = new Set(existing.map(name => normalizeParticipantName(name).toLowerCase()));
  const added: string[] = [];
  let duplicatesSkipped = 0;

  input.split(/[,\r\n]+/).forEach(rawName => {
    const name = normalizeParticipantName(rawName);
    if (!name) return;

    const key = name.toLowerCase();
    if (knownNames.has(key)) {
      duplicatesSkipped += 1;
      return;
    }

    knownNames.add(key);
    added.push(name);
  });

  return { added, duplicatesSkipped };
}

export type RenameParticipantError = 'empty' | 'duplicate' | 'multiple';

export interface RenamedParticipants {
  participants: string[];
  error: RenameParticipantError | null;
}

export function renameParticipantName(
  participants: readonly string[],
  currentName: string,
  requestedName: string
): RenamedParticipants {
  const name = normalizeParticipantName(requestedName);
  if (!name) return { participants: [...participants], error: 'empty' };
  if (/[,\r\n]/.test(name)) {
    return { participants: [...participants], error: 'multiple' };
  }
  if (
    participants.some(
      participant =>
        participant !== currentName &&
        normalizeParticipantName(participant).toLowerCase() === name.toLowerCase()
    )
  ) {
    return { participants: [...participants], error: 'duplicate' };
  }

  return {
    participants: participants.map(participant =>
      participant === currentName ? name : participant
    ),
    error: null,
  };
}

export function removeParticipantName(
  participants: readonly string[],
  participantToRemove: string
): string[] {
  return participants.filter(participant => participant !== participantToRemove);
}

export function fisherYatesShuffle<T>(
  values: readonly T[],
  random: () => number = Math.random
): T[] {
  const shuffled = [...values];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.min(Math.floor(random() * (index + 1)), index);
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }

  return shuffled;
}

export function getBalancedTeamSizes(
  participantCount: number,
  mode: TeamMode,
  requestedValue: number
): number[] {
  if (!Number.isInteger(participantCount) || participantCount < 2) return [];
  if (!Number.isInteger(requestedValue)) return [];

  const teamCount =
    mode === 'teamCount' ? requestedValue : Math.ceil(participantCount / requestedValue);

  if (teamCount < 2 || teamCount > participantCount) return [];
  if (mode === 'teamSize' && (requestedValue < 1 || requestedValue >= participantCount)) {
    return [];
  }

  const baseSize = Math.floor(participantCount / teamCount);
  const extraMembers = participantCount % teamCount;

  return Array.from({ length: teamCount }, (_, index) => baseSize + (index < extraMembers ? 1 : 0));
}

export function createTeams(
  participants: readonly string[],
  mode: TeamMode,
  requestedValue: number,
  random: () => number = Math.random
): GeneratedTeam[] {
  const teamSizes = getBalancedTeamSizes(participants.length, mode, requestedValue);
  if (teamSizes.length < 2) return [];

  const shuffledParticipants = fisherYatesShuffle(participants, random);
  const teams = teamSizes.map((_, index) => ({
    id: index + 1,
    members: [] as string[],
  }));

  shuffledParticipants.forEach((participant, index) => {
    teams[index % teams.length].members.push(participant);
  });

  return teams;
}

function assignmentKey(teams: readonly GeneratedTeam[]): string {
  return teams.map(team => team.id + ':' + [...team.members].sort().join('|')).join('||');
}

export function createDifferentTeams(
  participants: readonly string[],
  mode: TeamMode,
  requestedValue: number,
  previousTeams: readonly GeneratedTeam[],
  random: () => number = Math.random
): GeneratedTeam[] {
  const previousKey = assignmentKey(previousTeams);

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const nextTeams = createTeams(participants, mode, requestedValue, random);
    if (nextTeams.length === 0 || assignmentKey(nextTeams) !== previousKey) {
      return nextTeams;
    }
  }

  const shuffledFallback = previousTeams.map(team => ({
    id: team.id,
    members: [...team.members],
  }));

  if (shuffledFallback.length > 1) {
    const firstMember = shuffledFallback[0].members[0];
    const secondMember = shuffledFallback[1].members[0];
    if (firstMember !== undefined && secondMember !== undefined) {
      shuffledFallback[0].members[0] = secondMember;
      shuffledFallback[1].members[0] = firstMember;
      return shuffledFallback;
    }
  }

  if (shuffledFallback.length === 1 && shuffledFallback[0].members.length > 1) {
    shuffledFallback[0].members.reverse();
    return shuffledFallback;
  }

  return createTeams(participants, mode, requestedValue, random);
}

export function formatTeamResults(teams: readonly GeneratedTeam[]): string {
  return teams
    .map(team => 'Team ' + team.id + ':\n' + team.members.map(member => '- ' + member).join('\n'))
    .join('\n\n');
}
