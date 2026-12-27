import { readFileSync } from 'node:fs';
import { expect } from '@jest/globals';
import { MDX } from '../src';
import { KeyWordItem } from '../src/mdict-base';

// A key's record ends where the next one starts. A key block decoded on its
// own, as a lazy lookup does, doesn't have that for its last key.
describe('the last key of a block in lazy mode', () => {
  const file = new Blob([readFileSync('./tests/data/mini/mini.mdx')]);

  it('has its whole definition, in every block', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    const eager = await MDX.create(file);
    const ends = new Map(eager.keywordList.map((key) => [key.recordStartOffset, key]));
    let checked = 0;
    for (let block = 0; block < lazy.keyInfoList.length; block++) {
      const keys = (await lazy.lookupPartialKeyBlockListByKeyInfoId(block)) as KeyWordItem[];
      const last = keys[keys.length - 1]!;
      const expected = await eager.fetch(ends.get(last.recordStartOffset)!);
      // The sample file is cut off: the records of its later blocks are missing.
      if (!expected.definition) continue;
      expect(await lazy.fetch(last)).toEqual(expected);
      checked++;
    }
    expect(checked).toBeGreaterThan(1);
  });

  it('is found by lookup', async () => {
    const lazy = await MDX.create(file, { lazy: true });
    const { definition } = await lazy.lookup('acetylcholinesterase');
    expect(definition).toContain('acetylcholinesterase');
  });
});
