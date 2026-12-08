import meadow from "../../assets/battle/meadow.svg";
import slatePass from "../../assets/battle/slate-pass.svg";
import tidalFlat from "../../assets/battle/tidal-flat.svg";
import unknownMark from "../../assets/battle/unknown-mark.svg";

const BACKDROPS = [meadow, tidalFlat, slatePass];

export const OPPONENTS = {
    unown: {
        name: "野生未知图腾",
        image: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/emerald/201-question.png",
        pixelated: true,
    },
    mark: { name: "未知对手", image: unknownMark, pixelated: false },
};

export const DEFAULT_OPPONENT: keyof typeof OPPONENTS = "unown";

export interface BattleVisuals {
    word: string;
    backdrop: string;
}

function choose(pool: string[], previous?: string) {
    const choices = pool.filter((asset) => asset !== previous);
    return choices[Math.floor(Math.random() * choices.length)];
}

export function rollBattleVisuals(word: string, previous?: BattleVisuals): BattleVisuals {
    return { word, backdrop: choose(BACKDROPS, previous?.backdrop) };
}
