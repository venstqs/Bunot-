import "server-only";

export type Score = { detective: number; ninja: number; consistent: number };
export type Guess = { guesserId: string; santaId: string; day: number };
export type ScoringInput = {
  playerIds: string[];
  /** Players whose real Santa has been shown. Nobody else's result may count yet. */
  shown: string[];
  santaOf: ReadonlyMap<string, string>;
  guesses: Guess[];
  hints: { giverId: string; day: number }[];
  hulaDays: number;
};

/** The last guess a player made, even if they skipped the last day. */
export function finalGuess(guesses: Guess[], playerId: string): string | null {
  const mine = guesses.filter((g) => g.guesserId === playerId).sort((a, b) => b.day - a.day);
  return mine[0]?.santaId ?? null;
}

export function score(input: ScoringInput): Map<string, Score> {
  const scores = new Map(
    input.playerIds.map((id): [string, Score] => [id, { detective: 0, ninja: 0, consistent: 0 }]),
  );
  for (const id of input.shown) {
    const santa = input.santaOf.get(id)!;
    const guesses = input.guesses.filter((g) => g.guesserId === id);
    const right = guesses.filter((g) => g.santaId === santa).length;
    if (finalGuess(guesses, id) === santa) scores.get(id)!.detective = 10 + 2 * (right - 1);
    scores.get(santa)!.ninja = 3 * (guesses.length - right);
    const hintDays = new Set(input.hints.filter((h) => h.giverId === santa).map((h) => h.day));
    if (input.hulaDays > 0 && hintDays.size >= input.hulaDays) scores.get(santa)!.consistent = 5;
  }
  return scores;
}
