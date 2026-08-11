import videoEngine from './services/VideoEngine';
import callService from './services/CallService';
import { useCallStore } from './store/callStore';

export const runVideoUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: Video Engine Initialization & Toggle
    await videoEngine.startCamera((frame) => {});
    logResult('Video Engine Start Camera', videoEngine.getIsCameraEnabled() === true && videoEngine.getIsFrontCamera() === true);

    videoEngine.toggleCamera(false);
    logResult('Video Engine Toggle Camera Off', videoEngine.getIsCameraEnabled() === false);

    videoEngine.switchCamera();
    logResult('Video Engine Switch Camera (Rear)', videoEngine.getIsFrontCamera() === false);

    // Test 2: CallService Video Session Start
    await callService.startVideoCall('peer_video_user');
    const activeCall = useCallStore.getState().activeCall;
    logResult('CallService Start Video Call', activeCall?.type === 'video' && activeCall?.cameraEnabled === true);

    // Cleanup
    videoEngine.release();
    callService.endCall();
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Video test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Video Calling Architecture Test Suite', () => {
  test('Executes video engine & call session assertions cleanly', async () => {
    const res = await runVideoUnitTests();
    expect(res.passed).toBe(true);
  });
});
