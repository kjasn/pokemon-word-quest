import { useTheme } from "../../context/ThemeContext";
import pokemonLogo from "../../assets/logo.svg";
import styles from "./index.module.css";

export default function Header() {
    const { theme, toggleTheme } = useTheme();
    const themeLabel = theme === "light" ? "切换为深色主题" : "切换为浅色主题";
    return (
        <header className={styles.header}>
            <div className={styles.brand}>
                <img className={styles.logo} src={pokemonLogo} alt="" />
                <h1>Pokémon Word Quest</h1>
            </div>
            <div className={styles.icons}>
                <button className={styles.iconButton} type="button" aria-label={themeLabel} title={themeLabel} onClick={toggleTheme}>
                    <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {theme === "light" ? (
                            <path d="M21 13.25A9.2 9.2 0 0 1 10.75 3 9.2 9.2 0 1 0 21 13.25Z" />
                        ) : (
                            <>
                                <circle cx="12" cy="12" r="4" />
                                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
                            </>
                        )}
                    </svg>
                </button>
                <a className={styles.iconButton} href="https://github.com/kjasn/pokemon-word-quest" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                    <span className={`${styles.icon} ${styles.github}`} aria-hidden="true" />
                </a>
            </div>
        </header>
    );
}
