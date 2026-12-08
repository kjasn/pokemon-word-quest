import type { ReactNode, Ref } from "react";
import { nextHiddenIndex, type Expedition } from "../../game/expedition";
import { PART_OF_SPEECH_LABELS } from "../../types/word";
import styles from "./index.module.css";

interface WordCardProps {
    game: Expedition;
    outcome?: string;
    outcomeRef?: Ref<HTMLHeadingElement>;
    compact?: boolean;
    children?: ReactNode;
}

export default function WordCard({ game, outcome, outcomeRef, compact, children }: WordCardProps) {
    const { word, letters, shown } = game.round;
    const playing = game.phase === "playing";
    const current = playing && game.difficulty === "hard" ? nextHiddenIndex(game.round) : -1;
    const definitions = word.trans.map((entry) => entry.trim()).filter(Boolean);
    const { cue, example } = word.study ?? {};
    const firstDefinition = definitions[0]?.replace(/\s*(?:\[[^\]]+\]\s*)?\([a-z]+(?:&[a-z]+)*\.\)$/i, "").trim();
    const otherDefinitions = cue && cue.text === firstDefinition ? definitions.slice(1) : definitions;
    const partOfSpeech = cue && <span className={styles.partOfSpeech}>{PART_OF_SPEECH_LABELS[cue.partOfSpeech]}</span>;
    const mask = letters.map((letter, index) => shown[index] ? letter : "空格").join(" ");
    const phones = [
        { label: "美", value: word.usphone?.trim() },
        { label: "英", value: word.ukphone?.trim() },
    ].filter(({ value }) => value);

    return (
        <div className={styles.word} data-compact={compact || undefined}>
            {playing ? (
                <p className={styles.clue}>
                    {partOfSpeech}{" "}{cue?.text ?? definitions[0] ?? "暂无释义"}
                </p>
            ) : (
                <h3 className={styles.outcome} ref={outcomeRef} tabIndex={-1}>{outcome}</h3>
            )}
            <div className={styles.spelling}>
                {playing ? (
                    <div className={styles.letters} role="img" aria-label={`单词词格：${mask}`}>
                        {letters.map((letter, index) => (
                            <span className={styles.letter} data-current={index === current || undefined} data-revealed={shown[index] || undefined} key={index} aria-hidden="true">
                                {shown[index] ? letter : ""}
                            </span>
                        ))}
                    </div>
                ) : (
                    <p className={styles.answer} lang="en">{word.name}</p>
                )}
            </div>
            {!playing && (
                <>
                    {phones.length > 0 && (
                        <div className={styles.phones} role="group" aria-label="音标">
                            {phones.map(({ label, value }) => <span key={label}>{label} {value}</span>)}
                        </div>
                    )}
                    <div className={styles.definitions}>
                        {cue && <p className={styles.resultCue}>{partOfSpeech}{" "}{cue.text}</p>}
                        {otherDefinitions.map((entry, index) => <p key={index}>{entry}</p>)}
                        {!cue && !definitions.length && <p>暂无释义</p>}
                    </div>
                    {example && (
                        <section className={styles.example} aria-label="例句">
                            <p className={styles.exampleLabel}>例句 · {example.meaning}</p>
                            <p lang="en" className={styles.exampleText}>{example.text}</p>
                        </section>
                    )}
                </>
            )}
            {children}
        </div>
    );
}

export function WordActions({ onPronounce, compact, children }: {
    onPronounce: () => void;
    compact?: boolean;
    children?: ReactNode;
}) {
    return (
        <div
            className={compact ? styles.commands : styles.actions}
            role={compact ? "group" : undefined}
            aria-label={compact ? "战斗指令" : undefined}
        >
            <button
                type="button"
                className={styles.pronounce}
                title="按空格键或 Ctrl+J 听发音"
                aria-keyshortcuts="Space Control+J"
                onClick={onPronounce}
            >
                <span className={styles.speaker} aria-hidden="true" /> {compact ? "发音" : "听发音"}
                {!compact && <kbd className={styles.keyHint} aria-hidden="true">空格</kbd>}
            </button>
            {children}
        </div>
    );
}
