import { readFileSync } from 'node:fs';
import { expect } from '@jest/globals';
import { MDX } from '../src';
import { KeyInfoItem, KeyWordItem } from '../src/mdict-base';

describe('finding the block of a word in lazy mode', () => {
  const file = new Blob([readFileSync('./tests/data/mini/mini.mdx')]);

  it('finds the first and the last word of every block', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    const missing: string[] = [];
    for (let block = 0; block < lazy.keyInfoList.length; block++) {
      const keys = (await lazy.lookupPartialKeyBlockListByKeyInfoId(block)) as KeyWordItem[];
      for (const { keyText } of [keys[0]!, keys[keys.length - 1]!]) {
        const found = await lazy.lookupKeyBlockByWordLazy(keyText);
        if (!found || !(await lazy.lookupAll(keyText)).length) missing.push(keyText);
      }
    }
    expect(missing).toEqual([]);
  });

  // Blocks of a French dictionary with StripKey="No": a hyphen comes before
  // every letter there, and an accented letter after them.
  it('finds a word in a dictionary sorted with its punctuation', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    const info = (lazy.keyInfoList as KeyInfoItem[])[0]!;
    lazy.keyInfoList = [
      { ...info, firstKey: 'mille\0', lastKey: 'mini-r\u00e9seaux\0' },
      { ...info, firstKey: 'mini-r\u00e9serves\0', lastKey: 'min\u00e9ralis\u00e9e\0' },
      { ...info, firstKey: 'min\u00e9ralis\u00e9es\0', lastKey: 'miss\0' },
    ];
    const [key] = (await lazy.lookupPartialKeyBlockListByKeyInfoId(0)) as KeyWordItem[];
    const words = [['mille'], ['mini-r\u00e9serves', 'minimales'], ['miss']];
    Object.assign(lazy, {
      lookupPartialKeyBlockListByKeyInfoId: async (block: number) =>
        words[block]!.map((keyText) => ({ ...key!, keyText })),
    });
    for (const word of words.flat()) {
      expect((await lazy.lookupAll(word)).map(({ keyText }) => keyText)).toEqual([word]);
      expect((await lazy.lookup(word)).definition).toBeTruthy();
    }
  });
});
