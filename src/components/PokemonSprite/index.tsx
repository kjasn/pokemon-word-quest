import { useState } from "react";
import placeholder from "../../assets/pokeball-placeholder.svg";
import type { Pokemon } from "../../game/team";

const SPRITE_ROOT = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export default function PokemonSprite({ pokemon, size, className, back = false }: { pokemon: Pokemon; size: number; className?: string; back?: boolean }) {
    const [missingBack, setMissingBack] = useState(false);
    const [unavailable, setUnavailable] = useState(false);
    const useBack = back && !missingBack;
    return (
        <img
            className={className}
            src={unavailable ? placeholder : `${SPRITE_ROOT}/${useBack ? "back/" : ""}${pokemon.spriteId}.png`}
            onError={unavailable ? undefined : () => useBack ? setMissingBack(true) : setUnavailable(true)}
            width={size}
            height={size}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
        />
    );
}
