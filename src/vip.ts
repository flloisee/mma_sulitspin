import { VIP_TIERS } from './games/config';

export function vipTier(wagered: number) {
  let index = 0;
  for (let i = 0; i < VIP_TIERS.length; i += 1) {
    if (wagered >= VIP_TIERS[i]!.minWagered) index = i;
  }
  const current = VIP_TIERS[index]!;
  const next = VIP_TIERS[index + 1];
  const progress = next
    ? Math.min(1, (wagered - current.minWagered) / (next.minWagered - current.minWagered))
    : 1;
  return { index, current, next: next ?? null, progress };
}
