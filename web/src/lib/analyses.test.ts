import { describe, expect, it } from 'vitest';
import { mockMatches } from '../mocks/analyses.ts';
import { latestAnalysed } from './analyses.ts';

describe('analyses', () => {
  it('highlights the newest match with a finished analysis', () => {
    expect(latestAnalysed(mockMatches)?.map).toBe('Corrode');
  });

  it('highlights nothing while no analysis is finished', () => {
    expect(latestAnalysed(mockMatches.filter((match) => match.status !== 'ready'))).toBeUndefined();
  });

  it('lists the matches from the newest to the oldest', () => {
    const dates = mockMatches.map((match) => Date.parse(match.startedAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });
});
