import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import type { PokemonBasic } from '@/lib/pokeapi';
import { readSessionJson, writeStorage } from '@/lib/session-storage';
import { typeMultiplier } from '@/lib/type-effectiveness';

/** Gabriel: up to four; the fifth card cannot be picked. */
export const COMPARE_LIMIT = 4;
const STORAGE_KEY = 'adibdex:comparar:v1';

const stat = z.number().finite().nonnegative();
const pickedSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  sprite: z.string(),
  spriteShiny: z.string(),
  types: z.array(z.string()).min(1).max(2),
  abilities: z.array(z.object({ name: z.string(), isHidden: z.boolean() })).default([]),
  stats: z.object({ hp: stat, attack: stat, defense: stat, spAtk: stat, spDef: stat, speed: stat }),
  height: stat.default(0),
  weight: stat.default(0),
});
export type ComparedPokemon = z.infer<typeof pickedSchema>;

export const STAT_KEYS = ['hp', 'attack', 'defense', 'spAtk', 'spDef', 'speed'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export const statTotal = (p: ComparedPokemon) => STAT_KEYS.reduce((sum, k) => sum + p.stats[k], 0);

/** Pairs where one Pokémon's own types hit another for ×2 or more. */
export function typeEdges(picked: ComparedPokemon[]) {
  return picked.flatMap((attacker) =>
    picked
      .filter((defender) => defender !== attacker)
      .map((defender) => ({
        attacker,
        defender,
        multiplier: Math.max(...attacker.types.map((t) => typeMultiplier(t, defender.types))),
      }))
      .filter((edge) => edge.multiplier >= 2),
  );
}

function toCompared(pokemon: PokemonBasic): ComparedPokemon | null {
  const parsed = pickedSchema.safeParse(pokemon);
  return parsed.success ? parsed.data : null;
}

function loadPicked(): ComparedPokemon[] {
  const parsed = z.array(pickedSchema).max(COMPARE_LIMIT).safeParse(readSessionJson(STORAGE_KEY));
  return parsed.success ? parsed.data : [];
}

/** Selection survives moving between grids (e.g. Kanto, then Paldea) within the visit. */
export function useCompareSelection() {
  const [picked, setPicked] = useState(loadPicked);
  useEffect(() => writeStorage(STORAGE_KEY, JSON.stringify(picked)), [picked]);

  const toggle = useCallback((pokemon: PokemonBasic) => {
    setPicked((current) => {
      if (current.some((p) => p.id === pokemon.id)) {
        return current.filter((p) => p.id !== pokemon.id);
      }
      const entry = toCompared(pokemon);
      return entry && current.length < COMPARE_LIMIT ? [...current, entry] : current;
    });
  }, []);
  const remove = useCallback((id: number) => setPicked((c) => c.filter((p) => p.id !== id)), []);
  const clear = useCallback(() => setPicked([]), []);
  return { picked, toggle, remove, clear };
}
