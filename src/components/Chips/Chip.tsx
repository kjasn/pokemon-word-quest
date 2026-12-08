import type { Pokemon } from "../../game/team";
import PokemonSprite from "../PokemonSprite";
import styles from "./index.module.css";

export default function Chip({ pokemon, fainted }: { pokemon: Pokemon; fainted: boolean }) {
    return (
        <li
            className={styles.chip}
            data-fainted={fainted || undefined}
            title={fainted ? `${pokemon.name}失去战斗能力` : pokemon.name}
        >
            <PokemonSprite pokemon={pokemon} size={32} className={styles.chipImage} />
            <span className={styles.srOnly}>{pokemon.name}{fainted ? "（失去战斗能力）" : ""}</span>
        </li>
    );
}
