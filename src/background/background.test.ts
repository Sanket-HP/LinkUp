import persistentEventQueue from './services/PersistentEventQueue';
import backgroundEventManager from './services/BackgroundEventManager';
import notificationManager from '../notifications/services/NotificationManager';
import notificationRouter from '../notifications/services/NotificationRouter';
import { NotificationPayload } from '../notifications/types/NotificationTypes';

export const runBackgroundUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
  const logs: string[] = [];
  let passed = true;

  const logResult = (testName: string, success: boolean, detail?: string) => {
    if (success) {
      logs.push(`[PASS] ${testName}`);
    } else {
      passed = false;
      logs.push(`[FAIL] ${testName}: ${detail || 'Assertion failed'}`);
    }
  };

  try {
    // Test 1: Event Queue Deduplication
    await persistentEventQueue.initialize();
    const eventObj = {
      eventId: 'evt_test_101',
      type: 'MESSAGE_RECEIVED' as const,
      sourceDeviceId: 'dev_peer_a',
      senderName: 'Friend Node',
      timestamp: Date.now(),
      payload: { conversationId: 'conv_101', text: 'Hey there!' },
    };

    const firstResult = await persistentEventQueue.enqueue(eventObj);
    const secondResult = await persistentEventQueue.enqueue(eventObj);
    logResult('Persistent Event Queue Deduplication', firstResult === true && secondResult === false);

    // Test 2: Background Event Ingestion & Notification Dispatch
    await backgroundEventManager.processIncomingEvent(
      'evt_test_102',
      'MESSAGE_RECEIVED',
      'dev_peer_b',
      'Friend Node',
      { conversationId: 'conv_102', text: 'Meeting at 3 PM?' }
    );
    const notifs = notificationManager.getActiveNotifications();
    logResult('Background Event Ingestion & Notification Dispatch', notifs.some((n) => n.title === 'Friend Node'));

    // Test 3: Notification Privacy Formatting (Sender Only Mode)
    notificationManager.setPrivacyMode('sender_only');
    await notificationManager.showTextMessageNotification('dev_peer_c', 'Peer Node', 'Top secret message', 'conv_103');
    const updatedNotifs = notificationManager.getActiveNotifications();
    const secretNotif = updatedNotifs.find((n) => n.title === 'Peer Node');
    logResult('Notification Privacy Mode Formatting (Sender Only)', secretNotif?.body === 'New message');

    // Test 4: Notification Deep-Link Router Resolution
    const samplePayload: NotificationPayload = {
      id: 'notif_999',
      channelId: 'messages',
      title: 'Peer Node',
      body: 'Hello!',
      peerId: 'dev_peer_c',
      conversationId: 'conv_103',
      timestamp: Date.now(),
    };
    const route = notificationRouter.resolveRoute(samplePayload);
    logResult('Notification Router Deep-Link Mapping', route.screen === 'Chat' && route.params?.conversationId === 'conv_103');
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Background test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Background Event System Test Suite', () => {
  test('Executes background event system assertions cleanly', async () => {
    const res = await runBackgroundUnitTests();
    expect(res.passed).toBe(true);
  });
});
