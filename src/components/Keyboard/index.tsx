import { getKeyState, type Expedition } from "../../game/expedition";
import styles from "./index.module.css";

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

export default function Keyboard({ game, onClick }: { game: Expedition; onClick: (letter: string) => void }) {
    return (
        <div className={styles.keyboard} role="group" aria-label="屏幕键盘">
            {ROWS.map((row) => (
                <div key={row} className={styles.keyboardRow}>
                    {Array.from(row, (letter) => {
                        const state = getKeyState(game, letter);
                        return (
                            <button
                                type="button"
                                key={letter}
                                className={styles.keyboardKey}
                                data-state={state}
                                aria-disabled={state !== "available"}
                                aria-label={state === "available" ? letter : `${letter}，${state === "used" ? "已揭完" : "猜错"}`}
                                onClick={state === "available" ? () => onClick(letter) : undefined}
                            >
                                {letter}
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}
