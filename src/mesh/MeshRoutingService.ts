import {
  MeshEnvelope,
  RouteRequestPayload,
  RouteResponsePayload,
  RouteErrorPayload,
  DEFAULT_MESH_TTL,
} from './MeshProtocol';
import routingTable from './RoutingTable';
import relayQueue from './RelayQueue';
import { createPacket, LinkUpPacket } from '../transports/protocol';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import secureMessagingService from '../services/SecureMessagingService';
import identityService from '../services/IdentityService';
import { useSettingsStore } from '../store/settingsStore';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

class MeshRoutingService {
  private processedMeshPackets: Set<string> = new Set();
  private pendingRouteRequests: Map<string, (nextHop: string | null) => void> = new Map();

  async findNextHop(destinationId: string): Promise<string | null> {
    const route = routingTable.getRoute(destinationId);
    if (route) {
      return route.nextHopDeviceId;
    }
    return null;
  }

  async initiateRouteDiscovery(destinationDeviceId: string): Promise<string | null> {
    const { user } = await identityService.getOrInitializeIdentity();
    const requestId = generateId('rrq');

    const payload: RouteRequestPayload = {
      requestId,
      originDeviceId: user.id,
      destinationDeviceId,
      hopCount: 0,
      visitedNodeIds: [user.id],
    };

    const packet = createPacket('ROUTE_REQUEST', requestId, user.id, 'broadcast', payload);
    logger.info('Mesh', `Broadcasting ROUTE_REQUEST for destination ${destinationDeviceId} (ReqID: ${requestId})`);

    // Store promise resolver for route response
    return new Promise<string | null>((resolve) => {
      this.pendingRouteRequests.set(requestId, resolve);
      
      // Broadcast ROUTE_REQUEST over real P2P transport
      realNearbyTransport.sendMessage('all', {
        id: packet.id,
        conversationId: `conv_${destinationDeviceId}`,
        senderId: user.id,
        recipientId: 'all',
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        if (this.pendingRouteRequests.has(requestId)) {
          this.pendingRouteRequests.delete(requestId);
          logger.warn('Mesh', `Route discovery timed out for destination ${destinationDeviceId}`);
          resolve(null);
        }
      }, 5000);
    });
  }

  async handleRouteRequest(senderId: string, payload: RouteRequestPayload): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();

    // Loop prevention: Check if node already visited
    if (payload.visitedNodeIds.includes(user.id)) {
      return;
    }

    // Record reverse route to origin
    routingTable.addOrUpdateRoute(payload.originDeviceId, senderId, payload.hopCount + 1);

    // If this node IS the destination: reply with ROUTE_RESPONSE
    if (user.id === payload.destinationDeviceId) {
      const responsePayload: RouteResponsePayload = {
        requestId: payload.requestId,
        originDeviceId: payload.originDeviceId,
        destinationDeviceId: user.id,
        nextHopDeviceId: user.id,
        hopCount: payload.hopCount + 1,
        routeId: generateId('route'),
      };

      const packet = createPacket('ROUTE_RESPONSE', generateId('pkt'), user.id, payload.originDeviceId, responsePayload);
      logger.info('Mesh', `Replying with ROUTE_RESPONSE to origin ${payload.originDeviceId}`);

      await realNearbyTransport.sendMessage(senderId, {
        id: packet.id,
        conversationId: `conv_${payload.originDeviceId}`,
        senderId: user.id,
        recipientId: senderId,
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });
      return;
    }

    // Check if user allows mesh relaying
    const allowRelay = useSettingsStore.getState().discoveryVisibility;
    if (!allowRelay) {
      logger.info('Mesh', 'Relay disabled by user preferences. Dropping ROUTE_REQUEST.');
      return;
    }

    // Forward ROUTE_REQUEST to nearby peers
    const updatedVisited = [...payload.visitedNodeIds, user.id];
    const updatedPayload: RouteRequestPayload = {
      ...payload,
      hopCount: payload.hopCount + 1,
      visitedNodeIds: updatedVisited,
    };

