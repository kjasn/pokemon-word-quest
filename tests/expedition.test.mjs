import assert from "node:assert/strict";
import test from "node:test";
import {
    createExpedition,
    expeditionReducer,
    getKeyState,
    getRoundHealth,
    isAtCenter,
    stagesUntilCenter,
} from "../src/game/expedition.ts";
import { MAX_TEAM_SIZE as TEAM_SIZE } from "../src/game/team.ts";

const roster = Array.from({ length: TEAM_SIZE }, (_, i) => ({ id: i + 1, name: `队员 ${i + 1}`, english: `Member ${i + 1}`, spriteId: i + 1 }));
const wordsFor = (...words) => words.map((name) => ({ name, trans: ["测试释义"] }));
const start = (difficulty, ...words) => createExpedition(wordsFor(...words), difficulty, roster, () => 0.999);
const guess = (game, letter) => expeditionReducer(game, { type: "guess", letter });
const guesses = (game, letters) => Array.from(letters).reduce(guess, game);
const hint = (game) => expeditionReducer(game, { type: "hint" });
const next = (game) => expeditionReducer(game, { type: "next" });
const mask = (game) => game.round.letters.map((c, i) => game.round.shown[i] ? c : "_").join("");

test("easy reveals every copy and a previously used key is harmless", () => {
    const game = guess(start("easy", "letter"), "T");
    assert.equal(mask(game), "__tt__");
    assert.equal(getKeyState(game, "t"), "used");
    assert.equal(guess(game, "t"), game);
});

test("normal reveals one copy at a time; used and wrong keys do not deduct again", () => {
    const game = guess(start("normal", "letter"), "T");
    assert.equal(mask(game), "__t___");
    assert.equal(getKeyState(game, "t"), "available");
    const twice = guesses(game, "tx");
    assert.equal(mask(twice), "__tt__");
    assert.equal(twice.remaining, TEAM_SIZE - 1);
    assert.equal(guesses(twice, "tx"), twice);
});

test("hard checks the current position and resets wrong keys at the next position", () => {
    const game = guess(start("hard", "letter"), "t");
    assert.equal(mask(game), "______");
    assert.equal(game.remaining, TEAM_SIZE - 1);
    assert.equal(guess(game, "t"), game);
    const advanced = guesses(game, "lett");
    assert.equal(mask(advanced), "lett__");
    assert.equal(advanced.remaining, TEAM_SIZE - 1);
    assert.equal(getKeyState(advanced, "t"), "available");
});

test("visible punctuation and case work without guessing separators", () => {
    const game = start("hard", "X-ray!");
    assert.equal(mask(game), "_-___!");
    assert.equal(guess(game, "-"), game);
    assert.equal(guess(game, "xx"), game);
    const solved = guesses(game, "xray");
    assert.equal(mask(solved), "X-ray!");
    assert.equal(solved.phase, "complete");
});

test("battle HP counts hidden letters, including multi-letter hits and hints", () => {
    for (const [difficulty, expected] of [["easy", 2], ["normal", 3], ["hard", 3]]) {
        const game = start(difficulty, "oo-ps");
        assert.deepEqual(getRoundHealth(game.round), { max: 4, remaining: 4 });
        const hit = guess(game, "o");
        assert.deepEqual(getRoundHealth(hit.round), { max: 4, remaining: expected });
        assert.deepEqual(getRoundHealth(guess(hit, "x").round), { max: 4, remaining: expected });
        assert.deepEqual(getRoundHealth(hint(hit).round), { max: 4, remaining: expected - 1 });
    }
    const cleared = guesses(start("easy", "oo-ps"), "ops");
    assert.deepEqual(getRoundHealth(cleared.round), { max: 4, remaining: 0 });
});

test("hints follow the difficulty rules and can finish a word", () => {
    for (const [difficulty, count, expected] of [
        ["easy", 3, "lette_"], ["normal", 2, "let___"], ["hard", 1, "let___"],
    ]) {
        const game = guesses(start(difficulty, "letter"), "le");
        assert.equal(game.hints, count);
        const revealed = hint(game);
        assert.equal(mask(revealed), expected);
        assert.equal(revealed.hints, count - 1);
    }
    const game = guesses(start("hard", "apple"), "appl");
    assert.equal(hint(game).phase, "complete");
    const exhausted = hint(start("hard", "apple"));
    assert.equal(hint(exhausted), exhausted);
});

test("the route length increases by one stage per leg and caps at eight", () => {
    const checkpoints = [4, 9, 15, 22, 30, 38];
    let previous = 0;
    for (const checkpoint of checkpoints) {
        assert.equal(stagesUntilCenter(previous), checkpoint - previous);
        assert.equal(stagesUntilCenter(checkpoint - 1), 1);
        assert.equal(isAtCenter({ phase: "cleared", cleared: checkpoint - 1 }), false);
        assert.equal(isAtCenter({ phase: "cleared", cleared: checkpoint }), true);
        assert.equal(isAtCenter({ phase: "playing", cleared: checkpoint }), false);
        previous = checkpoint;
    }
});

test("clearing waits for next; centers fully heal the team but not hints", () => {
    const first = hint(start("easy", "apple", "berry", "peach", "melon", "lemon"));
    const one = guesses(first, "xple");
    assert.equal(one.phase, "cleared");
    assert.equal(one.cleared, 1);
    assert.equal(one.remaining, TEAM_SIZE - 1);
    assert.equal(guess(one, "z"), one);
    const two = guesses(next(one), "zbery");
    assert.equal(two.remaining, TEAM_SIZE - 2);
    const three = guesses(next(two), "peach");
    assert.equal(three.cleared, 3);
    assert.equal(isAtCenter(three), false);
    assert.equal(three.remaining, TEAM_SIZE - 2);
    const four = guesses(next(three), "melon");
    assert.equal(four.cleared, 4);
    assert.equal(isAtCenter(four), true);
    assert.equal(four.remaining, TEAM_SIZE);
    assert.equal(four.hints, 2);
    assert.equal(next(four).round.word.name, "lemon");
});

test("a short custom roster sets the start and healing limits", () => {
    const team = [roster[2], roster[0]];
    const words = wordsFor("apple", "berry", "peach", "melon", "lemon");
    assert.equal(createExpedition(words, "easy", []), null);
    assert.equal(createExpedition(words, "easy", [team[0], team[0]]), null);
    const game = createExpedition(words, "easy", team, () => 0.999);
    assert.deepEqual(game.team, team);
    assert.equal(game.remaining, 2);
    const first = guesses(game, "xaple");
    assert.equal(first.remaining, 1);
    const second = guesses(next(first), "bery");
    const third = guesses(next(second), "peach");
    const center = guesses(next(third), "melon");
    assert.equal(isAtCenter(center), true);
    assert.equal(center.remaining, 2);
    assert.equal(guesses(next(center), "xz").phase, "lost");
});

test("a wiped team cannot advance, and the deck avoids duplicate words", () => {
    const game = start("easy", "air-conditioning", "APPLE", "apple");
    assert.equal(game.round.word.name, "APPLE");
    assert.equal(game.deck.length, 2);
    const lost = guesses(game, "bcdfghij");
    assert.equal(lost.phase, "lost");
    assert.equal(lost.remaining, 0);
    assert.equal(lost.cleared, 0);
    assert.equal(next(lost), lost);
    assert.equal(hint(lost), lost);
});
