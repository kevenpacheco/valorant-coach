import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mockMatches } from '../mocks/analyses.ts';
import { mockMatchDetails } from '../mocks/match.ts';
import { parseTimestamp, roundsLegend, sideSpans } from './matches.ts';
import type { RoundResult } from './types.ts';

const corrode = mockMatchDetails['2026-11-13-corrode']!;

const rounds = (total: number, lost: number[]): RoundResult[] =>
  Array.from({ length: total }, (_, i) => ({ number: i + 1, won: !lost.includes(i + 1) }));

describe('parseTimestamp', () => {
  it('converts MM:SS to seconds', () => {
    expect(parseTimestamp('04:16')).toBe(256);
    expect(parseTimestamp('00:05')).toBe(5);
  });

  it('accepts H:MM:SS', () => {
    expect(parseTimestamp('1:02:03')).toBe(3723);
  });
});

describe('sideSpans', () => {
  it('splits a 20-round match at the half', () => {
    expect(sideSpans(20, 'defense')).toEqual([
      { side: 'defense', from: 1, to: 12 },
      { side: 'attack', from: 13, to: 20 },
    ]);
  });

  it('keeps overtime out of the halves', () => {
    expect(sideSpans(26, 'attack')).toEqual([
      { side: 'attack', from: 1, to: 12 },
      { side: 'defense', from: 13, to: 24 },
    ]);
  });

  it('has a single span when the match ends in the first half', () => {
    expect(sideSpans(9, 'defense')).toEqual([{ side: 'defense', from: 1, to: 9 }]);
  });
});

describe('roundsLegend', () => {
  it('matches the legend drawn for Corrode', () => {
    expect(roundsLegend(corrode.rounds, corrode.roundDeaths, corrode.firstHalfSide)).toBe(
      'R1 a R12 na defesa, R13 a R20 no ataque. V = vitória, D = derrota. Você morreu nos 7 rounds perdidos.',
    );
  });

  it('says how many lost rounds had a death when not all of them did', () => {
    const deaths = [{ round: 3, timestamp: '04:16', description: '' }];
    expect(roundsLegend(rounds(20, [3, 5]), deaths, 'attack')).toContain('Você morreu em 1 dos 2 rounds perdidos.');
  });

  it('mentions overtime', () => {
    expect(roundsLegend(rounds(26, []), [], 'defense')).toContain('R25 em diante: prorrogação');
  });
});

const knownPrinciples = new Set(
  readFileSync(new URL('../../../../conhecimento/principios.md', import.meta.url), 'utf8').match(/\b[A-Z]+-\d{2}\b/g),
);
const withReports = Object.values(mockMatchDetails).filter((match) => match.reports.length > 0);

describe('mock match details', () => {
  it('has a detail for every match in the list', () => {
    expect(Object.keys(mockMatchDetails).sort()).toEqual(mockMatches.map((match) => match.id).sort());
  });

  it('has a full report for every finished match', () => {
    const ready = Object.values(mockMatchDetails).filter((match) => match.status === 'ready');
    expect(ready.length).toBeGreaterThan(1);
    expect(ready.every((match) => match.reports.length > 0 && match.aim && match.rounds.length > 0)).toBe(true);
  });

  it.each(withReports.map((match) => [match.id, match] as const))('%s: rounds match the score', (_id, match) => {
    expect(match.rounds.filter((round) => round.won)).toHaveLength(match.roundsWon);
    expect(match.rounds.filter((round) => !round.won)).toHaveLength(match.roundsLost);
  });

  it.each(withReports.map((match) => [match.id, match] as const))('%s: deaths only in lost rounds, in order', (_id, match) => {
    const lost = new Set(match.rounds.filter((round) => !round.won).map((round) => round.number));
    expect(match.roundDeaths.every((death) => lost.has(death.round))).toBe(true);
    const rounds = match.roundDeaths.map((death) => death.round);
    expect(rounds).toEqual([...rounds].sort((a, b) => a - b));
  });

  it.each(withReports.map((match) => [match.id, match] as const))('%s: only cites Principles that exist', (_id, match) => {
    const cited = match.reports.flatMap((report) => [...report.mistakes, ...report.strengths].flatMap((finding) => finding.principles));
    expect(cited.filter((id) => !knownPrinciples.has(id))).toEqual([]);
  });
});
