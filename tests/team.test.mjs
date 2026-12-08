import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isValidTeam, MAX_TEAM_SIZE, randomTeam, searchPokedex, toggleTeamMember } from "../src/game/team.ts";

const catalog = JSON.parse(readFileSync(new URL("../src/data/pokedex.json", import.meta.url), "utf8"));

test("bundled species data contains unique IDs and localized names", () => {
    assert.equal(catalog.length, 1025);
    assert.equal(new Set(catalog.map(({ id }) => id)).size, catalog.length);
    assert.equal(catalog.find(({ id }) => id === 25)?.name, "皮卡丘");
    assert.ok(catalog.every(({ name, english, spriteId }) => name && english && Number.isInteger(spriteId)));
});

test("random selection samples six species without mutating the catalog", () => {
    const first = randomTeam(catalog, () => 0);
    const last = randomTeam(catalog, () => 0.99999);
    assert.equal(first.length, MAX_TEAM_SIZE);
    assert.equal(last.length, MAX_TEAM_SIZE);
    assert.ok(isValidTeam(first) && isValidTeam(last));
    assert.notDeepEqual(first, last);
    assert.deepEqual(first, catalog.slice(0, MAX_TEAM_SIZE));
    assert.deepEqual(randomTeam(catalog.slice(0, 2), () => 0), catalog.slice(0, 2));
});

test("a full team can remove and replace a member but cannot add a seventh", () => {
    const full = randomTeam(catalog, () => 0);
    const available = catalog[MAX_TEAM_SIZE];
    assert.equal(toggleTeamMember(full, available), full);
    const edited = toggleTeamMember(toggleTeamMember(full, full[0]), available);
    assert.deepEqual(edited, [...full.slice(1), available]);
    assert.equal(isValidTeam([]), false);
    assert.equal(isValidTeam([full[0], full[0]]), false);
    assert.equal(isValidTeam([...full, available]), false);
});

test("species search accepts simplified Chinese, English, and padded Pokédex IDs", () => {
    for (const query of ["皮卡丘", " PIKACHU ", "#025", "＃０２５"]) {
        assert.deepEqual(searchPokedex(catalog, query).map(({ id }) => id), [25]);
    }
    assert.deepEqual(searchPokedex(catalog, "99999"), []);
});
