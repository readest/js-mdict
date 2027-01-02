import { readFileSync } from 'node:fs';
import { expect, jest } from '@jest/globals';
import { MDX } from '../src';
import { KeyInfoItem, KeyWordItem } from '../src/mdict-base';

// On a device set to Japanese, `localeCompare` takes hiragana and katakana, and
// full-width and half-width characters, for the same.
describe('comparing keys on a device set to Japanese', () => {
  const { compare } = new Intl.Collator('ja');
  beforeEach(() => {
    jest.spyOn(String.prototype, 'localeCompare').mockImplementation(function (this: string, that) {
      return compare(this, that);
    });
  });
  afterEach(() => jest.restoreAllMocks());

  const words = ['ろう', 'ろう【蝋】[漢]', 'ろう【蝋】［漢］', 'ロウ', '蝋'];

  it('finds only the entries of the word', async () => {
    const lazy = await MDX.create(new Blob([readFileSync('./tests/data/mini/mini.mdx')]), {
      lazy: true,
    });
    const info = (lazy.keyInfoList as KeyInfoItem[])[0]!;
    const [key] = (await lazy.lookupPartialKeyBlockListByKeyInfoId(0)) as KeyWordItem[];
    lazy.keyInfoList = [{ ...info, firstKey: words[0]!, lastKey: words.at(-1)! }];
    Object.assign(lazy, {
      lookupPartialKeyBlockListByKeyInfoId: async () =>
        words.map((keyText) => ({ ...key!, keyText })),
    });
    for (const word of words) {
      expect((await lazy.lookupAll(word)).map(({ keyText }) => keyText)).toEqual([word]);
      expect((await lazy.lookupKeyBlockByWordLazy(word))!.keyText).toBe(word);
    }
  });
});
