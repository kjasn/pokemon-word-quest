#!/usr/bin/env python3
"""Build optional CET study data from pinned OMW English and Chinese Open WordNet XML."""

import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import unicodedata
from xml.etree.ElementTree import iterparse

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'dictionaries'
POS = {'n': 'noun', 'v': 'verb', 'a': 'adjective', 's': 'adjective', 'r': 'adverb'}
LEGACY_POS = {
    'n': 'noun', 'v': 'verb', 'vt': 'verb', 'vi': 'verb', 'adj': 'adjective', 'adv': 'adverb',
    'prep': 'preposition', 'conj': 'conjunction', 'int': 'interjection',
}
SUFFIX = re.compile(r'\s*\(([a-z]+(?:&[a-z]+)*)\.\)\s*$', re.IGNORECASE)
CHINESE = re.compile(r'[㐀-鿿]{2,18}')


def data_nodes(path, source, version):
    for event, node in iterparse(path, events=('start', 'end')):
        if event == 'start' and node.tag == 'Lexicon':
            if (node.get('id'), node.get('version')) != (source, version):
                raise ValueError(f'Expected {source} {version} in {path}')
        if event == 'end' and node.tag in {'LexicalEntry', 'Synset'}:
            yield node
            node.clear()


def english_index(path, names):
    word_senses = defaultdict(list)
    forms = defaultdict(set)
    wanted = set()
    senses = {}
    for node in data_nodes(path, 'omw-en', '2.0'):
        if node.tag == 'LexicalEntry':
            lemma = node.find('Lemma')
            name = lemma.get('writtenForm', '').casefold() if lemma is not None else ''
            if name in names:
                forms[name].update(form.get('writtenForm', '').casefold() for form in node.findall('Form'))
                for sense in node.findall('Sense'):
                    key = sense.attrib['synset']
                    word_senses[name].append(key)
                    wanted.add(key)
        elif node.get('id') in wanted and node.get('partOfSpeech') in POS:
            ili = node.get('ili', '')
            if re.fullmatch(r'i\d+', ili):
                senses[node.attrib['id']] = (ili, POS[node.attrib['partOfSpeech']], tuple(node.findall('Example')))
    return word_senses, forms, senses


def chinese_index(path, ili_ids):
    terms = defaultdict(set)
    index = defaultdict(set)
    for node in data_nodes(path, 'cow', '1.1'):
        if node.tag == 'LexicalEntry':
            lemma = node.find('Lemma')
            if lemma is not None:
                name = unicodedata.normalize('NFKC', lemma.get('writtenForm', '')).strip()
                if CHINESE.fullmatch(name):
                    for sense in node.findall('Sense'):
                        terms[sense.attrib['synset']].add(name)
        elif node.get('ili') in ili_ids:
            index[node.attrib['ili']].update(terms[node.attrib['id']])
    return index


def gloss_parts(raw):
    original = raw.strip()
    suffix = SUFFIX.search(original)
    tags = suffix.group(1).lower().split('&') if suffix else []
    known = bool(tags) and all(tag in LEGACY_POS for tag in tags)
    gloss = original[:suffix.start()].strip() if known else original
    if known:
        # Some CET-6 translations embed an IPA annotation before the legacy POS suffix.
        gloss = re.sub(r'\s+\[[^\]㐀-鿿]+\]$', '', gloss).strip()
    explicit = {LEGACY_POS[tag] for tag in tags} if known else set()
    aliases = [part.strip() for part in re.split(r'[，,；;、]', unicodedata.normalize('NFKC', gloss))]
    return gloss, explicit, [part for part in aliases if CHINESE.fullmatch(part)], set(aliases)


def tagged_glosses(words):
    index = defaultdict(lambda: defaultdict(set))
    for word in words:
        for translation in word['trans']:
            _, tags, aliases, _ = gloss_parts(translation)
            if tags:
                for alias in aliases:
                    index[word['name'].casefold()][alias].update(tags)
    return index


def matched_cue(gloss, tagged, by_alias, senses):
    def parts(text):
        _, _, aliases, all_parts = gloss_parts(text)
        matches = [(alias, tagged.get(alias) or {senses[key][1] for key in by_alias[alias]})
                   for alias in dict.fromkeys(aliases)]
        return matches, set(aliases) == all_parts

    first_group = re.split(r'[；;]', gloss, maxsplit=1)[0].strip()
    for text in dict.fromkeys((gloss, first_group)):
        matches, all_eligible = parts(text)
        candidates = {tag for _, tags in matches for tag in tags}
        if all_eligible and len(candidates) == 1 and all(tags for _, tags in matches):
            return {'text': text, 'partOfSpeech': next(iter(candidates))}

    # When a group has several translations, label just the first matched alias.
    # Leave the clue untagged if that match is ambiguous.
    matches, _ = parts(first_group)
    for alias, tags in matches:
        if tags:
            if len(tags) == 1:
                return {'text': alias, 'partOfSpeech': next(iter(tags))}
            break
    return None


