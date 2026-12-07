import { useCallback, useEffect, useRef, useState } from 'react';
import { JACKPOT_BASE, JACKPOT_PER_SECOND, type GameId } from './games/config';
import { useStore } from './store';
import { themes } from './theme';

export function useTheme() {
  const mode = useStore((state) => state.settings.theme ?? 'light');
  return { mode, isDark: mode === 'dark', colors: themes[mode] };
}

const EPOCH = Date.now();

export function useJackpot(): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return JACKPOT_BASE + Math.floor((now - EPOCH) / 1000) * JACKPOT_PER_SECOND;
}

// Leaving a game mid-round settles it instead of leaving the wallet locked.
export function useSettleOnUnmount(game: GameId) {
  useEffect(
    () => () => {
      const pending = useStore.getState().wallet.pending;
      if (pending?.game === game) useStore.getState().settlePending();
    },
    [game],
  );
}

// Game animation timers must not fire after the screen unmounts.
export function useGameTimers() {
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearIntervalSafe = useCallback(() => {
    if (interval.current) clearInterval(interval.current);
    interval.current = null;
  }, []);

  const setTimeoutSafe = useCallback((fn: () => void, ms: number) => {
    timeouts.current.push(setTimeout(fn, ms));
  }, []);

  const setIntervalSafe = useCallback(
    (fn: () => void, ms: number) => {
      clearIntervalSafe();
      interval.current = setInterval(fn, ms);
    },
    [clearIntervalSafe],
  );

  useEffect(
    () => () => {
      timeouts.current.forEach(clearTimeout);
      clearIntervalSafe();
    },
    [clearIntervalSafe],
  );

  return { setTimeoutSafe, setIntervalSafe, clearIntervalSafe };
}
