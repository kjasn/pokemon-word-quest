"""Regenerate the bundled species index from a pinned PokéAPI data revision."""

import csv
import io
import json
from pathlib import Path
from urllib.request import urlopen


REVISION = "5787c890a4d0650e4c624bf1d17e5e7286b4500c"
SOURCE = f"https://raw.githubusercontent.com/PokeAPI/pokeapi/{REVISION}/data/v2/csv"
OUTPUT = Path(__file__).resolve().parents[1] / "src" / "data" / "pokedex.json"


def table(name):
    with urlopen(f"{SOURCE}/{name}.csv", timeout=20) as response:
        return list(csv.DictReader(io.StringIO(response.read().decode("utf-8"))))


def main():
    languages = {row["identifier"]: row["id"] for row in table("languages")}
    names = {
        (int(row["pokemon_species_id"]), row["local_language_id"]): row["name"]
        for row in table("pokemon_species_names")
    }
    sprites = {
        int(row["species_id"]): int(row["id"])
        for row in table("pokemon")
        if row["is_default"] == "1"
    }
    catalog = []
    for row in table("pokemon_species"):
        number = int(row["id"])
        english = names.get((number, languages["en"])) or row["identifier"]
        chinese = names.get((number, languages["zh-hans"])) or names.get(
            (number, languages["zh-hant"]), english
        )
        catalog.append({"id": number, "name": chinese, "english": english, "spriteId": sprites[number]})

    catalog.sort(key=lambda entry: entry["id"])
    if not catalog or len({entry["id"] for entry in catalog}) != len(catalog):
        raise ValueError("Empty catalog or duplicate species IDs")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    rows = (json.dumps(entry, ensure_ascii=False, separators=(",", ":")) for entry in catalog)
    OUTPUT.write_text("[\n  " + ",\n  ".join(rows) + "\n]\n", encoding="utf-8")
    print(f"Bundled {len(catalog)} species from PokéAPI {REVISION}.")


if __name__ == "__main__":
    main()
