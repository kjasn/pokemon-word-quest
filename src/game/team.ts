export const MAX_TEAM_SIZE = 6;

export type Pokemon = {
    id: number;
    name: string;
    english: string;
    spriteId: number;
};

export function randomTeam(catalog: readonly Pokemon[], random = Math.random): Pokemon[] {
    const candidates = [...catalog];
    const size = Math.min(MAX_TEAM_SIZE, candidates.length);
    for (let i = 0; i < size; i++) {
        const j = i + Math.floor(random() * (candidates.length - i));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    return candidates.slice(0, size);
}

export function toggleTeamMember(team: readonly Pokemon[], pokemon: Pokemon): readonly Pokemon[] {
    if (team.some((member) => member.id === pokemon.id)) {
        return team.filter((member) => member.id !== pokemon.id);
    }
    return team.length < MAX_TEAM_SIZE ? [...team, pokemon] : team;
}

export function isValidTeam(team: readonly Pokemon[]): boolean {
    return team.length > 0 && team.length <= MAX_TEAM_SIZE
        && new Set(team.map((pokemon) => pokemon.id)).size === team.length;
}

export function searchPokedex(catalog: readonly Pokemon[], query: string): readonly Pokemon[] {
    const term = query.normalize("NFKC").trim().toLowerCase();
    if (!term) return catalog;
    if (/^#?\d+$/.test(term)) {
        const id = Number(term.replace(/^#/, ""));
        return catalog.filter((pokemon) => pokemon.id === id);
    }
    return catalog.filter((pokemon) => pokemon.name.includes(term)
        || pokemon.english.toLowerCase().includes(term));
}
