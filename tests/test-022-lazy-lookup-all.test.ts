import { readFileSync } from 'node:fs';
import { expect } from '@jest/globals';
import { MDX } from '../src';
import { KeyInfoItem, KeyWordItem } from '../src/mdict-base';

describe('lookupAll in lazy mode', () => {
  const file = new Blob([readFileSync('./tests/data/mini/mini.mdx')]);

  it('finds every entry of a word, like an eager lookup', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    const eager = await MDX.create(file);
    for (const word of ['all hands on deck', 'Austro-', 'apple']) {
      const expected = await eager.lookupAll(word);
      expect(expected).toHaveLength(word === 'apple' ? 1 : 2);
      expect(expected.every(({ definition }) => definition)).toBe(true);
      expect(await lazy.lookupAll(word)).toEqual(expected);
    }
  });

  it('finds entries on both sides of a block border', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    const [first, second] = lazy.keyInfoList as KeyInfoItem[];
    second!.firstKey = first!.lastKey;
    const read = lazy.lookupPartialKeyBlockListByKeyInfoId.bind(lazy);
    const withSameWordInBoth = async (block: number) => {
      const keys = (await read(block)) as KeyWordItem[];
      return block === 1 ? [{ ...keys[0]!, keyText: 'acetylcholinesterase' }, ...keys.slice(1)] : keys;
    };
    Object.assign(lazy, { lookupPartialKeyBlockListByKeyInfoId: withSameWordInBoth });
    const found = await lazy.lookupAll('acetylcholinesterase');
    expect(found.map(({ keyText }) => keyText)).toEqual(['acetylcholinesterase', 'acetylcholinesterase']);
    expect(found[0]!.definition).toContain('acetylcholinesterase');
    expect(found[1]!.definition).toBeTruthy();
  });

  it('finds nothing for a word that is not there', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    expect(await lazy.lookupAll('acetylcholinesterasex')).toEqual([]);
  });
});
