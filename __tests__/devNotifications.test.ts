import { describe, expect, test } from '@jest/globals';
import {
  DEV_NOTIFICATIONS,
  extractDevHost,
  isNotifyServerPayload,
} from '../src/devNotifications';

describe('devNotifications', () => {
  test('extracts host from Expo hostUri or debuggerHost', () => {
    expect(extractDevHost('192.168.1.42:8081')).toBe('192.168.1.42');
    expect(extractDevHost('localhost:8081')).toBe('localhost');
    expect(extractDevHost('')).toBeNull();
    expect(extractDevHost(null)).toBeNull();
  });

  test('defines the three hardcoded script notifications', () => {
    expect(DEV_NOTIFICATIONS['1'].body).toBe('BONUS UNLOCKED!');
    expect(DEV_NOTIFICATIONS['2'].body).toBe('WELCOME BACK, BERTING_VIP! YOUR BONUS IS WAITING.');
    expect(DEV_NOTIFICATIONS['3'].body).toBe('WE MISS YOU, JOMAR! ₱200 FREE SPINS.');
  });

  test('identifies SulitSpin notify server payloads', () => {
    expect(isNotifyServerPayload({ app: 'sulitspin-notify', seq: 1 })).toBe(true);
    expect(isNotifyServerPayload({ seq: 1 })).toBe(false);
    expect(isNotifyServerPayload({ app: 'other-server' })).toBe(false);
    expect(isNotifyServerPayload(null)).toBe(false);
  });
});
