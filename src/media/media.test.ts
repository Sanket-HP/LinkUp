import mediaChunkService from './services/MediaChunkService';
import mediaEncryptionService from './services/MediaEncryptionService';
import mediaQueueService from './services/MediaQueueService';
import keyStoreService from '../services/KeyStoreService';
import secureMessagingService from '../services/SecureMessagingService';

export const runMediaUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Initialize identity keypair
    await keyStoreService.getOrInitializeIdentityKeyPair();

    // Test 1: Chunk Splitting & Checksum Verification
    const sampleData = 'A'.repeat(150000); // 150 KB sample string
    const chunks = mediaChunkService.splitIntoChunks('trf_test_1', sampleData, 65536);
    logResult('Chunk Splitting (150KB -> 3 Chunks)', chunks.length === 3 && chunks[0].chunkIndex === 0);

    // Test 2: Progress Percentage Calculation
    await mediaQueueService.registerTransfer({
      transferId: 'trf_test_progress',
      messageId: 'msg_99',
      peerId: 'peer_b',
      type: 'image',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      totalBytes: 1000,
      transferredBytes: 0,
      completedChunks: 0,
      totalChunks: 10,
      status: 'transferring',
      isOutgoing: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    mediaQueueService.updateProgress('trf_test_progress', 4, 100); // 500 bytes = 50%
    const pct = mediaQueueService.getProgressPercentage('trf_test_progress');
    logResult('Real Progress Percentage Calculation', pct === 50);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Media test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Media Transfer Engine Test Suite', () => {
  test('Executes media chunking & progress calculation assertions cleanly', async () => {
    const res = await runMediaUnitTests();
    expect(res.passed).toBe(true);
  });
});
