import type { Word } from "../types/word.ts";
import { isValidTeam, type Pokemon } from "./team.ts";

export const FIRST_CENTER_DISTANCE = 4;
export const MAX_CENTER_DISTANCE = 8;

export const DIFFICULTIES = {
    easy: { label: "简单", description: "猜中一个字母，揭开它的所有位置。", hints: 3 },
    normal: { label: "普通", description: "猜中一个字母，只揭开一个位置。", hints: 2 },
    hard: { label: "困难", description: "从左到右，按顺序拼出整个单词。", hints: 1 },
} as const;

export type Difficulty = keyof typeof DIFFICULTIES;
export type KeyState = "available" | "used" | "wrong";

type Round = {
    word: Word;
    letters: string[];
    shown: boolean[];
    wrong: string[];
};

export type Expedition = {
    difficulty: Difficulty;
    team: readonly Pokemon[];
    deck: Word[];
    round: Round;
    phase: "playing" | "cleared" | "lost" | "complete";
    cleared: number;
    remaining: number;
    hints: number;
    lastMiss: string | null;
};

export type ExpeditionAction = { type: "guess"; letter: string } | { type: "hint" } | { type: "next" };

const isLetter = (char: string) => /^[a-z]$/i.test(char);

function makeRound(word: Word): Round {
    const letters = Array.from(word.name);
    return { word, letters, shown: letters.map((char) => !isLetter(char)), wrong: [] };
}

export function createExpedition(
    words: Word[],
    difficulty: Difficulty,
    team: readonly Pokemon[],
    random = Math.random,
): Expedition | null {
    if (!isValidTeam(team)) return null;
    const seen = new Set<string>();
    const deck = words.filter(({ name }) => {
        const key = name.toLowerCase();
        if (!/[a-z]/i.test(key) || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
    if (!deck.length) return null;

    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const opener = deck.findIndex(({ name }) => /^[a-z]{4,7}$/i.test(name));
    if (opener > 0) [deck[0], deck[opener]] = [deck[opener], deck[0]];

    return {
        difficulty,
        team: [...team],
        deck,
        round: makeRound(deck[0]),
        phase: "playing",
        cleared: 0,
        remaining: team.length,
        hints: DIFFICULTIES[difficulty].hints,
        lastMiss: null,
    };
}

export function stagesUntilCenter(cleared: number): number {
    let stagesOnLeg = cleared;
    for (let leg = FIRST_CENTER_DISTANCE; leg < MAX_CENTER_DISTANCE; leg++) {
        if (stagesOnLeg < leg) return leg - stagesOnLeg;
        stagesOnLeg -= leg;
    }
    return MAX_CENTER_DISTANCE - (stagesOnLeg % MAX_CENTER_DISTANCE);
}

export function isAtCenter(game: Expedition): boolean {
    return game.phase === "cleared" && game.cleared > 0 && stagesUntilCenter(game.cleared - 1) === 1;
}

export function getRoundHealth(round: Round) {
    return {
        max: round.letters.filter(isLetter).length,
        remaining: round.shown.filter((visible) => !visible).length,
    };
}

export function nextHiddenIndex(round: Round): number {
    return round.shown.indexOf(false);
}

export function getKeyState(game: Expedition, letter: string): KeyState {
    const key = letter.toLowerCase();
    if (game.round.wrong.includes(key)) return "wrong";
    if (game.difficulty === "hard") return "available";

    const matching = game.round.letters.flatMap((char, index) =>
        char.toLowerCase() === key ? [index] : [],
    );
    return matching.length && matching.every((index) => game.round.shown[index])
        ? "used"
        : "available";
}

function reveal(game: Expedition, index: number): Expedition {
    const letter = game.round.letters[index].toLowerCase();
    const shown = game.round.shown.map(
        (visible, i) =>
            visible ||
            i === index ||
            (game.difficulty === "easy" && game.round.letters[i].toLowerCase() === letter),
    );
    const round = { ...game.round, shown, wrong: game.difficulty === "hard" ? [] : game.round.wrong };
    if (shown.includes(false)) return { ...game, round, lastMiss: null };

    const cleared = game.cleared + 1;
    const phase = cleared === game.deck.length ? "complete" : "cleared";
    return {
        ...game,
        round,
        cleared,
        phase,
        remaining: isAtCenter({ ...game, cleared, phase }) ? game.team.length : game.remaining,
        lastMiss: null,
    };
}

export function expeditionReducer(game: Expedition, action: ExpeditionAction): Expedition {
    if (action.type === "next") {
        if (game.phase !== "cleared") return game;
        return { ...game, phase: "playing", round: makeRound(game.deck[game.cleared]), lastMiss: null };
    }
    if (game.phase !== "playing") return game;

    const next = nextHiddenIndex(game.round);
    if (action.type === "hint") {
        if (!game.hints) return game;
        return reveal({ ...game, hints: game.hints - 1 }, next);
    }

    const letter = action.letter.toLowerCase();
    if (!isLetter(letter) || getKeyState(game, letter) !== "available") return game;

    const index = game.difficulty === "hard"
        ? (game.round.letters[next].toLowerCase() === letter ? next : -1)
        : game.round.letters.findIndex((char, i) => !game.round.shown[i] && char.toLowerCase() === letter);
    if (index >= 0) return reveal(game, index);

    const remaining = game.remaining - 1;
    return {
        ...game,
        remaining,
        phase: remaining === 0 ? "lost" : "playing",
        lastMiss: letter,
        round: { ...game.round, wrong: [...game.round.wrong, letter] },
    };
}
