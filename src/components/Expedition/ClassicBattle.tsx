import { useEffect, useRef, useState, type ReactNode } from "react";
import { getRoundHealth, type Expedition } from "../../game/expedition";
import PokemonSprite from "../PokemonSprite";
import styles from "./ClassicBattle.module.css";

const UNOWN_SPRITE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/emerald/201-question.png";

export default function ClassicBattle({ game, children }: { game: Expedition; children: ReactNode }) {
    const { round, team, remaining, lastMiss, hints } = game;
    const { remaining: enemyHP, max: maxHP } = getRoundHealth(round);
    const word = round.word.name;
    const firstReady = team.length - remaining;
    const active = team[firstReady];
    const fainted = lastMiss ? team[firstReady - 1] : undefined;
    const [enemyImageUnavailable, setEnemyImageUnavailable] = useState(false);
    const target = useRef<HTMLDivElement>(null);
    const previous = useRef({ word, enemyHP, hints });

    useEffect(() => {
        const before = previous.current;
        previous.current = { word, enemyHP, hints };
        if (before.word !== word || before.enemyHP <= enemyHP || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const usedHint = hints < before.hints;
        const animation = target.current?.animate(usedHint ? [
            { filter: "brightness(1)" },
            { filter: "brightness(1.65) drop-shadow(0 0 5px #f4d977)", offset: 0.38 },
            { filter: "brightness(1)" },
        ] : [
            { transform: "translateX(0)", filter: "brightness(1)" },
            { transform: "translateX(7px)", filter: "brightness(1.8)", offset: 0.28 },
            { transform: "translateX(-3px)", offset: 0.62 },
            { transform: "translateX(0)", filter: "brightness(1)" },
        ], { duration: 160, easing: "ease-out" });
        return () => animation?.cancel();
    }, [word, enemyHP, hints]);

    return (
        <div className={styles.arena}>
            <div className={styles.enemy}>
                <div className={styles.enemyStatus}>
                    <p className={styles.enemyName}>野生未知图腾</p>
                    <div className={styles.hp} role="meter" aria-label="对手血量" aria-valuemin={0} aria-valuemax={maxHP} aria-valuenow={enemyHP}>
                        <span className={styles.hpLabel} aria-hidden="true">HP</span>
                        <span className={styles.hpTrack} aria-hidden="true">
                            <span
                                className={styles.hpFill}
                                data-weak={(enemyHP > 0 && enemyHP * 3 <= maxHP) || undefined}
                                style={{ width: `${enemyHP / maxHP * 100}%` }}
                            />
                        </span>
                        <span className={styles.hpValue} aria-hidden="true">{enemyHP}/{maxHP}</span>
                    </div>
                </div>
                <div className={`${styles.platform} ${styles.enemyPlatform}`} aria-hidden="true">
                    <div key={word} className={styles.enemyEntrance}>
                        <div className={styles.enemySprite} data-defeated={enemyHP === 0 || undefined}>
                            <div className={styles.enemyImpact} ref={target}>
                                {enemyImageUnavailable ? (
                                    <span className={styles.enemyFallback}>?</span>
                                ) : (
                                    <img src={UNOWN_SPRITE} alt="" width={64} height={64} onError={() => setEnemyImageUnavailable(true)} referrerPolicy="no-referrer" />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.wordPanel}>{children}</div>

            <div className={styles.player}>
                <div className={`${styles.platform} ${styles.playerPlatform}`} aria-hidden="true">
                    {[fainted, active].map((pokemon) => pokemon && (
                        <div className={styles.playerSprite} data-fainted={pokemon === fainted || undefined} data-swap={!!fainted || undefined} key={pokemon.id}>
                            <PokemonSprite pokemon={pokemon} size={112} back />
                        </div>
                    ))}
                </div>
                <div className={styles.playerStatus}>
                    <p className={styles.playerName}>{active?.name ?? "全队失去战斗能力"}</p>
                    <ul className={styles.party} role="list" aria-label={`宝可梦队伍，${remaining} / ${team.length} 还能战斗`}>
                        {team.map((pokemon, index) => (
                            <li
                                className={styles.ball}
                                data-fainted={index < firstReady || undefined}
                                data-active={index === firstReady || undefined}
                                aria-label={`${pokemon.name}，${index < firstReady ? "失去战斗能力" : index === firstReady ? "正在战斗" : "可出战"}`}
                                key={pokemon.id}
                            />
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
