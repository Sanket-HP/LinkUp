import { MeshEnvelope, MAX_RELAY_STORAGE_PACKETS } from './MeshProtocol';
import { logger } from '../utils/logger';

class RelayQueue {
  private relayPackets: MeshEnvelope[] = [];

  enqueueRelayPacket(envelope: MeshEnvelope): boolean {
    // Check if packet already in queue
    if (this.relayPackets.some((p) => p.packetId === envelope.packetId)) {
      return false;
    }

    // Bounded capacity protection
    if (this.relayPackets.length >= MAX_RELAY_STORAGE_PACKETS) {
      const dropped = this.relayPackets.shift();
      logger.warn('RelayQueue', `Relay queue full (${MAX_RELAY_STORAGE_PACKETS}). Dropped oldest relay packet ${dropped?.packetId}`);
    }

    this.relayPackets.push(envelope);
    logger.info('RelayQueue', `Enqueued encrypted store-and-forward relay packet ${envelope.packetId} for destination ${envelope.destinationDeviceId}`);
    return true;
  }

  getRelayPacketsForDestination(destinationDeviceId: string): MeshEnvelope[] {
    return this.relayPackets.filter((p) => p.destinationDeviceId === destinationDeviceId);
  }

  removeRelayPacket(packetId: string): void {
    this.relayPackets = this.relayPackets.filter((p) => p.packetId !== packetId);
    logger.info('RelayQueue', `Removed forwarded relay packet ${packetId}`);
  }

  getQueueCount(): number {
    return this.relayPackets.length;
  }

  clear(): void {
    this.relayPackets = [];
  }
}

export const relayQueue = new RelayQueue();
export default relayQueue;
