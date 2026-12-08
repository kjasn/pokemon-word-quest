export const PART_OF_SPEECH_LABELS = {
    noun: "名词",
    verb: "动词",
    adjective: "形容词",
    adverb: "副词",
    conjunction: "连词",
    preposition: "介词",
    interjection: "感叹词",
} as const;

export interface WordStudy {
    cue?: { text: string; partOfSpeech: keyof typeof PART_OF_SPEECH_LABELS };
    example?: { text: string; meaning: string; ili: string };
}

/** Base dictionary: qwerty-learner (GPL-3.0). Study data: OMW English and Chinese Open WordNet. */
export interface Word {
    name: string;
    trans: string[];
    usphone?: string;
    ukphone?: string;
    study?: WordStudy;
}
