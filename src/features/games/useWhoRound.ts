import { useEffect, useMemo, useState } from 'react';
import { useGamesData, type GameMon } from './data';
import { loadState, saveState, todayKey } from './daily';
import { scrollToGameTop } from './scroll';
import {
  MAX_TRIES,
  dailyTarget,
  poolFor,
  randomTarget,
  type Scope,
  type WhoMode,
} from './whos-that';

export interface WhoRound {
  target: number;
  guesses: number[];
  done: boolean;
  won: boolean;
}

/**
 * Today's saved round, if any, even when the rules changed during the day (a new release can pick
 * another daily answer): nobody loses a game in progress. Otherwise a new round.
 */
export function restoreRound(
  saved: WhoRound | null,
  daily: GameMon,
  byId: Map<number, GameMon> | undefined,
): WhoRound {
  if (saved && byId?.has(saved.target)) return saved;
  return { target: daily.id, guesses: [], done: false, won: false };
}

/**
 * The round of "Quem é esse Pokémon?" or Dailymon: today's challenge (saved on this device) or a
 * free round after it (not saved). Changing the Pokédex loads that Pokédex's saved round.
 */
export function useWhoRound(mode: WhoMode, scope: Scope) {
  const { data, isError } = useGamesData();
  const [free, setFree] = useState<WhoRound | null>(null);
  const day = todayKey();
  // Saved under the names from when both games were one: today's progress carries over.
  const key = `quem-e:${day}:${mode}:${scope}`;

  const daily = useMemo(
    () => (data ? dailyTarget(data, mode, scope, day) : null),
    [data, mode, scope, day],
  );
  const [round, setRound] = useState<WhoRound | null>(null);
  useEffect(() => {
    if (!daily) return;
    setRound(restoreRound(loadState<WhoRound>(key), daily, data?.byId));
    setFree(null);
  }, [daily, key, data]);
  useEffect(() => {
    if (round) saveState(key, round);
  }, [round, key]);

  const pool = useMemo(() => (data ? poolFor(data, scope, mode) : []), [data, scope, mode]);
  const current = free ?? round;
  const target: GameMon | undefined = current ? data?.byId.get(current.target) : undefined;
  const guessed = (current?.guesses ?? [])
    .map((id) => data?.byId.get(id))
    .filter((m): m is GameMon => !!m);
  const tries = MAX_TRIES[mode];

  const guess = (mon: GameMon) => {
    if (!current || current.done || !target) return;
    const guesses = [...current.guesses, mon.id];
    const won = mon.id === target.id;
    const next = { ...current, guesses, won, done: won || guesses.length >= tries };
    if (free) setFree(next);
    else setRound(next);
  };
  const playFree = () => {
    if (data)
      setFree({ target: randomTarget(data, mode, scope).id, guesses: [], done: false, won: false });
    scrollToGameTop();
  };
  const backToDaily = () => {
    setFree(null);
    scrollToGameTop();
  };

  return {
    data,
    isError,
    day,
    key,
    pool,
    current,
    target,
    guessed,
    tries,
    free: !!free,
    guess,
    playFree,
    backToDaily,
  };
}
