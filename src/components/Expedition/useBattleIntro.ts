import { useCallback, useEffect, useRef, useState } from "react";

const MUSIC_KEY = "pokemon-word-quest:battle-music";
// The local cues last 1.14 seconds. Let the word play on its own afterwards.
export const BATTLE_PRONUNCIATION_DELAY_MS = 1200;

function readMusicEnabled() {
    try {
        return localStorage.getItem(MUSIC_KEY) !== "off";
    } catch {
        return true;
    }
}

export function useBattleIntro(word: string, inClassicBattle: boolean) {
    const [musicEnabled, setMusicEnabled] = useState(readMusicEnabled);
    const [blockedWord, setBlockedWord] = useState<string | null>(null);
    const audio = useRef<HTMLAudioElement>(null);
    const attemptedWord = useRef<string | null>(null);
    const stopMusic = useCallback(() => audio.current?.pause(), []);

    const playIntro = useCallback(() => {
        const clip = audio.current;
        if (!clip) return;
        attemptedWord.current = word;
        clip.volume = 0.32;
        clip.currentTime = 0;
        setBlockedWord(null);
        void clip.play().catch((error: unknown) => {
            if (audio.current === clip && error instanceof DOMException && error.name === "NotAllowedError") {
                setBlockedWord(word);
            }
        });
    }, [word]);

    useEffect(() => {
        if (!musicEnabled || !inClassicBattle || attemptedWord.current === word) return;
        const clip = audio.current;
        if (!clip) return;
        // A discarded mount must not consume the round's first playback.
        const timer = window.setTimeout(playIntro, 0);
        return () => {
            window.clearTimeout(timer);
            clip.pause();
        };
    }, [inClassicBattle, musicEnabled, playIntro, word]);

    function changeMusicEnabled(enabled: boolean) {
        setMusicEnabled(enabled);
        if (enabled && inClassicBattle) playIntro();
        else stopMusic();
        try {
            localStorage.setItem(MUSIC_KEY, enabled ? "on" : "off");
        } catch {
            // Keep the preference for this expedition even if storage is blocked.
        }
    }

    // Also stop manually triggered playback on a round/view change or on exit.
    useEffect(() => {
        const clip = audio.current;
        return () => clip?.pause();
    }, [inClassicBattle, word]);

    return { audio, musicEnabled, changeMusicEnabled, stopMusic, playIntro, musicBlocked: blockedWord === word };
}
