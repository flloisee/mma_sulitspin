import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { DevSettings, Platform } from 'react-native';

export type DevNotifyId = '1' | '2' | '3';

export const DEV_NOTIFICATIONS: Record<
  DevNotifyId,
  { label: string; title: string; body: string }
> = {
  '1': {
    label: 'Notify 1: BONUS UNLOCKED!',
    title: 'SulitSpin',
    body: 'BONUS UNLOCKED!',
  },
  '2': {
    label: 'Notify 2: WELCOME BACK, BERTING_VIP!',
    title: 'SulitSpin',
    body: 'WELCOME BACK, BERTING_VIP! YOUR BONUS IS WAITING.',
  },
  '3': {
    label: 'Notify 3: WE MISS YOU, JOMAR!',
    title: 'SulitSpin',
    body: 'WE MISS YOU, JOMAR! ₱200 FREE SPINS.',
  },
};

const NOTIFY_IDS: readonly DevNotifyId[] = ['1', '2', '3'];
const DEV_NOTIFY_PORT = 8787;

/** Extract hostname/IP from an Expo hostUri or debuggerHost string. */
export function extractDevHost(hostUri: string | null | undefined): string | null {
  if (!hostUri) return null;
  const host = hostUri.split(':')[0]?.trim();
  return host || null;
}

function isDevNotifyId(value: unknown): value is DevNotifyId {
  return value === '1' || value === '2' || value === '3';
}

async function ensureNotificationReady(): Promise<{ granted: boolean; status: string }> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return { granted: true, status: current.status };
  const requested = await Notifications.requestPermissionsAsync();
  return { granted: requested.granted, status: requested.status };
}

export async function sendDevNotification(id: DevNotifyId): Promise<string> {
  const perm = await ensureNotificationReady();
  if (!perm.granted) {
    return `permission denied (${perm.status})`;
  }
  const { title, body } = DEV_NOTIFICATIONS[id];
  const scheduledId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: [0, 250, 250, 250],
    },
    trigger: null,
  });
  return `scheduled (${scheduledId})`;
}

async function reportStatus(host: string, msg: string): Promise<void> {
  try {
    await fetch(`http://${host}:${DEV_NOTIFY_PORT}/status?msg=${encodeURIComponent(msg)}`);
  } catch {
    // Best-effort dev telemetry only.
  }
}

async function pollDevNotifyServer(host: string, signal: AbortSignal): Promise<void> {
  let seq = 0;
  let session = '';

  while (!signal.aborted) {
    try {
      const res = await fetch(
        `http://${host}:${DEV_NOTIFY_PORT}/wait?after=${seq}&session=${encodeURIComponent(session)}`,
        { signal },
      );
      if (res.status === 200) {
        const data = (await res.json()) as { seq?: number; session?: string; id?: unknown };
        if (typeof data.session === 'string') session = data.session;
        if (typeof data.seq === 'number') seq = data.seq;
        if (isDevNotifyId(data.id)) {
          sendDevNotification(data.id)
            .then((result) => reportStatus(host, `[${data.id}] ${result}`))
            .catch((err: unknown) => {
              const message = err instanceof Error ? err.message : String(err);
              return reportStatus(host, `[${data.id}] error: ${message}`);
            });
        }
      }
    } catch {
      if (signal.aborted) return;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

/** Register dev-menu items and Wi-Fi long-poll listener for hardcoded notifications. */
export function setupDevNotifications(): () => void {
  if (!__DEV__ || Platform.OS === 'web') return () => {};

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });

  ensureNotificationReady().catch(() => {});

  for (const id of NOTIFY_IDS) {
    DevSettings.addMenuItem(DEV_NOTIFICATIONS[id].label, () => {
      sendDevNotification(id).catch(() => {});
    });
  }

  const controller = new AbortController();
  const host = extractDevHost(
    Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost,
  );
  if (host) {
    pollDevNotifyServer(host, controller.signal).catch(() => {});
  }

  return () => controller.abort();
}
