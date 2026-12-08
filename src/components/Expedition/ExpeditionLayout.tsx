import { useEffect, useRef, useState } from "react";
import { DIFFICULTIES, isAtCenter, stagesUntilCenter } from "../../game/expedition";
import Chips from "../Chips";
import Keyboard from "../Keyboard";
import WordCard, { WordActions } from "../Word";
import type { ExpeditionScreenProps } from ".";
import { rollBattleMedia } from "./battleMedia";
import ClassicBattle from "./ClassicBattle";
import styles from "./ExpeditionLayout.module.css";
import { BATTLE_PRONUNCIATION_DELAY_MS, useBattleIntro } from "./useBattleIntro";
import { useWordSpeech } from "./useWordSpeech";

const VIEW_KEY = "pokemon-word-quest:expedition-view";
const VIEWS = ["Simple", "Classic"] as const;
type View = (typeof VIEWS)[number];

function readView(): View {
    try {
        return localStorage.getItem(VIEW_KEY) === "Classic" ? "Classic" : "Simple";
    } catch {
        return "Simple";
    }
}

export default function ExpeditionLayout({
    game,
    dictionary,
    best,
    dispatch,
    onExit,
    autoPronounce,
    onAutoPronounceChange,
}: ExpeditionScreenProps) {
    const [view, setView] = useState(readView);
    const classic = view === "Classic";
    const { phase, cleared, remaining, team, lastMiss, round } = game;
    const playing = phase === "playing";
    const word = round.word.name;
    const [media, setMedia] = useState(() => rollBattleMedia(word));
    if (media.word !== word) setMedia(rollBattleMedia(word, media));

    const { audio, musicEnabled, changeMusicEnabled, stopMusic, playIntro, musicBlocked } =
        useBattleIntro(word, classic && playing);
    const { pronounce, speechError } = useWordSpeech(
        word,
        autoPronounce,
        classic && playing && musicEnabled ? BATTLE_PRONUNCIATION_DELAY_MS : 0,
        stopMusic,
    );
    const atCenter = isAtCenter(game);
    const roundNumber = cleared + (playing || phase === "lost" ? 1 : 0);
    const title = useRef<HTMLHeadingElement>(null);
    const outcomeTitle = useRef<HTMLHeadingElement>(null);
    const lostPokemon = lastMiss ? team[team.length - remaining - 1] : null;
    const outcome =
        phase === "lost" ? "远征结束" : phase === "complete" ? "词库挑战完成！" : "答对了！";

    useEffect(() => {
        (playing ? title.current : outcomeTitle.current)?.focus();
    }, [playing, roundNumber]);

    function changeView(next: View) {
        setView(next);
        try {
            localStorage.setItem(VIEW_KEY, next);
        } catch {
            // The choice still applies to this expedition if storage is blocked.
        }
    }

    const actions = (
        <WordActions onPronounce={pronounce} compact={classic}>
            {playing && (
                <button
                    type="button"
                    className={styles.hint}
                    aria-label={classic ? `求助，剩 ${game.hints} 次` : undefined}
                    disabled={game.hints === 0}
                    onClick={() => dispatch({ type: "hint" })}
                >
                    {classic ? (
                        <>求助 <span className={styles.hintCount} aria-hidden="true">{game.hints}</span></>
                    ) : (
                        <>图鉴求助 <span>剩 {game.hints} 次</span></>
                    )}
                </button>
            )}
        </WordActions>
    );
    const wordCard = (
        <WordCard game={game} outcome={playing ? undefined : outcome} outcomeRef={outcomeTitle} compact={classic}>
            {!classic && actions}
        </WordCard>
    );

    return (
        <section
            className={classic ? `${styles.screen} ${styles.classic}` : styles.screen}
            aria-labelledby="round-title"
        >
            <div className={styles.run}>
                <div className={styles.status}>
                    <div className={styles.route}>
                        <div>
                            <h2 id="round-title" ref={title} tabIndex={-1}>
                                第 {roundNumber} 关
                            </h2>
                            <p>
                                {dictionary} · {DIFFICULTIES[game.difficulty].label}
                            </p>
                        </div>
                        <div className={styles.progress}>
                            {playing && (
                                <p className={styles.distance}>
                                    距离宝可梦中心 {stagesUntilCenter(cleared)} 关
                                </p>
                            )}
                            <p>
                                已过 {cleared} 关 · 纪录 {best} 关
                            </p>
                            <div className={styles.viewPicker} role="group" aria-label="界面风格">
                                {VIEWS.map((option) => (
                                    <button
                                        type="button"
                                        key={option}
                                        aria-pressed={view === option}
                                        onClick={() => changeView(option)}
                                    >
                                        {option}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    {!classic && (
                        <div className={styles.party}>
                            <p>
                                队伍{" "}
                                <strong>
                                    {remaining}/{team.length}
                                </strong>
                            </p>
                            <Chips team={team} remaining={remaining} />
                        </div>
                    )}
                    <div className={styles.feedback} role="status">
                        {lostPokemon && (
                            <span key={remaining} className={styles.faintNotice}>
                                猜错 {lastMiss?.toUpperCase()}，{lostPokemon.name}失去战斗能力。
                            </span>
                        )}
                    </div>
                </div>

                <div className={styles.encounter}>
                    {classic && (
                        <audio
                            key={word}
                            ref={audio}
                            src={media.track}
                            preload={playing && musicEnabled ? "auto" : "none"}
                        />
                    )}
                    {classic ? (
                        <ClassicBattle game={game} backdrop={media.backdrop} actions={actions}>
                            {wordCard}
                        </ClassicBattle>
                    ) : (
                        wordCard
                    )}
                    {playing ? (
                        <Keyboard
                            game={game}
                            onClick={(letter) => dispatch({ type: "guess", letter })}
                        />
                    ) : (
                        <div className={styles.result} role="region" aria-label="本关结果">
                            {atCenter && (
                                <div className={styles.center}>
                                    <span aria-hidden="true">✚</span>
                                    <div>
                                        <h3>抵达宝可梦中心</h3>
                                        <p>全队已恢复。</p>
                                    </div>
                                </div>
                            )}
                            {phase !== "cleared" && (
                                <p>
                                    这趟共闯过 {cleared} 关，最高纪录 {best} 关。
                                </p>
                            )}
                            {phase === "cleared" ? (
                                <>
                                    <button
                                        type="button"
                                        className={styles.primary}
                                        aria-describedby="next-key"
                                        onClick={() => dispatch({ type: "next" })}
                                    >
                                        {atCenter ? "离开中心，继续远征" : "下一关"}
                                    </button>
                                    <span id="next-key" className={styles.shortcut}>
                                        或按 Enter
                                    </span>
                                </>
                            ) : (
                                <button type="button" className={styles.primary} onClick={onExit}>
                                    返回远征准备
                                </button>
                            )}
                        </div>
                    )}
                    <div role="status">
                        {speechError && <p className={styles.speechError}>{speechError}</p>}
                    </div>
                </div>
                {(playing || phase === "cleared") && (
                    <div className={styles.runControls}>
                        <label className={styles.audioOption}>
                            <input
                                type="checkbox"
                                checked={autoPronounce}
                                onChange={(event) => onAutoPronounceChange(event.target.checked)}
                            />
                            每关自动发音
                        </label>
                        {classic && (
                            <label className={styles.audioOption}>
                                <input
                                    type="checkbox"
                                    checked={musicEnabled}
                                    onChange={(event) => changeMusicEnabled(event.target.checked)}
                                />
                                战斗音乐
                            </label>
                        )}
                        {playing && classic && musicEnabled && musicBlocked && (
                            <button type="button" className={styles.exit} onClick={playIntro}>
                                播放入场音乐
                            </button>
                        )}
                        {playing && (
                            <button type="button" className={styles.exit} onClick={onExit}>
                                结束远征
                            </button>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
