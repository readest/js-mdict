import { readFileSync } from 'node:fs';
import { expect } from '@jest/globals';
import { MDX } from '../src';
import { KeyInfoItem, KeyWordItem } from '../src/mdict-base';

// A Japanese dictionary with StripKey="Yes" is sorted without brackets too:
// `ち[五十音]` comes after every word in kana that starts with `ち`, and can be
// the last word of their block.
describe('finding the block of a word next to a headword in brackets', () => {
  it('finds every word of both blocks', async () => {
    const lazy = await MDX.create(new Blob([readFileSync('./tests/data/mini/mini.mdx')]), {
      lazy: true,
    });
    const info = (lazy.keyInfoList as KeyInfoItem[])[0]!;
    const [key] = (await lazy.lookupPartialKeyBlockListByKeyInfoId(0)) as KeyWordItem[];
    const words = [
      ['ちんさげ', 'ちんしゃ', 'ちんしゃ【陳謝】', 'ち[五十音]'],
      ['ち[漢]', '地[漢]', '陳謝'],
    ];
    lazy.keyInfoList = words.map((block) => ({
      ...info,
      firstKey: block[0]!,
      lastKey: block.at(-1)!,
    }));
    Object.assign(lazy, {
      lookupPartialKeyBlockListByKeyInfoId: async (block: number) =>
        words[block]!.map((keyText) => ({ ...key!, keyText })),
    });
    const found: string[] = [];
    for (const word of words.flat()) {
      if ((await lazy.lookup(word)).definition) found.push(word);
      expect(await lazy.lookupAll(word)).toHaveLength(found.includes(word) ? 1 : 0);
    }
    expect(found).toEqual(words.flat());
  });
});
