import { describe, expect, it } from '@jest/globals';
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
} from './teamGenerator';

const participants = [
  'Rahul',
  'Aman',
  'Priyanshu',
  'Rohan',
  'Ankit',
  'Vivek',
  'Neha',
  'Sara',
  'Kiran',
  'Maya',
];

describe('participant management', () => {
  it('adds comma and newline separated names and skips duplicates', () => {
    const result = addParticipantNames(['Rahul'], 'Aman, Priyanshu\n aman \nRohan,,');

    expect(result).toEqual({
      added: ['Aman', 'Priyanshu', 'Rohan'],
      duplicatesSkipped: 1,
    });
  });

  it('removes one participant without changing the others', () => {
    expect(removeParticipantName(['Rahul', 'Aman', 'Neha'], 'Aman')).toEqual(['Rahul', 'Neha']);
  });

  it('renames a participant and rejects empty or duplicate names', () => {
    const renamed = renameParticipantName(['Rahul', 'Aman'], 'Rahul', ' Rahul Kumar ');

    expect(renamed).toEqual({
      participants: ['Rahul Kumar', 'Aman'],
      error: null,
    });
    expect(renameParticipantName(['Rahul', 'Aman'], 'Rahul', '  ').error).toBe('empty');
    expect(renameParticipantName(['Rahul', 'Aman'], 'Rahul', 'aman').error).toBe('duplicate');
  });
});

describe('team distribution', () => {
  it.each([2, 3, 4])('balances 10 participants across %i teams', teamCount => {
    const teams = createTeams(participants, 'teamCount', teamCount, () => 0.4);
    const sizes = teams.map(team => team.members.length);
    const assignedParticipants = teams.flatMap(team => team.members).sort();

    expect(teams).toHaveLength(teamCount);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    expect(assignedParticipants).toEqual([...participants].sort());
  });

  it('balances a target of 3 members across four teams for 10 participants', () => {
    expect(getBalancedTeamSizes(10, 'teamSize', 3)).toEqual([3, 3, 2, 2]);
  });

  it('does not create more teams than participants', () => {
    expect(createTeams(['Rahul', 'Aman'], 'teamCount', 3)).toEqual([]);
  });

  it('changes the arrangement when shuffling again', () => {
    const firstTeams = createTeams(participants, 'teamCount', 2, () => 0);
    const nextTeams = createDifferentTeams(participants, 'teamCount', 2, firstTeams, () => 0);
    const membership = (teams: typeof firstTeams) =>
      teams.map(team => [...team.members].sort().join('|')).join('||');

    expect(membership(nextTeams)).not.toBe(membership(firstTeams));
    expect(nextTeams.flatMap(team => team.members).sort()).toEqual([...participants].sort());
  });

  it('formats results as labeled teams with one member per line', () => {
    expect(
      formatTeamResults([
        { id: 1, members: ['Rahul', 'Aman'] },
        { id: 2, members: ['Rohan'] },
      ])
    ).toBe('Team 1:\n- Rahul\n- Aman\n\nTeam 2:\n- Rohan');
  });
});

describe('team setup persistence', () => {
  it('restores participants, configuration, and generated teams from storage data', () => {
    const snapshot = {
      participants: ['Rahul', 'Aman', 'Priyanshu'],
      mode: 'teamCount' as const,
      teamCountInput: '2',
      teamSizeInput: '3',
      teams: [
        { id: 1, members: ['Rahul', 'Priyanshu'] },
        { id: 2, members: ['Aman'] },
      ],
      resultsVersion: 1,
    };

    expect(parseTeamGeneratorSnapshot(serializeTeamGeneratorSnapshot(snapshot))).toEqual(snapshot);
  });

  it('ignores an invalid saved team assignment', () => {
    const snapshot = {
      version: 1,
      participants: ['Rahul', 'Aman'],
      mode: 'teamCount',
      teamCountInput: '2',
      teamSizeInput: '3',
      teams: [{ id: 1, members: ['Rahul', 'Rahul'] }],
      resultsVersion: 1,
    };

    expect(parseTeamGeneratorSnapshot(JSON.stringify(snapshot))).toBeNull();
  });
});
