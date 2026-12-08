import { PART_OF_SPEECH_LABELS, type Word, type WordStudy } from "../types/word.ts";

export const DICTIONARIES = { CET4: "CET-4", CET6: "CET-6" } as const;
export type Dictionary = keyof typeof DICTIONARIES;

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function isWord(value: unknown): value is Word {
    return isRecord(value) && typeof value.name === "string" && Array.isArray(value.trans)
        && value.trans.every((item: unknown) => typeof item === "string")
        && (!('usphone' in value) || typeof value.usphone === "string")
        && (!('ukphone' in value) || typeof value.ukphone === "string");
}

function readStudy(value: unknown): WordStudy | undefined {
    if (!isRecord(value)) return;
    const { cue, example } = value;
    const study: WordStudy = {};
    if (isRecord(cue) && typeof cue.text === "string" && cue.text.trim()
        && typeof cue.partOfSpeech === "string" && Object.prototype.hasOwnProperty.call(PART_OF_SPEECH_LABELS, cue.partOfSpeech)) {
        study.cue = { text: cue.text, partOfSpeech: cue.partOfSpeech as keyof typeof PART_OF_SPEECH_LABELS };
    }
    if (isRecord(example) && typeof example.text === "string" && example.text.trim()
        && typeof example.meaning === "string" && example.meaning.trim()
        && typeof example.ili === "string" && /^i\d+$/.test(example.ili)) {
        study.example = { text: example.text, meaning: example.meaning, ili: example.ili };
    }
    return study.cue || study.example ? study : undefined;
}

export function attachWordStudy(words: Word[], supplement: unknown): Word[] {
    if (!isRecord(supplement)) return words;
    return words.map((word) => {
        if (!Object.prototype.hasOwnProperty.call(supplement, word.name)) return word;
        const study = readStudy(supplement[word.name]);
        return study ? { ...word, study } : word;
    });
}

export async function loadDictionary(dictionary: Dictionary): Promise<Word[]> {
    const base = `${import.meta.env.BASE_URL}dictionaries/${dictionary}`;
    const [response, supplement] = await Promise.all([
        fetch(`${base}.json`),
        fetch(`${base}-study.json`).then((extra) => extra.ok ? extra.json() : null).catch(() => null),
    ]);
    if (!response.ok) throw new Error(`Dictionary request failed: ${response.status}`);
    const data: unknown = await response.json();
    if (!Array.isArray(data) || !data.length || !data.every(isWord)) {
        throw new Error("Invalid dictionary data");
    }
    return attachWordStudy(data, supplement);
}
