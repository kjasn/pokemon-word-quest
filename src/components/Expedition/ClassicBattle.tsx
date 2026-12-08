import { useEffect, useRef, useState, type ReactNode } from "react";
import { getRoundHealth, type Expedition } from "../../game/expedition";
import PokemonSprite from "../PokemonSprite";
import { DEFAULT_OPPONENT, OPPONENTS } from "./battleMedia";
import styles from "./ClassicBattle.module.css";

function BattleHealth({ label, value, max, showValue = false }: { label: string; value: number; max: number; showValue?: boolean }) {
    return (
        <div
            className={styles.hp}
            role="meter"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={showValue ? undefined : value ? "可战斗" : "已倒下"}
        >
            <span aria-hidden="true">HP</span>
            <span className={styles.hpTrack} aria-hidden="true">
                <span
                    className={styles.hpFill}
                    data-weak={(value > 0 && value * 3 <= max) || undefined}
                    style={{ width: `${value / max * 100}%` }}
                />
            </span>
            {showValue && <span aria-hidden="true">{value}/{max}</span>}
        </div>
    );
}

export default function ClassicBattle({ game, backdrop, actions, children }: {
    game: Expedition;
    backdrop: string;
    actions: ReactNode;
    children: ReactNode;
}) {
    const { round, team, remaining, lastMiss, hints } = game;
    const { remaining: enemyHP, max: maxHP } = getRoundHealth(round);
    const word = round.word.name;
    const firstReady = team.length - remaining;
    const active = team[firstReady];
    const fainted = lastMiss ? team[firstReady - 1] : undefined;
    const [enemyImageUnavailable, setEnemyImageUnavailable] = useState(false);
    const opponent = OPPONENTS[enemyImageUnavailable ? "mark" : DEFAULT_OPPONENT];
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
            <div className={styles.field} style={{ backgroundImage: `url("${backdrop}")` }} aria-hidden="true" />
            <div className={styles.opponentArea}>
                <div key={word} className={styles.enemyStatus}>
                    <p className={styles.combatantName}>{opponent.name}</p>
                    <BattleHealth label="对手血量" value={enemyHP} max={maxHP} showValue />
                </div>
                <div className={styles.wordStage}>
                    <div key={word} className={styles.enemyEntrance} aria-hidden="true">
                        <div className={styles.enemySprite} data-defeated={enemyHP === 0 || undefined}>
                            <div ref={target}>
                                <img
                                    src={opponent.image}
                                    alt=""
                                    width={96}
                                    height={96}
                                    data-pixelated={opponent.pixelated || undefined}
                                    onError={opponent.pixelated ? () => setEnemyImageUnavailable(true) : undefined}
                                    referrerPolicy="no-referrer"
                                />
                            </div>
                        </div>
                    </div>
                    <div className={styles.wordPanel}>{children}</div>
                </div>
            </div>

            <div className={styles.lowerDeck}>
                <div key={`player-${word}`} className={styles.player}>
                    <div className={styles.playerPlatform} aria-hidden="true">
                        {[fainted, active].map((pokemon) => pokemon && (
                            <div className={styles.playerSprite} data-fainted={pokemon === fainted || undefined} data-swap={!!fainted || undefined} key={pokemon.id}>
                                <PokemonSprite pokemon={pokemon} size={112} back />
                            </div>
                        ))}
                    </div>
                    <div className={styles.playerStatus}>
                        <p className={styles.combatantName}>{active?.name ?? "全队失去战斗能力"}</p>
                        <BattleHealth label="我方血条" value={active ? 1 : 0} max={1} />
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
                {actions}
            </div>
        </div>
    );
}
