import { ROUTE_EXPIRATION_MS } from './MeshProtocol';
import { logger } from '../utils/logger';

export interface MeshRoute {
  destinationDeviceId: string;
  nextHopDeviceId: string;
  hopCount: number;
  discoveredAt: number;
  expiresAt: number;
}

class RoutingTable {
  private routes: Map<string, MeshRoute> = new Map();

  addOrUpdateRoute(destinationId: string, nextHopId: string, hopCount: number): MeshRoute {
    const existing = this.routes.get(destinationId);
    const now = Date.now();
    const expiresAt = now + ROUTE_EXPIRATION_MS;

    // Prefer shorter hop count or fresher discovery
    if (!existing || hopCount < existing.hopCount || now > existing.expiresAt) {
      const newRoute: MeshRoute = {
        destinationDeviceId: destinationId,
        nextHopDeviceId: nextHopId,
        hopCount,
        discoveredAt: now,
        expiresAt,
      };
      this.routes.set(destinationId, newRoute);
      logger.info('RoutingTable', `Updated route to ${destinationId} via ${nextHopId} (${hopCount} hops)`);
      return newRoute;
    }

    return existing;
  }

  getRoute(destinationId: string): MeshRoute | null {
    const route = this.routes.get(destinationId);
    if (!route) return null;

    if (Date.now() > route.expiresAt) {
      this.routes.delete(destinationId);
      logger.info('RoutingTable', `Expired stale route to ${destinationId}`);
      return null;
    }

    return route;
  }

  removeRoute(destinationId: string): void {
    this.routes.delete(destinationId);
    logger.info('RoutingTable', `Removed route to ${destinationId}`);
  }

  getAllRoutes(): MeshRoute[] {
    const now = Date.now();
    const validRoutes: MeshRoute[] = [];
    this.routes.forEach((route, dest) => {
      if (now <= route.expiresAt) {
        validRoutes.push(route);
      } else {
        this.routes.delete(dest);
      }
    });
    return validRoutes;
  }

  clear(): void {
    this.routes.clear();
  }
}

export const routingTable = new RoutingTable();
export default routingTable;
