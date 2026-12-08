import { useCallback, useEffect, useRef, useState } from "react";

function pickVoice(voices: SpeechSynthesisVoice[]) {
    const english = voices.filter((voice) => voice.localService && /^en(?:[-_]|$)/i.test(voice.lang));
    const us = english.filter((voice) => /^en[-_]us$/i.test(voice.lang));
    const enhanced = (voice: SpeechSynthesisVoice) => /enhanced|premium|natural/i.test(voice.name);
    return us.find(enhanced) ?? english.find(enhanced) ?? us[0] ?? english[0];
}

export function useWordSpeech(word: string, autoPronounce: boolean, delay: number, onSpeak: () => void) {
    const visitedWord = useRef<string | null>(null);
    const activeUtterance = useRef<SpeechSynthesisUtterance | null>(null);
    const [failure, setFailure] = useState<{ word: string; message: string } | null>(null);

    const speak = useCallback((automatic: boolean) => {
        visitedWord.current = word;
        onSpeak();
        const synth = window.speechSynthesis;
        const reportFailure = (message: string) => setFailure({ word, message });
        if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
            reportFailure("当前浏览器不支持发音，仍可根据释义猜词。");
            return;
        }
        const fallback = automatic ? "没能自动发音，请点发音按钮重试。" : "没能播放发音。可以重试，或根据释义继续。";
        setFailure(null);
        activeUtterance.current = null;
        try {
            synth.cancel();
            const utterance = new SpeechSynthesisUtterance(word);
            const voice = pickVoice(synth.getVoices());
            if (voice) utterance.voice = voice;
            utterance.lang = voice?.lang ?? "en-US";
            utterance.rate = 0.9;
            utterance.onend = () => {
                if (activeUtterance.current === utterance) activeUtterance.current = null;
            };
            utterance.onerror = ({ error }) => {
                if (activeUtterance.current !== utterance) return;
                activeUtterance.current = null;
                if (error !== "canceled" && error !== "interrupted") {
                    reportFailure(automatic && error === "not-allowed" ? "浏览器阻止了自动发音，请点发音按钮。" : fallback);
                }
            };
            activeUtterance.current = utterance;
            synth.speak(utterance);
        } catch {
            activeUtterance.current = null;
            reportFailure(fallback);
        }
    }, [onSpeak, word]);

    const pronounce = useCallback(() => speak(false), [speak]);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.metaKey || event.shiftKey) return;
            const shortcut = event.ctrlKey && event.key.toLowerCase() === "j";
            const space = !event.ctrlKey && event.key === " ";
            const target = event.target;
            const onControl = target instanceof HTMLElement && (
                target.isContentEditable || target.closest("button, a[href], input, select, textarea, summary")
            );
            if (shortcut || (space && !onControl)) {
                event.preventDefault();
                pronounce();
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            if (activeUtterance.current) {
                activeUtterance.current = null;
                window.speechSynthesis?.cancel();
            }
        };
    }, [pronounce]);

    useEffect(() => {
        if (visitedWord.current === word) return;
        if (!autoPronounce) {
            visitedWord.current = word;
            return;
        }
        // Let a discarded effect clean up before consuming this word's first playback.
        const timer = window.setTimeout(() => {
            if (visitedWord.current !== word) speak(true);
        }, delay);
        return () => window.clearTimeout(timer);
    }, [autoPronounce, delay, speak, word]);

    return { pronounce, speechError: failure?.word === word ? failure.message : null };
}
