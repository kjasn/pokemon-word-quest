import { useCallback, useEffect, useRef, useState } from "react";
import ExpeditionScreen from "./components/Expedition";
import Header from "./components/Header";
import TeamBuilder from "./components/TeamBuilder";
import { ThemeProvider } from "./context/ThemeContext";
import pokedex from "./data/pokedex.json";
import { DICTIONARIES, loadDictionary, type Dictionary } from "./game/dictionaries";
import {
    createExpedition,
    DIFFICULTIES,
    expeditionReducer,
    FIRST_CENTER_DISTANCE,
    MAX_CENTER_DISTANCE,
    type Difficulty,
    type Expedition,
    type ExpeditionAction,
} from "./game/expedition";
import { readBest, saveBest } from "./game/records";
import { isValidTeam, MAX_TEAM_SIZE, randomTeam, toggleTeamMember, type Pokemon } from "./game/team";
import styles from "./App.module.css";

const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as Difficulty[];
const DICTIONARY_IDS = Object.keys(DICTIONARIES) as Dictionary[];
const AUTO_PRONOUNCE_KEY = "pokemon-word-quest:auto-pronounce";

function readAutoPronounce() {
    try {
        return localStorage.getItem(AUTO_PRONOUNCE_KEY) !== "off";
    } catch {
        return true;
    }
}

function Quest() {
    const [dictionary, setDictionary] = useState<Dictionary>("CET4");
    const [difficulty, setDifficulty] = useState<Difficulty>("easy");
    const [team, setTeam] = useState<readonly Pokemon[]>(() => randomTeam(pokedex));
    const [game, setGame] = useState<Expedition | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [bestAtStart, setBestAtStart] = useState(0);
    const [autoPronounce, setAutoPronounce] = useState(readAutoPronounce);
    const setupTitle = useRef<HTMLHeadingElement>(null);
    const canStart = !loading && isValidTeam(team);

    function changeAutoPronounce(enabled: boolean) {
        setAutoPronounce(enabled);
        try {
            localStorage.setItem(AUTO_PRONOUNCE_KEY, enabled ? "on" : "off");
        } catch {
            // The setting still works for this page if storage is blocked.
        }
    }

    async function start() {
        if (!canStart) return;
        setLoading(true);
        setLoadError(false);
        try {
            const expedition = createExpedition(await loadDictionary(dictionary), difficulty, team);
            if (!expedition) throw new Error("No playable words or invalid team");
            setBestAtStart(readBest(dictionary, difficulty, expedition.team.length));
            setGame(expedition);
        } catch (error) {
            console.error(error);
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }

    const cleared = game?.cleared ?? 0;
    const runTeamSize = game?.team.length ?? 0;
    useEffect(() => {
        if (cleared > 0) saveBest(dictionary, difficulty, runTeamSize, cleared);
    }, [dictionary, difficulty, runTeamSize, cleared]);

    const dispatch = useCallback((action: ExpeditionAction) => {
        setGame((current) => current && expeditionReducer(current, action));
    }, []);

    useEffect(() => {
        if (!game) setupTitle.current?.focus({ preventScroll: true });
    }, [game]);

    return (
        <div className={styles.app}>
            <Header />
            <main className={game ? styles.runMain : styles.main}>
                {game ? (
                    <ExpeditionScreen
                        game={game}
                        dictionary={DICTIONARIES[dictionary]}
                        best={Math.max(cleared, bestAtStart)}
                        dispatch={dispatch}
                        onExit={() => setGame(null)}
                        autoPronounce={autoPronounce}
                        onAutoPronounceChange={changeAutoPronounce}
                    />
                ) : (
                    <section className={styles.setup} aria-labelledby="setup-title">
                        <div className={styles.setupIntro}>
                            <h2 id="setup-title" tabIndex={-1} ref={setupTitle}>单词远征</h2>
                            <p>最多带 {MAX_TEAM_SIZE} 只宝可梦，看你能闯过几关。</p>
                            <TeamBuilder
                                catalog={pokedex}
                                team={team}
                                disabled={loading}
                                onToggle={(pokemon) => setTeam((current) => toggleTeamMember(current, pokemon))}
                                onRandomize={() => setTeam(randomTeam(pokedex))}
                            />
                            <p className={styles.muted}>首座中心在第 {FIRST_CENTER_DISTANCE} 关后。此后每段路多 1 关，最长 {MAX_CENTER_DISTANCE} 关；到站恢复全队。</p>
                        </div>
                        <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void start(); }}>
                            <fieldset className={styles.modeGroup} disabled={loading}>
                                <legend>猜词难度</legend>
                                {DIFFICULTY_IDS.map((id) => (
                                    <label className={styles.mode} key={id}>
                                        <input
                                            type="radio"
                                            name="difficulty"
                                            value={id}
                                            checked={difficulty === id}
                                            onChange={() => setDifficulty(id)}
                                        />
                                        <span>
                                            <strong>{DIFFICULTIES[id].label}</strong>
                                            <span className={styles.modeDescription}>{DIFFICULTIES[id].description}</span>
                                        </span>
                                        <span className={styles.hintCount}>求助 {DIFFICULTIES[id].hints} 次</span>
                                    </label>
                                ))}
                            </fieldset>
                            <label className={styles.audioOption}>
                                <input type="checkbox" checked={autoPronounce} disabled={loading} onChange={(event) => changeAutoPronounce(event.target.checked)} />
                                每关自动发音
                            </label>
                            <div className={styles.formFooter}>
                                <label className={styles.dictionary}>
                                    词库
                                    <select
                                        value={dictionary}
                                        disabled={loading}
                                        onChange={(event) => setDictionary(event.target.value as Dictionary)}
                                    >
                                        {DICTIONARY_IDS.map((id) => <option key={id} value={id}>{DICTIONARIES[id]}</option>)}
                                    </select>
                                </label>
                                <button className={styles.primary} disabled={!canStart} type="submit">
                                    {loading ? "正在加载词库…" : "出发"}
                                </button>
                            </div>
                            {team.length === 0 && <p className={styles.formNote} role="status">至少带 1 只宝可梦才能出发。</p>}
                            {loadError && <p className={styles.error} role="alert">词库没能加载。请再试一次。</p>}
                        </form>
                    </section>
                )}
            </main>
        </div>
    );
}

export default function App() {
    return <ThemeProvider><Quest /></ThemeProvider>;
}
