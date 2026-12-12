import { describe, expect, it } from 'vitest';
import { mockProfile } from '../mocks/profile.ts';
import { agentRecords, axisTicks, categoryOf, groupByCategory, mean, shortDate } from './profile.ts';
import type { ProfileFinding } from './types.ts';

describe('profile', () => {
  it('puts each finding in the category of its first Principle', () => {
    expect(categoryOf({ principles: ['POS-02', 'DEC-01', 'POS-03'] })).toBe('positioning');
    expect(categoryOf({ principles: ['DEC-10', 'DEC-02', 'UTIL-01'] })).toBe('decision');
    expect(categoryOf({ principles: ['UTIL-01'] })).toBe('utility');
    expect(categoryOf({ principles: ['XYZ-01'] })).toBeUndefined();
    expect(categoryOf({ principles: [] })).toBeUndefined();
  });

  it('groups the findings like the design, with every category present', () => {
    const groups = groupByCategory(mockProfile.findings);

    expect(groups.map((group) => [group.category, group.mistakes, group.strengths])).toEqual([
      ['aim', 1, 1],
      ['movement', 1, 0],
      ['positioning', 1, 1],
      ['decision', 2, 0],
      ['utility', 0, 1],
      ['economy', 0, 0],
      ['communication', 0, 0],
    ]);
  });

  it('lists mistakes before strengths, then the most frequent first', () => {
    const groups = groupByCategory(mockProfile.findings);

    expect(groups[0]!.items.map((item) => item.id)).toEqual(['E4', 'F2']);
    expect(groups[3]!.items.map((item) => item.id)).toEqual(['E2', 'E3']);

    const aim = (id: string, kind: ProfileFinding['kind'], appearances: number): ProfileFinding => ({
      ...mockProfile.findings[0]!,
      id,
      kind,
      appearances,
      principles: ['MIRA-01'],
    });
    const sorted = groupByCategory([aim('a', 'strength', 5), aim('b', 'mistake', 1), aim('c', 'mistake', 4)])[0]!.items;
    expect(sorted.map((item) => item.id)).toEqual(['c', 'b', 'a']);
  });

  it('counts the record of each agent, the most played first', () => {
    expect(agentRecords(mockProfile.matches)).toEqual([
      { agent: 'Omen', matches: 3, wins: 2, losses: 1, draws: 0 },
      { agent: 'Sova', matches: 1, wins: 0, losses: 1, draws: 0 },
      { agent: 'Cypher', matches: 1, wins: 1, losses: 0, draws: 0 },
    ]);
  });

  it('breaks a tie by the agent played most recently', () => {
    const records = agentRecords([...mockProfile.matches].reverse());
    expect(records.map((record) => record.agent)).toEqual(['Omen', 'Cypher', 'Sova']);
  });

  it('draws the vertical axis like the charts of the design', () => {
    expect(axisTicks(190, 100)).toEqual([0, 100, 200]);
    expect(axisTicks(21, 15)).toEqual([0, 15, 30]);
    expect(axisTicks(7, 4)).toEqual([0, 4, 8]);
    expect(axisTicks(5, 4)).toEqual([0, 4, 8]);
    expect(axisTicks(0, 4)).toEqual([0, 4, 8]);
    expect(axisTicks(9, 4)).toEqual([0, 4, 8, 12]);
  });

  it('averages like the Home page', () => {
    expect(mean([185, 190, 168, 176, 101])).toBe(164);
    expect(mean([18, 15, 21, 17, 19])).toBe(18);
  });
  it('shows a date without time on its own day, whatever the time zone', () => {
    expect(shortDate('2026-12-09')).toBe('09/12');
    expect(shortDate('2026-01-01')).toBe('01/01');
  });
});
