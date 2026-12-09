export const PROJECT: string;
export interface Deployment {
  uid: string;
  created: number;
  target: string | null;
  state?: string;
  readyState?: string;
  url?: string;
}
export type PlannedDeployment = Deployment & { why: string | null };
export function planPrune(
  list: Deployment[],
  opts: { keep: number; protectedIds?: string[] },
): { keep: PlannedDeployment[]; remove: PlannedDeployment[] };
export function parseKeep(argv: string[]): number;
