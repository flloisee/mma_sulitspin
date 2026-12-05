import * as Haptics from 'expo-haptics';
import { useStore } from './store';

export type HapticKind = 'light' | 'selection' | 'success' | 'error';

export function haptic(kind: HapticKind) {
  if (!useStore.getState().settings.haptics) return;
  const run =
    kind === 'selection'
      ? Haptics.selectionAsync()
      : kind === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : kind === 'error'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
}
