import messageQueue from '../services/MessageQueue';
import { Message } from '../models/types';

export const runDeliveryUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: Enqueue Message
    const testMsg: Message = {
      id: 'test_msg_101',
      conversationId: 'conv_peer1',
      senderId: 'user_a',
      receiverId: 'user_b',
      text: 'Offline delivery test message',
      content: 'Offline delivery test message',
      timestamp: Date.now(),
      type: 'text',
      status: 'queued',
      isOutgoing: true,
      retryCount: 0,
    };

    const enqueued = await messageQueue.enqueue(testMsg);
    logResult('Enqueue Offline Message', enqueued.status === 'queued' && messageQueue.getQueuedCount() > 0);

    // Test 2: Exponential Backoff Calculation
    const b0 = messageQueue.calculateBackoff(0); // 1s
    const b1 = messageQueue.calculateBackoff(1); // 2s
    const b2 = messageQueue.calculateBackoff(2); // 4s
    const b5 = messageQueue.calculateBackoff(5); // 30s max ceiling
    logResult('Exponential Backoff Calculation', b0 === 1000 && b1 === 2000 && b2 === 4000 && b5 === 30000);

    // Test 3: Dequeue Message on Delivery Confirmation
    await messageQueue.dequeue(testMsg.id);
    const pending = messageQueue.getPendingMessagesForPeer('user_b');
    logResult('Dequeue Delivered Message', !pending.some((m) => m.id === testMsg.id));
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Delivery test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Delivery & Offline Queue Test Suite', () => {
  test('Executes delivery queue assertions cleanly', async () => {
    const res = await runDeliveryUnitTests();
    expect(res.passed).toBe(true);
  });
});
