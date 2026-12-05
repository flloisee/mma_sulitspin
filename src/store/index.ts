import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSulitspinStore } from './store';

export const useStore = createSulitspinStore(AsyncStorage);

export { hydrateStore } from './store';
export type {
  BeginRoundResult,
  PendingRound,
  Player,
  Settings,
  StoreActions,
  StoreState,
  SulitspinState,
  SulitspinStore,
  Txn,
  TxnKind,
  Wallet,
} from './store';