    const packet = createPacket('ROUTE_REQUEST', payload.requestId, user.id, 'broadcast', updatedPayload);
    await realNearbyTransport.sendMessage('all', {
      id: packet.id,
      conversationId: `conv_${payload.destinationDeviceId}`,
      senderId: user.id,
      recipientId: 'all',
      text: JSON.stringify(packet),
      content: JSON.stringify(packet),
      timestamp: Date.now(),
      type: 'system',
      status: 'sending',
      isOutgoing: true,
    });
  }

  async handleRouteResponse(senderId: string, payload: RouteResponsePayload): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();

    // Record route to destination
    routingTable.addOrUpdateRoute(payload.destinationDeviceId, senderId, payload.hopCount);

    const resolver = this.pendingRouteRequests.get(payload.requestId);
    if (resolver) {
      this.pendingRouteRequests.delete(payload.requestId);
      resolver(senderId);
      logger.info('Mesh', `Route discovery succeeded! Destination ${payload.destinationDeviceId} reachable via ${senderId}`);
    }

    // Forward response if not final origin
    if (user.id !== payload.originDeviceId) {
      const nextHop = routingTable.getRoute(payload.originDeviceId)?.nextHopDeviceId;
      if (nextHop) {
        const packet = createPacket('ROUTE_RESPONSE', generateId('pkt'), user.id, payload.originDeviceId, payload);
        await realNearbyTransport.sendMessage(nextHop, {
          id: packet.id,
          conversationId: `conv_${payload.originDeviceId}`,
          senderId: user.id,
          recipientId: nextHop,
          text: JSON.stringify(packet),
          content: JSON.stringify(packet),
          timestamp: Date.now(),
          type: 'system',
          status: 'sending',
          isOutgoing: true,
        });
      }
    }
  }

  async routePacket(envelope: MeshEnvelope): Promise<boolean> {
    const { user } = await identityService.getOrInitializeIdentity();

    // 1. Loop Prevention & Duplicate Suppression
    if (this.processedMeshPackets.has(envelope.packetId)) {
      logger.info('Mesh', `Loop Prevention: Dropped duplicate mesh packet ${envelope.packetId}`);
      return false;
    }
    this.processedMeshPackets.add(envelope.packetId);

    // 2. TTL Verification
    if (envelope.ttl <= 0) {
      logger.warn('Mesh', `TTL Expired: Packet ${envelope.packetId} reached hop count ceiling (${envelope.hopCount} hops)`);
      return false;
    }

    // 3. Final Destination Check
    if (user.id === envelope.destinationDeviceId) {
      logger.info('Mesh', `Mesh Envelope ${envelope.packetId} reached final destination ${user.id} (${envelope.hopCount} hops)!`);
      // Decrypt E2E Payload
      try {
        const payloadObj = JSON.parse(envelope.encryptedPayload);
        secureMessagingService.decryptIncomingMessage(envelope.originDeviceId, payloadObj);
      } catch (err) {
        logger.error('Mesh', 'Error decrypting multi-hop E2E payload at destination:', err);
      }
      return true;
    }

    // 4. Relay Permission Check
    const allowRelay = useSettingsStore.getState().discoveryVisibility;
    if (!allowRelay) {
      logger.warn('Mesh', `Relay Disabled: Device ${user.id} refused to relay packet ${envelope.packetId}`);
      return false;
    }

    // 5. Next Hop Lookup & Store-and-Forward Queueing
    let nextHopId = envelope.nextHopDeviceId || (await this.findNextHop(envelope.destinationDeviceId));
    if (!nextHopId) {
      logger.info('Mesh', `Destination ${envelope.destinationDeviceId} unreachable. Holding in RelayQueue.`);
      relayQueue.enqueueRelayPacket(envelope);
      return false;
    }

    // 6. Forward Mesh Envelope Packet
    const forwardedEnvelope: MeshEnvelope = {
      ...envelope,
      ttl: envelope.ttl - 1,
      hopCount: envelope.hopCount + 1,
      nextHopDeviceId: nextHopId,
    };

    const packet = createPacket('MESH_ENVELOPE', envelope.packetId, user.id, nextHopId, forwardedEnvelope);
    logger.info('Mesh', `Relaying Mesh Envelope ${envelope.packetId} to next hop ${nextHopId} (TTL: ${forwardedEnvelope.ttl})`);

    await realNearbyTransport.sendMessage(nextHopId, {
      id: packet.id,
      conversationId: `conv_${envelope.destinationDeviceId}`,
      senderId: user.id,
      recipientId: nextHopId,
      text: JSON.stringify(packet),
      content: JSON.stringify(packet),
      timestamp: Date.now(),
      type: 'system',
      status: 'sending',
      isOutgoing: true,
    });

    return true;
  }
}

export const meshRoutingService = new MeshRoutingService();
export default meshRoutingService;
