import type { GameMon, GamesIndex } from './data';
import { seededRandom } from './daily';
import { buildConditions, rarity, type Condition } from './sudomon';

/*
 * Pokrillion: a few questions with many right answers. One answer per question; the rarer it
 * is (the same rarity as Sudomon: how little known the Pokémon is and how easy it is to forget
 * that it fits), the more it scores. A wrong answer scores nothing.
 */

export interface Question {
  /** One or two conditions; an answer must meet all of them. */
  conditions: Condition[];
}

/** From easy to hard: single conditions, then pairs, then pairs with a hard condition. */
const PLAN = [
  { size: 1, hard: false, min: 25, max: 260 },
  { size: 1, hard: false, min: 25, max: 260 },
  { size: 2, hard: false, min: 12, max: 120 },
  { size: 2, hard: false, min: 12, max: 120 },
  { size: 2, hard: true, min: 8, max: 90 },
  { size: 2, hard: true, min: 8, max: 90 },
];

export const QUESTIONS = PLAN.length;
/** Every question has at least one answer this well known (fame percentile). */
const KNOWN = 45;

export const meets = (question: Question, mon: GameMon) =>
  question.conditions.every((c) => c.test(mon));

/** 0 (everyone thinks of it) to 100 (almost nobody would). */
export function questionRarity(mon: GameMon, question: Question) {
  const [a, b = a] = question.conditions;
  return rarity(mon, a, b);
}

/** Valid answers, rarest first. */
export function questionAnswers(pool: GameMon[], question: Question) {
  return pool
    .filter((m) => meets(question, m))
    .sort((a, b) => questionRarity(b, question) - questionRarity(a, question));
}

/** The same seed always gives the same questions. */
export function buildQuestions(data: GamesIndex, seed: string): Question[] {
  const random = seededRandom(`pokrillion:${seed}`);
  const all = buildConditions(data);
  // Each kind gets the same chance, however many conditions it has (there are many abilities).
  const kindSize = new Map<string, number>();
  for (const c of all) kindSize.set(c.kind, (kindSize.get(c.kind) ?? 0) + 1);
  const ordered = (list: Condition[]) =>
    list
      .map((c) => ({ c, key: Math.pow(random(), kindSize.get(c.kind)!) }))
      .sort((a, b) => b.key - a.key)
      .map(({ c }) => c);

  const usedIds = new Set<string>();
  const kindUses = new Map<string, number>();
  const free = (c: Condition) =>
    !usedIds.has(c.id) && (kindUses.get(c.kind) ?? 0) < (c.kind === 'type' ? 3 : 2);
  const fits = (conditions: Condition[], step: (typeof PLAN)[number]) => {
    const valid = data.pokemon.filter((m) => conditions.every((c) => c.test(m)));
    return (
      valid.length >= step.min && valid.length <= step.max && valid.some((m) => m.fame >= KNOWN)
    );
  };

  const questions: Question[] = [];
  for (const step of PLAN) {
    let found: Condition[] | null = null;
    const normal = all.filter((c) => !c.hard && free(c));
    const firsts = ordered(step.hard ? all.filter((c) => c.hard && free(c)) : normal);
    for (const a of firsts) {
      if (step.size === 1) {
        if (fits([a], step)) found = [a];
      } else {
        const partner = ordered(normal).find(
          (b) => b.id !== a.id && b.kind !== a.kind && fits([a, b], step),
        );
        if (partner) found = random() < 0.5 ? [a, partner] : [partner, a];
      }
      if (found) break;
    }
    if (!found) throw new Error('No Pokrillion question found for this seed.');
    for (const c of found) {
      usedIds.add(c.id);
      kindUses.set(c.kind, (kindUses.get(c.kind) ?? 0) + 1);
    }
    questions.push({ conditions: found });
  }
  return questions;
}
