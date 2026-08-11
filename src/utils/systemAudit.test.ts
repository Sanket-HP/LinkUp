import mediaStorageService from '../media/services/MediaStorageService';
import qrService from '../contacts/services/QRService';

export const runSystemAuditUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: Filename Path Traversal Sanitization
    const maliciousName = '../../../../etc/passwd\0file.txt';
    const sanitized = mediaStorageService.sanitizeFilename(maliciousName);
    logResult('Filename Path Traversal Defense', !sanitized.includes('..') && !sanitized.includes('/') && !sanitized.includes('\0'));

    // Test 2: QR Payload Private Key Guard
    const samplePayload = await qrService.generateQRPayload();
    const parsedObj = JSON.parse(samplePayload);
    logResult('QR Payload Private Key Isolation', !('privateKey' in parsedObj) && !('secretKey' in parsedObj));

    // Test 3: System Storage Scope Defense
    const mediaUri = mediaStorageService.finalizeTransfer('tr_audit_101', 'audit_image.jpg', 'fake_data');
    logResult('System Storage Scoped Directory Enforcement', mediaUri.startsWith('file:///linkup/media/'));
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] System audit test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Production System Security & Data Integrity Audit', () => {
  test('Executes system audit assertions cleanly', async () => {
    const res = await runSystemAuditUnitTests();
    expect(res.passed).toBe(true);
  });
});
