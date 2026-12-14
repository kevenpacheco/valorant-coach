import { describe, expect, it } from 'vitest';
import { mergeHome, mergeMatchDetail, mergeMatches, mergeProfile, rankName, slotStatus, toRoundDeath } from './riot.ts';
import type { RiotMatchSummary, RiotRoundDeath } from './types.ts';

const riot = (id: string, map = 'Bind'): RiotMatchSummary => ({
  id,
  startedAt: '2026-12-05T21:22:00Z',
  map,
  agent: 'Chamber',
  mode: 'competitive',
  rankTier: 15,
  roundsWon: 13,
  roundsLost: 7,
  kills: 21,
  deaths: 13,
  assists: 4,
  acs: 310,
  hsPercent: 37,
  isolatedDeaths: 10,
  tradedDeaths: 3,
});
const found = ['Abyss', 'Haven', 'Summit', 'Corrode', 'Bind', 'Split', 'Lotus', 'Ascent'].map((map, i) => riot(`m-${i}`, map));
const account = { riotAccount: { name: 'Nome', tag: 'TAG', rank: { tier: 15, name: 'Platinum 1', rr: 87 } } };

describe('riot + mocks', () => {
  it('keeps the made up status of each position', () => {
    expect(mergeMatches(found).map((match) => match.status)).toEqual([
      'running',
      'ready',
      'ready',
      'ready',
      'ready',
      'ready',
      'interrupted',
      'ready',
    ]);
    expect(slotStatus(0, 1)).toBe('ready');
  });

  it('shows the real numbers with the rank in Portuguese', () => {
    expect(mergeMatches(found)[0]).toMatchObject({ map: 'Abyss', acs: 310, mode: 'Competitivo', rankName: 'Platina 1' });
    expect(rankName(null)).toBe('Sem Rank');
  });

  it('puts the newest match in the running banner and the analysed ones below', () => {
    const home = mergeHome(account, found);
    expect(home.riotAccount?.rank).toEqual({ tier: 15, name: 'Platina 1', rr: 87 });
    expect(home.runningAnalysis).toMatchObject({ map: 'Abyss', agent: 'Chamber', step: 'video_log' });
    expect(home.recentMatches.map((match) => match.map)).toEqual(['Haven', 'Summit', 'Corrode', 'Bind', 'Split']);
    expect(home.focus).not.toBeNull();
  });

  it('is empty without matches, instead of showing made up advice', () => {
    expect(mergeHome({ riotAccount: null }, [])).toMatchObject({ runningAnalysis: null, focus: null, topMistake: null, recentMatches: [] });
  });

  it('keeps the made up findings on the real profile matches', () => {
    const profile = mergeProfile(account, found);
    expect(profile.matches).toHaveLength(5);
    expect(profile.matches[0]).toMatchObject({ map: 'Haven', tradedDeaths: 3 });
    expect(profile.findings.length).toBeGreaterThan(0);
  });

  it('keeps the made up report and aim on the match page, with the real rounds', () => {
    const detail = mergeMatchDetail(
      { ...riot('m-1'), adr: 200, firstHalfSide: 'attack', rounds: [{ number: 1, won: false }], roundDeaths: [] },
      1,
      8,
    );
    expect(detail).toMatchObject({ status: 'ready', adr: 200, firstHalfSide: 'attack', rounds: [{ number: 1, won: false }] });
    expect(detail.reports.map((report) => report.author)).toEqual(['claude', 'gemini']);
    expect(detail.aim).not.toBeNull();
  });

  it('writes the death like the made up ones', () => {
    const death: RiotRoundDeath = {
      round: 3,
      time: '0:46',
      killerAgent: 'Jett',
      weapon: 'Vandal',
      location: 'Meio Flor',
      distance: 11,
      traded: false,
      nearestAllyDistance: 30,
    };
    expect(toRoundDeath(death)).toEqual({ round: 3, timestamp: '00:46', description: 'Jett de Vandal em Meio Flor, aliado a 30 m' });
    expect(toRoundDeath({ ...death, nearestAllyDistance: null }).description).toBe('Jett de Vandal em Meio Flor, sem aliado vivo');
    expect(toRoundDeath({ ...death, traded: true }).description).toBe('Jett de Vandal em Meio Flor, trocada');
  });
});
