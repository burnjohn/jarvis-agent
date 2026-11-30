import { describe, expect, it } from 'vitest';
import { parseChecklist, segmentStates } from './statusModel';

describe('segmentStates', () => {
  it('marks earlier segments done and the stage current', () => {
    expect(segmentStates('Implementing')).toEqual([
      'done',
      'done',
      'done',
      'current',
      'pending',
      'pending',
      'pending',
    ]);
  });

  it('keeps spec and plan current together while the task waits for approval', () => {
    expect(segmentStates('Spec Review')).toEqual([
      'done',
      'current',
      'current',
      'pending',
      'pending',
      'pending',
      'pending',
    ]);
  });

  it('finishes every segment when done and has no current one when halted', () => {
    expect(segmentStates('Done').every((state) => state === 'done')).toBe(true);
    expect(segmentStates('Failed').every((state) => state === 'pending')).toBe(true);
  });
});

describe('parseChecklist', () => {
  it('reads checked and unchecked items and ignores other lines', () => {
    const items = parseChecklist('# Tasks\n- [x] Add route\n- [ ] Add test\n* [X] Docs\ntext');
    expect(items).toEqual([
      { text: 'Add route', done: true },
      { text: 'Add test', done: false },
      { text: 'Docs', done: true },
    ]);
  });

  it('is empty without a file', () => {
    expect(parseChecklist(null)).toEqual([]);
  });
});
