import { useEffect } from "react";
import type { Expedition, ExpeditionAction } from "../../game/expedition";
import ExpeditionLayout from "./ExpeditionLayout";
import { useWordSpeech } from "./useWordSpeech";

export interface ExpeditionScreenProps {
    game: Expedition;
    dictionary: string;
    best: number;
    dispatch: (action: ExpeditionAction) => void;
    onExit: () => void;
    autoPronounce: boolean;
    onAutoPronounceChange: (enabled: boolean) => void;
}

export default function ExpeditionScreen(props: ExpeditionScreenProps) {
    const { dispatch, autoPronounce, game: { phase, round } } = props;
    const { pronounce, speechError } = useWordSpeech(round.word.name, autoPronounce);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
            const target = event.target;
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, select, textarea"))) return;
            if (phase === "playing" && /^[a-z]$/i.test(event.key)) {
                event.preventDefault();
                dispatch({ type: "guess", letter: event.key });
            } else if (phase === "cleared" && event.key === "Enter") {
                if (target instanceof HTMLElement && target.closest("button, a")) return;
                event.preventDefault();
                dispatch({ type: "next" });
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [dispatch, phase]);

    return <ExpeditionLayout {...props} onPronounce={pronounce} speechError={speechError} />;
}
