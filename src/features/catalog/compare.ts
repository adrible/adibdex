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
  /** Species number: forms (Megas, regional) take its Pokédex colour. */
  baseId: z.number().int().positive().optional(),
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

/**
 * Pairs where one Pokémon's own types hit another for ×2 or more, with the attacking type and
 * the defender's type that takes the hit (Venusaur's Grass on Blastoise's Water).
 */
export function typeEdges(picked: ComparedPokemon[]) {
  return picked.flatMap((attacker) =>
    picked
      .filter((defender) => defender !== attacker)
      .map((defender) => {
        const [attackType, multiplier] = attacker.types
          .map((t) => [t, typeMultiplier(t, defender.types)] as const)
          .reduce((best, next) => (next[1] > best[1] ? next : best));
        const defenderType =
          defender.types.find((t) => typeMultiplier(attackType, [t]) > 1) ?? defender.types[0];
        return { attacker, defender, multiplier, attackType, defenderType };
      })
      .filter((edge) => edge.multiplier >= 2),
  );
}

/**
 * Shades of each Pokédex colour (PokeAPI species colour), as HSL triplets for the light and the
 * night screen. Two blue Pokémon get two different blues.
 */
const POKEDEX_SHADES: Record<string, { light: string[]; dark: string[] }> = {
  red: {
    light: ['0 74% 46%', '350 70% 36%', '12 85% 52%', '0 55% 30%'],
    dark: ['0 85% 66%', '350 80% 76%', '15 90% 62%', '0 70% 82%'],
  },
  blue: {
    light: ['215 80% 42%', '195 85% 32%', '232 60% 56%', '205 70% 24%'],
    dark: ['210 90% 66%', '192 85% 58%', '230 85% 78%', '200 60% 82%'],
  },
  green: {
    light: ['140 60% 28%', '95 55% 32%', '165 70% 26%', '120 40% 42%'],
    dark: ['140 60% 56%', '90 60% 60%', '162 60% 50%', '120 50% 74%'],
  },
  yellow: {
    light: ['45 95% 40%', '32 95% 44%', '55 90% 34%', '40 75% 28%'],
    dark: ['48 95% 60%', '36 95% 62%', '58 85% 62%', '45 80% 78%'],
  },
  purple: {
    light: ['275 55% 42%', '258 50% 52%', '292 60% 34%', '248 40% 36%'],
    dark: ['280 75% 76%', '258 75% 72%', '295 70% 68%', '248 70% 84%'],
  },
  pink: {
    light: ['330 70% 50%', '345 75% 58%', '315 55% 44%', '335 55% 36%'],
    dark: ['330 80% 74%', '345 85% 80%', '315 70% 70%', '335 70% 64%'],
  },
  brown: {
    light: ['25 55% 34%', '35 50% 42%', '15 45% 28%', '30 35% 50%'],
    dark: ['28 60% 60%', '36 55% 68%', '18 55% 54%', '30 45% 76%'],
  },
  gray: {
    light: ['215 12% 40%', '200 8% 50%', '230 12% 30%', '210 6% 58%'],
    dark: ['215 15% 70%', '200 10% 82%', '230 15% 60%', '210 8% 90%'],
  },
  white: {
    light: ['210 12% 58%', '40 18% 52%', '200 18% 46%', '0 0% 40%'],
    dark: ['0 0% 96%', '40 35% 86%', '200 35% 88%', '0 0% 78%'],
  },
  black: {
    light: ['220 25% 14%', '250 20% 26%', '200 25% 20%', '0 0% 32%'],
    dark: ['220 10% 58%', '250 15% 66%', '200 15% 52%', '0 0% 70%'],
  },
};
const FALLBACK_SHADES = ['0 74% 44%', '222 70% 30%', '145 63% 27%', '280 55% 42%'];
const FALLBACK_SHADES_DARK = ['0 85% 66%', '205 90% 66%', '140 60% 56%', '280 75% 76%'];

/** One colour per picked Pokémon, from its Pokédex colour; repeats get another shade. */
export function pokedexShades(colors: (string | null | undefined)[], dark: boolean) {
  const seen = new Map<string, number>();
  return colors.map((color, i) => {
    const shades = color ? POKEDEX_SHADES[color] : undefined;
    if (!shades || !color) return (dark ? FALLBACK_SHADES_DARK : FALLBACK_SHADES)[i];
    const n = seen.get(color) ?? 0;
    seen.set(color, n + 1);
    const list = dark ? shades.dark : shades.light;
    return list[n % list.length];
  });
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
