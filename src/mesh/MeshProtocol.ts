export interface MeshEnvelope {
  version: number;
  packetId: string;
  originDeviceId: string;
  destinationDeviceId: string;
  nextHopDeviceId?: string;
  ttl: number;
  hopCount: number;
  routeId?: string;
  timestamp: number;
  encryptedPayload: string; // End-to-end encrypted payload for final recipient
}

export interface RouteRequestPayload {
  requestId: string;
  originDeviceId: string;
  destinationDeviceId: string;
  hopCount: number;
  visitedNodeIds: string[];
}

export interface RouteResponsePayload {
  requestId: string;
  originDeviceId: string;
  destinationDeviceId: string;
  nextHopDeviceId: string;
  hopCount: number;
  routeId: string;
}

export interface RouteErrorPayload {
  failedDestinationId: string;
  reportingDeviceId: string;
}

export const DEFAULT_MESH_TTL = 8;
export const MAX_RELAY_STORAGE_PACKETS = 50;
export const ROUTE_EXPIRATION_MS = 5 * 60 * 1000; // 5 minutes
