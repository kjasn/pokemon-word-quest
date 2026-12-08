import type { Pokemon } from "../../game/team";
import styles from "./index.module.css";
import Chip from "./Chip";

export default function Chips({ team, remaining }: { team: readonly Pokemon[]; remaining: number }) {
    return (
        <ul className={styles.container} aria-label="宝可梦队伍" role="list">
            {team.map((pokemon, index) => (
                <Chip key={pokemon.id} pokemon={pokemon} fainted={index < team.length - remaining} />
            ))}
        </ul>
    );
}
