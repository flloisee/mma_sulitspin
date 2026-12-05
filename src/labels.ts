import { GAME_CONFIG } from './games/config';
import type { Txn } from './store';

export function txnTitle(txn: Txn): string {
  if (txn.kind === 'round') {
    return txn.game ? GAME_CONFIG[txn.game].name : 'Game round';
  }
  if (txn.kind === 'deposit') return 'Deposit';
  if (txn.kind === 'withdraw') return 'Withdrawal';
  return 'Bonus';
}
