import routingTable from './RoutingTable';
import relayQueue from './RelayQueue';
import meshRoutingService from './MeshRoutingService';
import { MeshEnvelope } from './MeshProtocol';

export const runMeshUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: Routing Table Route Addition & Metric Lookup
    routingTable.clear();
    routingTable.addOrUpdateRoute('device_C', 'device_B', 2);
    const route = routingTable.getRoute('device_C');
    logResult('Routing Table Add & Metric Lookup', route?.nextHopDeviceId === 'device_B' && route.hopCount === 2);

    // Test 2: Relay Queue Bounded Capacity (50 Packets Limit)
    relayQueue.clear();
    for (let i = 0; i < 55; i++) {
      const envelope: MeshEnvelope = {
        version: 1,
        packetId: `pkt_${i}`,
        originDeviceId: 'device_A',
        destinationDeviceId: 'device_C',
        ttl: 8,
        hopCount: 1,
        timestamp: Date.now(),
        encryptedPayload: 'test_payload',
      };
      relayQueue.enqueueRelayPacket(envelope);
    }
    logResult('Relay Queue Bounded Capacity (50 Ceiling)', relayQueue.getQueueCount() <= 50);

    // Test 3: TTL Decrementing & Expiration Check
    const expiredEnvelope: MeshEnvelope = {
      version: 1,
      packetId: 'pkt_expired_999',
      originDeviceId: 'device_A',
      destinationDeviceId: 'device_Z',
      ttl: 0, // Expired TTL
      hopCount: 8,
      timestamp: Date.now(),
      encryptedPayload: 'test_payload',
    };
    const routed = await meshRoutingService.routePacket(expiredEnvelope);
    logResult('TTL Expiration Drop (TTL <= 0)', routed === false);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Mesh test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Multi-Hop Mesh Protocol Test Suite', () => {
  test('Executes AODV routing & relay queue assertions cleanly', async () => {
    const res = await runMeshUnitTests();
    expect(res.passed).toBe(true);
  });
});
