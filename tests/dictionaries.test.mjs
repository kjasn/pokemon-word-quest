import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { attachWordStudy } from "../src/game/dictionaries.ts";

const readDictionaryFile = (name) => JSON.parse(readFileSync(new URL(`../public/dictionaries/${name}.json`, import.meta.url), "utf8"));

test("optional study data never replaces the original word or translations", () => {
    const original = { name: "object", trans: ["反对", "物体"], usphone: "phonetic" };
    const example = { text: "It was full of rackets, balls and other objects.", meaning: "物体", ili: "i35549" };
    const supplement = {
        object: { cue: { text: "反对", partOfSpeech: "verb" }, example },
        newword: { cue: { text: "未知", partOfSpeech: "noun" } },
    };
    assert.deepEqual(attachWordStudy([original], supplement), [{ ...original, study: supplement.object }]);
    assert.deepEqual(original.trans, ["反对", "物体"]);
});

test("missing and malformed study fields are ignored independently", () => {
    const words = [{ name: "test", trans: ["测试"] }];
    assert.equal(attachWordStudy(words, null), words);
    assert.equal(attachWordStudy(words, { test: { cue: { text: "", partOfSpeech: "toString" } } })[0], words[0]);
    const example = { text: "We still need to test this.", meaning: "测试", ili: "i12345" };
    assert.deepEqual(attachWordStudy(words, {
        test: { cue: { text: "测试", partOfSpeech: "toString" }, example },
    })[0].study, { example });
    assert.deepEqual(attachWordStudy(words, {
        test: { cue: { text: "测试", partOfSpeech: "verb" }, example: { ...example, ili: "bad" } },
    })[0].study, { cue: { text: "测试", partOfSpeech: "verb" } });
});

test("both bundled study supplements validate and only enrich existing entries", () => {
    for (const dictionary of ["CET4", "CET6"]) {
        const words = readDictionaryFile(dictionary);
        const supplement = readDictionaryFile(`${dictionary}-study`);
        const merged = attachWordStudy(words, supplement);
        const known = new Set(words.map(({ name }) => name));
        for (const name of Object.keys(supplement)) assert.ok(known.has(name), `${dictionary}: ${name}`);
        assert.deepEqual(merged.map(({ study, ...word }) => {
            assert.deepEqual(study, supplement[word.name]);
            return word;
        }), words);
        assert.ok(merged.some(({ study }) => study?.cue));
        assert.ok(merged.some(({ study }) => study?.example));
    }
    const cet4 = readDictionaryFile("CET4-study");
    const cet6 = readDictionaryFile("CET6-study");
    assert.equal(cet4.participate.cue.partOfSpeech, "verb");
    assert.equal(cet6.whereas.cue.partOfSpeech, "conjunction");
    assert.equal(cet6.object.example.meaning, "物体");
});

test("CET-4 fills missing labels for matching senses without relabeling examples", () => {
    const cet4 = readDictionaryFile("CET4-study");
    assert.deepEqual(cet4.cancel.cue, { text: "取消， 撤销； 删去", partOfSpeech: "verb" });
    assert.deepEqual(cet4.object.cue, { text: "反对， 不赞成", partOfSpeech: "verb" });
    assert.equal(cet4.object.example.meaning, "物体");
    assert.deepEqual(cet4.conduct.cue, { text: "举止， 行为", partOfSpeech: "noun" });
    assert.equal(cet4.explosive?.cue, undefined);
});
