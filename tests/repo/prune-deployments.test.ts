// @vitest-environment node
import { describe, it, expect } from 'vitest';
// @ts-expect-error — script .mjs không có file khai báo kiểu
import { planPrune, parseKeep } from '../../scripts/prune-deployments.mjs';

const d = (uid: string, created: number, target: string | null, state = 'READY') => ({ uid, created, target, state, url: uid + '.vercel.app' });
const ids = (l: { uid: string }[]) => l.map(x => x.uid);

describe('planPrune', () => {
  const list = [
    d('p1', 1, 'production'), d('p2', 2, 'production'), d('p3', 3, 'production'),
    d('p4', 4, 'production', 'ERROR'), d('p5', 5, 'production'), d('p6', 6, 'production'),
    d('v1', 7, null), d('v2', 8, null, 'BUILDING'), d('p7', 9, 'production'),
  ];

  it('keeps the N newest READY production deployments and removes the rest', () => {
    const plan = planPrune(list, { keep: 3 });
    expect(ids(plan.keep)).toEqual(['p7', 'v2', 'p6', 'p5']);
    expect(ids(plan.remove)).toEqual(['v1', 'p4', 'p3', 'p2', 'p1']);
  });

  it('never removes the deployment behind the production domain (e.g. after a rollback)', () => {
    const plan = planPrune(list, { keep: 2, protectedIds: ['p1'] });
    expect(ids(plan.keep)).toContain('p1');
    expect(ids(plan.remove)).not.toContain('p1');
  });

  it('never removes deployments that are still building', () => {
    expect(ids(planPrune(list, { keep: 1 }).remove)).not.toContain('v2');
  });

  it('accepts readyState as the state field', () => {
    const plan = planPrune([{ uid: 'a', created: 1, target: 'production', readyState: 'READY' }], { keep: 1 });
    expect(ids(plan.keep)).toEqual(['a']);
  });
});

describe('parseKeep', () => {
  it('defaults to 5 and validates --keep', () => {
    expect(parseKeep([])).toBe(5);
    expect(parseKeep(['--keep', '8'])).toBe(8);
    expect(() => parseKeep(['--keep', '0'])).toThrow();
    expect(() => parseKeep(['--keep', 'x'])).toThrow();
  });
});
