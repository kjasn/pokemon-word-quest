import { useState } from "react";
import { MAX_TEAM_SIZE, searchPokedex, type Pokemon } from "../../game/team";
import PokemonSprite from "../PokemonSprite";
import styles from "./index.module.css";

const PAGE_SIZE = 18;

interface Props {
    catalog: readonly Pokemon[];
    team: readonly Pokemon[];
    disabled: boolean;
    onToggle: (pokemon: Pokemon) => void;
    onRandomize: () => void;
}

export default function TeamBuilder({ catalog, team, disabled, onToggle, onRandomize }: Props) {
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(0);
    const results = searchPokedex(catalog, query);
    const pageCount = Math.ceil(results.length / PAGE_SIZE);
    const visible = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const isFull = team.length >= MAX_TEAM_SIZE;

    return (
        <section className={styles.box} aria-labelledby="team-heading">
            <div className={styles.header}>
                <h3 id="team-heading">队伍背包 <span className={styles.count} aria-live="polite">{team.length} / {MAX_TEAM_SIZE}</span></h3>
                <button className={styles.utility} type="button" disabled={disabled} onClick={onRandomize}>随机 {MAX_TEAM_SIZE} 只</button>
            </div>
            <div className={styles.screen}>
                <ol className={styles.slots} aria-label="队伍槽位" role="list">
                    {Array.from({ length: MAX_TEAM_SIZE }, (_, index) => {
                        const pokemon = team[index];
                        const lead = index === 0;
                        return (
                            <li key={index} className={styles.slot} data-lead={lead || undefined} data-empty={!pokemon || undefined}>
                                {pokemon ? (
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        aria-label={lead ? `移除首发${pokemon.name}` : `移除${pokemon.name}`}
                                        onClick={() => onToggle(pokemon)}
                                    >
                                        {lead && <span className={styles.leadBall} aria-hidden="true" />}
                                        <span className={styles.portrait} aria-hidden="true">
                                            <PokemonSprite key={pokemon.id} pokemon={pokemon} size={lead ? 66 : 42} className={styles.sprite} />
                                        </span>
                                        <span className={styles.memberInfo}>
                                            <strong>{pokemon.name}</strong>
                                            <small>{lead ? "首发" : `No.${String(pokemon.id).padStart(3, "0")}`}</small>
                                        </span>
                                        <span className={styles.ready} aria-hidden="true" />
                                        <span className={styles.remove} aria-hidden="true">×</span>
                                    </button>
                                ) : (
                                    <span className={styles.empty}>
                                        <span className={styles.portrait} aria-hidden="true" />
                                        {lead ? "首发空位" : "空位"}
                                    </span>
                                )}
                            </li>
                        );
                    })}
                </ol>
                <p className={styles.help} role="status">
                    {isFull ? "队伍已满。点队员可移出，再从图鉴换入。" : `还可以从图鉴加入 ${MAX_TEAM_SIZE - team.length} 只宝可梦。`}
                </p>
            </div>
            <details className={styles.dex}>
                <summary>从图鉴选择 <span>{catalog.length} 种</span></summary>
                <label className={styles.search}>
                    搜索宝可梦
                    <input
                        type="search"
                        placeholder="中文名、英文名或编号"
                        value={query}
                        onChange={(event) => { setQuery(event.target.value); setPage(0); }}
                    />
                </label>
                {visible.length > 0 ? (
                    <>
                        <ul className={styles.results} aria-label="图鉴搜索结果" role="list">
                            {visible.map((pokemon) => {
                                const selected = team.some((member) => member.id === pokemon.id);
                                return (
                                    <li key={pokemon.id}>
                                        <button
                                            type="button"
                                            className={styles.entry}
                                            aria-pressed={selected}
                                            disabled={disabled || (isFull && !selected)}
                                            onClick={() => onToggle(pokemon)}
                                        >
                                            <PokemonSprite pokemon={pokemon} size={46} />
                                            <span>{pokemon.name}</span>
                                            <small>#{String(pokemon.id).padStart(3, "0")}</small>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        {pageCount > 1 && (
                            <div className={styles.pagination}>
                                <button className={styles.utility} type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>上一页</button>
                                <span aria-live="polite">{page + 1} / {pageCount} 页</span>
                                <button className={styles.utility} type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>下一页</button>
                            </div>
                        )}
                    </>
                ) : <p className={styles.noResults} role="status">没有找到匹配的宝可梦。</p>}
            </details>
        </section>
    );
}
