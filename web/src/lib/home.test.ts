import { describe, expect, it } from 'vitest';
import { mockHome } from '../mocks/home.ts';
import { averages, matchResult, trend } from './home.ts';

describe('home', () => {
  it('averages the recent matches like the design', () => {
    expect(averages(mockHome.recentMatches)).toEqual({
      kills: 12,
      deaths: 14,
      assists: 8,
      acs: 164,
      hsPercent: 18,
      isolatedDeaths: 5,
    });
  });

  it('reads the result from the score', () => {
    expect(mockHome.recentMatches.map(matchResult)).toEqual(['win', 'loss', 'win', 'loss', 'win']);
  });

  it('judges the trend by what is better for the metric', () => {
    expect(trend(101, 164, 'higher')).toEqual({ direction: 'down', tone: 'bad' });
    expect(trend(6, 5, 'lower')).toEqual({ direction: 'up', tone: 'bad' });
    expect(trend(19, 18, 'higher')).toEqual({ direction: 'up', tone: 'good' });
    expect(trend(5, 5, 'lower')).toEqual({ direction: 'flat', tone: 'neutral' });
  });
});
