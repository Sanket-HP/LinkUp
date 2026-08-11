import contactService from './services/ContactService';
import qrService from './services/QRService';
import { LinkUpProfile } from './models/LinkUpContact';

export const runContactsUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: QR Payload Generation & Parsing
    const qrPayload = await qrService.generateQRPayload();
    const qrResult = qrService.parseAndValidateQR(qrPayload);
    logResult('QR Code Payload Generation & Validation', qrResult.valid === true && qrResult.payload?.version === 1);

    // Test 2: QR Identity Fingerprint Verification & Mismatch Detection
    const keyA = 'lk_pub_user_a_key_123';
    const keyB = 'lk_pub_user_b_key_456';
    const matchSuccess = qrService.verifyScannedIdentity(keyA, keyA);
    const mismatchSuccess = qrService.verifyScannedIdentity(keyA, keyB);
    logResult('QR Out-of-Band Key Match & Mismatch Detection', matchSuccess === true && mismatchSuccess === false);

    // Test 3: Incoming Contact Request & State Transition
    const senderProfile: LinkUpProfile = {
      userId: 'user_req_99',
      deviceId: 'dev_req_99',
      displayName: 'Aarav Sharma',
      username: '@aarav',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await contactService.handleIncomingContactRequest('user_req_99', {
      requestId: 'req_99',
      senderProfile,
      senderPublicKey: keyA,
    });

    const requests = await contactService.loadRequests();
    const reqFound = requests.some((r) => r.id === 'req_99');
    logResult('Incoming Contact Request Ingestion', reqFound);

    // Test 4: Accept Contact Request -> Trusted State
    await contactService.acceptContactRequest('req_99');
    const contacts = await contactService.loadContacts();
    const trustedContact = contacts.find((c) => c.userId === 'user_req_99');
    logResult('Accept Contact Request -> Trusted State', trustedContact?.state === 'trusted');

    // Test 5: Block Contact Enforcement
    await contactService.blockContact('user_req_99');
    const isBlocked = contactService.isBlocked('user_req_99');
    logResult('Block Contact Enforcement', isBlocked === true);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Contacts test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Contacts & QR Security Test Suite', () => {
  test('Executes contacts & QR assertions cleanly', async () => {
    const res = await runContactsUnitTests();
    expect(res.passed).toBe(true);
  });
});
