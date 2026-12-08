import type { Dictionary } from "./dictionaries";
import type { Difficulty } from "./expedition";

function recordKey(dictionary: Dictionary, difficulty: Difficulty, teamSize: number) {
    return `pokemon-word-quest:best:${dictionary}:${difficulty}:team-${teamSize}`;
}

export function readBest(dictionary: Dictionary, difficulty: Difficulty, teamSize: number): number {
    try {
        const best = Number(localStorage.getItem(recordKey(dictionary, difficulty, teamSize)));
        return Number.isSafeInteger(best) && best > 0 ? best : 0;
    } catch {
        return 0;
    }
}

export function saveBest(dictionary: Dictionary, difficulty: Difficulty, teamSize: number, cleared: number) {
    try {
        if (cleared > readBest(dictionary, difficulty, teamSize)) {
            localStorage.setItem(recordKey(dictionary, difficulty, teamSize), String(cleared));
        }
    } catch {
        // Storage can be unavailable; the current run still works.
    }
}
