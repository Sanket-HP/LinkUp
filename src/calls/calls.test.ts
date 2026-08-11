import { useCallStore } from './store/callStore';
import audioEngine from './services/AudioEngine';
import callHistoryService from './services/CallHistoryService';
import { CallSession, CallHistoryItem } from './models/CallSession';

export const runCallsUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: Call Session Creation & State Machine Transition
    const session: CallSession = {
      callId: 'call_test_101',
      callerId: 'user_a',
      receiverId: 'user_b',
      type: 'audio',
      state: 'calling',
      startedAt: Date.now(),
      durationSeconds: 0,
      muted: false,
      cameraEnabled: false,
      speakerEnabled: false,
    };
    useCallStore.getState().setCallSession(session);
    useCallStore.getState().updateCallState('connected');

    const active = useCallStore.getState().activeCall;
    logResult('Call Session Creation & Transition to Connected', active?.state === 'connected');

    // Test 2: Audio Engine Mute & Speaker Toggle
    audioEngine.setMuted(true);
    audioEngine.setSpeakerEnabled(true);
    logResult('Audio Engine Mute & Speaker State', audioEngine.getIsMuted() === true && audioEngine.getIsSpeakerOn() === true);

    // Test 3: Call History Persistence
    const historyItem: CallHistoryItem = {
      id: 'his_test_1',
      peerId: 'user_b',
      callType: 'audio',
      type: 'outgoing',
      result: 'completed',
      startedAt: Date.now(),
      durationSeconds: 124,
    };
    await callHistoryService.addHistoryItem(historyItem);
    const history = await callHistoryService.loadHistory();
    logResult('Call History Item Persistence', history.some((h) => h.id === 'his_test_1'));

    // Test 4: Duration Increment
    useCallStore.getState().incrementDuration();
    const updated = useCallStore.getState().activeCall;
    logResult('Duration Timer Increment', updated?.durationSeconds === 1);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Calls test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Voice Calling Architecture Test Suite', () => {
  test('Executes voice calling assertions cleanly', async () => {
    const res = await runCallsUnitTests();
    expect(res.passed).toBe(true);
  });
});
