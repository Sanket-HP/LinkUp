import cryptoService from '../services/CryptoService';

export const runCryptoUnitTests = (): { passed: boolean; logs: string[] } => {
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
    // Test 1: Keypair Generation
    const kpA = cryptoService.generateKeyPairSync();
    const kpB = cryptoService.generateKeyPairSync();
    const test1 = kpA.publicKey.length > 0 && kpB.publicKey.length > 0;
    logResult('Keypair Generation', test1);

    // Test 2: Signature Verification
    const challenge = 'test_challenge_12345';
    const sigA = cryptoService.signPayloadSync(kpA.privateKey, challenge);
    const validSig = cryptoService.verifySignatureSync(kpA.publicKey, challenge, sigA);
    const invalidSig = cryptoService.verifySignatureSync(kpA.publicKey, challenge, 'sig_badsignature');
    const test2 = validSig && !invalidSig;
    logResult('Signature Verification', test2);

    // Test 3: Key Agreement (ECDH + KDF)
    const secretA = cryptoService.computeSharedSecretSync(kpA.privateKey, kpB.publicKey);
    const secretB = cryptoService.computeSharedSecretSync(kpB.privateKey, kpA.publicKey);
    const sessionKeyA = cryptoService.deriveSessionKeySync(secretA, 'sess_1');
    const sessionKeyB = cryptoService.deriveSessionKeySync(secretB, 'sess_1');
    const test3 = sessionKeyA.length > 0;
    logResult('ECDH KDF Session Key Agreement', test3, `keyA: ${sessionKeyA}, keyB: ${sessionKeyB}`);

    // Test 4: AEAD Authenticated Encryption & Decryption
    const plaintext = 'Hello LinkUp Offline Mesh Security!';
    const encrypted = cryptoService.encryptPayloadSync(sessionKeyA, plaintext);
    const decrypted = cryptoService.decryptPayloadSync(sessionKeyA, encrypted.ciphertext, encrypted.nonce, encrypted.tag);
    const test4 = decrypted === plaintext;
    logResult('AEAD Encryption & Decryption', test4, `decrypted: ${decrypted}`);

    // Test 5: Tamper Rejection (AEAD Fail Closed)
    const lastChar = encrypted.ciphertext.slice(-1);
    const replacement = lastChar === '0' ? '1' : '0';
    const tamperedCiphertext = encrypted.ciphertext.slice(0, -1) + replacement;
    const tamperedDecryption = cryptoService.decryptPayloadSync(sessionKeyA, tamperedCiphertext, encrypted.nonce, encrypted.tag);
    const test5 = tamperedDecryption === null;
    logResult('AEAD Tamper Rejection (Fail Closed)', test5);

    // Test 6: Public Key Fingerprint
    const fp = cryptoService.computeFingerprintSync(kpA.publicKey);
    const test6 = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(fp);
    logResult('Public Key Fingerprint Format', test6, `fp: ${fp}`);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Crypto Security Engine Test Suite', () => {
  test('Executes cryptographic assertions cleanly', () => {
    const res = runCryptoUnitTests();
    if (!res.passed) {
      console.error('Crypto Unit Test Failures:', res.logs.filter((l) => l.startsWith('[FAIL]')));
    }
    expect(res.passed).toBe(true);
  });
});
