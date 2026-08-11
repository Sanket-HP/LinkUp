import { ConnectionStatus, NearbyPeer } from '../models/types';
import messageQueue from './MessageQueue';
import secureMessagingService from './SecureMessagingService';
import { logger } from '../utils/logger';

export interface PeerConnectionState {
  peerId: string;
  status: ConnectionStatus;
  reconnectAttempts: number;
  lastAttemptAt: number;
}

class ConnectionManager {
  private connectionStates: Map<string, PeerConnectionState> = new Map();
  private reconnectTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  registerPeer(peer: NearbyPeer): void {
    const existing = this.connectionStates.get(peer.id);
    if (!existing) {
      this.connectionStates.set(peer.id, {
        peerId: peer.id,
        status: peer.status,
        reconnectAttempts: 0,
        lastAttemptAt: Date.now(),
      });
      logger.info('Reconnect', `Registered connection state tracking for peer ${peer.id}`);
    } else {
      existing.status = peer.status;
    }
  }

  handlePeerConnected(peerId: string, peerPublicKey?: string): void {
    const state = this.connectionStates.get(peerId) || {
      peerId,
      status: 'connected',
      reconnectAttempts: 0,
      lastAttemptAt: Date.now(),
    };

    state.status = 'connected';
    state.reconnectAttempts = 0;
    state.lastAttemptAt = Date.now();
    this.connectionStates.set(peerId, state);

    // Clear any pending reconnect timers for this peer
    const timer = this.reconnectTimers.get(peerId);
    if (timer) {
      clearTimeout(timer);
      this.reconnectTimers.delete(peerId);
    }

    logger.info('Reconnect', `Peer ${peerId} successfully connected. Resuming queue & sync pipeline.`);
  }

  handlePeerDisconnected(peerId: string, onAttemptReconnect?: () => Promise<void>): void {
    const state = this.connectionStates.get(peerId) || {
      peerId,
      status: 'disconnected',
      reconnectAttempts: 0,
      lastAttemptAt: Date.now(),
    };

    state.status = 'disconnected';
    secureMessagingService.invalidateSession(peerId);

    // Controlled exponential backoff reconnection (max 4 attempts: 1s, 2s, 4s, 8s)
    if (state.reconnectAttempts < 4 && onAttemptReconnect) {
      state.status = 'reconnecting';
      state.reconnectAttempts++;
      const backoffDelay = Math.pow(2, state.reconnectAttempts) * 1000;
      logger.info('Reconnect', `Scheduling reconnection attempt ${state.reconnectAttempts} for ${peerId} in ${backoffDelay}ms`);

      const timer = setTimeout(async () => {
        try {
          await onAttemptReconnect();
        } catch (err) {
          logger.error('Reconnect', `Reconnection attempt failed for ${peerId}:`, err);
        }
      }, backoffDelay);

      this.reconnectTimers.set(peerId, timer);
    } else {
      logger.warn('Reconnect', `Max reconnection attempts reached or no callback for peer ${peerId}`);
    }

    this.connectionStates.set(peerId, state);
  }

  getPeerStatus(peerId: string): ConnectionStatus {
    return this.connectionStates.get(peerId)?.status || 'disconnected';
  }
}

export const connectionManager = new ConnectionManager();
export default connectionManager;
