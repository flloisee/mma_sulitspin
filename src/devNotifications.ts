import Constants from 'expo-constants';
import type * as NotificationsNS from 'expo-notifications';
import { DevSettings, Platform } from 'react-native';

type LocalNotifications = Pick<
  typeof NotificationsNS,
  | 'setNotificationHandler'
  | 'getPermissionsAsync'
  | 'requestPermissionsAsync'
  | 'scheduleNotificationAsync'
  | 'AndroidNotificationPriority'
>;

function getNotifications(): LocalNotifications | null {
  try {
    // Load local-notification submodules directly so expo-notifications' barrel
    // doesn't pull in getExpoPushTokenAsync -> expo-application (missing in Expo Go).
    const { setNotificationHandler } =
      require('expo-notifications/build/NotificationsHandler') as typeof NotificationsNS;
    const { getPermissionsAsync, requestPermissionsAsync } =
      require('expo-notifications/build/NotificationPermissions') as typeof NotificationsNS;
    const { scheduleNotificationAsync } =
      require('expo-notifications/build/scheduleNotificationAsync') as typeof NotificationsNS;
    const { AndroidNotificationPriority } =
      require('expo-notifications/build/Notifications.types') as typeof NotificationsNS;
    return {
      setNotificationHandler,
      getPermissionsAsync,
      requestPermissionsAsync,
      scheduleNotificationAsync,
      AndroidNotificationPriority,
    };
  } catch {
    return null;
  }
}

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
const DEV_NOTIFY_BASE_PORT = 8787;
const DEV_NOTIFY_PORT_COUNT = 21;
const DEV_NOTIFY_APP = 'sulitspin-notify';
const DEV_CLIENT_ID = `${Platform.OS}-${Math.random().toString(36).slice(2, 6)}`;

type NotifyPayload = {
  app: string;
  seq?: number;
  session?: string;
  id?: unknown;
};

/** Check that a /wait JSON response came from SulitSpin's notify server. */
export function isNotifyServerPayload(data: unknown): data is NotifyPayload {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as { app?: unknown }).app === DEV_NOTIFY_APP
  );
}

/** Extract hostname/IP from an Expo hostUri or debuggerHost string. */
export function extractDevHost(hostUri: string | null | undefined): string | null {
  if (!hostUri) return null;
  const host = hostUri.split(':')[0]?.trim();
  return host || null;
}

function isDevNotifyId(value: unknown): value is DevNotifyId {
  return value === '1' || value === '2' || value === '3';
}

async function ensureNotificationReady(
  Notifications: LocalNotifications,
): Promise<{ granted: boolean; status: string }> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return { granted: true, status: current.status };
  const requested = await Notifications.requestPermissionsAsync();
  return { granted: requested.granted, status: requested.status };
}

export async function sendDevNotification(id: DevNotifyId): Promise<string> {
  const Notifications = getNotifications();
  if (!Notifications) return 'notifications module unavailable';
  const perm = await ensureNotificationReady(Notifications);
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

async function reportStatus(
  host: string,
  port: number,
  clientId: string,
  msg: string,
): Promise<void> {
  try {
    await fetch(
      `http://${host}:${port}/status?client=${encodeURIComponent(clientId)}&msg=${encodeURIComponent(msg)}`,
    );
  } catch {
    // Best-effort dev telemetry only.
  }
}

async function probeDevNotifyPort(
  host: string,
  port: number,
  clientId: string,
  signal: AbortSignal,
): Promise<{ port: number; seq?: number; session?: string } | null> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const res = await fetch(
      `http://${host}:${port}/wait?after=0&session=&client=${encodeURIComponent(clientId)}`,
      { signal: controller.signal },
    );
    if (res.status !== 200) return null;
    const data = (await res.json()) as unknown;
    if (!isNotifyServerPayload(data)) return null;
    return { port, seq: data.seq, session: data.session };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

async function findDevNotifyPort(
  host: string,
  clientId: string,
  signal: AbortSignal,
): Promise<{ port: number; seq?: number; session?: string } | null> {
  const ports = Array.from({ length: DEV_NOTIFY_PORT_COUNT }, (_, i) => DEV_NOTIFY_BASE_PORT + i);
  const results = await Promise.all(ports.map((p) => probeDevNotifyPort(host, p, clientId, signal)));
  return results.find((r) => r !== null) ?? null;
}

async function pollDevNotifyServer(
  host: string,
  clientId: string,
  signal: AbortSignal,
): Promise<void> {
  let port: number | null = null;
  let seq = 0;
  let session = '';

  while (!signal.aborted) {
    try {
      if (port === null) {
        const found = await findDevNotifyPort(host, clientId, signal);
        if (!found) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        port = found.port;
        if (typeof found.seq === 'number') seq = found.seq;
        if (typeof found.session === 'string') session = found.session;
        continue;
      }

      const res = await fetch(
        `http://${host}:${port}/wait?after=${seq}&session=${encodeURIComponent(session)}&client=${encodeURIComponent(clientId)}`,
        { signal },
      );
      if (res.status === 200) {
        const data = (await res.json()) as unknown;
        if (!isNotifyServerPayload(data)) {
          port = null;
          continue;
        }
        if (typeof data.session === 'string') session = data.session;
        if (typeof data.seq === 'number') seq = data.seq;
        if (isDevNotifyId(data.id)) {
          const activePort = port;
          sendDevNotification(data.id)
            .then((result) => reportStatus(host, activePort, clientId, `[${data.id}] ${result}`))
            .catch((err: unknown) => {
              const message = err instanceof Error ? err.message : String(err);
              return reportStatus(host, activePort, clientId, `[${data.id}] error: ${message}`);
            });
        }
      } else if (res.status !== 204) {
        port = null;
      }
    } catch {
      if (signal.aborted) return;
      port = null;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

/** Register dev-menu items and Wi-Fi long-poll listener for hardcoded notifications. */
export function setupDevNotifications(): () => void {
  if (!__DEV__ || Platform.OS === 'web') return () => {};
  const Notifications = getNotifications();
  if (!Notifications) return () => {};

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });

  ensureNotificationReady(Notifications).catch(() => {});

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
    pollDevNotifyServer(host, DEV_CLIENT_ID, controller.signal).catch(() => {});
  }

  return () => controller.abort();
}
