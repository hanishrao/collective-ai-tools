import { describe, expect, it } from 'vitest';
import { fabricFirst } from './promptsOrder';

describe('fabricFirst', () => {
  it('pins fabric prompts on top, stable within groups', () => {
    const input = [
      { title: 'A', source: 'anthropic' },
      { title: 'F1', source: 'fabric' },
      { title: 'B', source: 'user' },
      { title: 'F2', source: 'fabric' },
    ];
    expect(fabricFirst(input).map((p) => p.title)).toEqual(['F1', 'F2', 'A', 'B']);
  });

  it('returns input unchanged when no fabric prompts exist', () => {
    const input = [{ title: 'A', source: 'anthropic' }];
    expect(fabricFirst(input)).toBe(input);
  });
});