def example_pattern(name, forms):
    # Require the headword or a regular inflection so a synonym-only example is not misleading.
    variants = {name, name + 's', name + 'es', name + 'd', name + 'ed', name + 'ing', *filter(None, forms)}
    if name.endswith('e'):
        variants.add(name[:-1] + 'ing')
    if name.endswith('y'):
        variants.update({name[:-1] + 'ies', name[:-1] + 'ied'})
    return re.compile(r'(?<![\w-])(?:' + '|'.join(map(re.escape, sorted(variants))) + r')(?![\w-])', re.IGNORECASE)


def readable_examples(examples, pattern):
    for example in examples:
        text = ' '.join((example.text or '').split())
        if not (18 <= len(text) <= 150) or not 4 <= len(text.split()) <= 24:
            continue
        if not text[0].isalpha() or re.search(r'[;\[\]<>]|--', text) or not pattern.search(text):
            continue
        yield text[0].upper() + text[1:] + ('' if text[-1] in '.?!' else '.')


def study_entry(word, word_senses, forms, senses, chinese, tagged):
    name = word['name'].casefold()
    by_alias = defaultdict(set)
    for key in word_senses.get(name, []):
        if key in senses:
            ili, _, _ = senses[key]
            for alias in chinese[ili]:
                by_alias[alias].add(key)
    result = {}
    pattern = example_pattern(name, forms.get(name, ()))
    translations = (translation for translation in word['trans'] if translation.strip())
    for index, raw in enumerate(translations):
        gloss, explicit, aliases, all_parts = gloss_parts(raw)
        matches = [
            (alias, [key for key in sorted(by_alias[alias]) if not explicit or senses[key][1] in explicit])
            for alias in dict.fromkeys(aliases)
        ]
        if index == 0 and gloss:
            candidates = explicit
            if not candidates and set(aliases) == all_parts and matches and all(keys for _, keys in matches):
                # Every part of the clue must agree before showing an inferred part of speech.
                candidates = {senses[key][1] for _, keys in matches for key in keys}
            if len(candidates) == 1:
                result['cue'] = {'text': gloss, 'partOfSpeech': next(iter(candidates))}
            elif not explicit:
                cue = matched_cue(gloss, tagged.get(name, {}), by_alias, senses)
                if cue:
                    result['cue'] = cue
        if 'example' not in result:
            for alias, keys in matches:
                # No example is better than choosing between different senses of a homograph.
                if len(keys) != 1:
                    continue
                ili, _, examples = senses[keys[0]]
                options = list(readable_examples(examples, pattern))
                if options:
                    result['example'] = {'text': min(options, key=len), 'meaning': alias, 'ili': ili}
                    break
    return result


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--omw', type=Path, required=True, help='Extracted omw-en.xml from OMW English 2.0')
    cli.add_argument('--cow', type=Path, required=True, help='Extracted cow-1.1.xml from Chinese Open WordNet 1.1')
    args = cli.parse_args()
    lists = {cet: json.loads((ROOT / f'{cet}.json').read_text(encoding='utf-8')) for cet in ('CET4', 'CET6')}
    names = {word['name'].casefold() for words in lists.values() for word in words}
    word_senses, forms, senses = english_index(args.omw, names)
    chinese = chinese_index(args.cow, {record[0] for record in senses.values()})
    tagged = {cet: tagged_glosses(words) for cet, words in lists.items()}
    for cet, words in lists.items():
        other = 'CET6' if cet == 'CET4' else 'CET4'
        extras = {}
        for word in words:
            study = study_entry(word, word_senses, forms, senses, chinese, tagged[other])
            if study:
                extras[word['name']] = study
        path = ROOT / f'{cet}-study.json'
        rows = (f'  {json.dumps(name, ensure_ascii=False)}: {json.dumps(entry, ensure_ascii=False, separators=(",", ":"))}'
                for name, entry in sorted(extras.items()))
        path.write_text('{\n' + ',\n'.join(rows) + '\n}\n', encoding='utf-8')
        print(f'{cet}: {len(extras)}/{len(words)} enriched, {sum("cue" in item for item in extras.values())} POS, '
              f'{sum("example" in item for item in extras.values())} examples')


if __name__ == '__main__':
    main()
