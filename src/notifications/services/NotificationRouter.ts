import { NotificationPayload } from '../types/NotificationTypes';
import { logger } from '../../utils/logger';

export interface RouteTarget {
  screen: 'Chat' | 'Contacts' | 'Call' | 'Home';
  params?: Record<string, any>;
}

class NotificationRouter {
  resolveRoute(payload: NotificationPayload): RouteTarget {
    logger.info('NotificationRouter', `Resolving route for notification channel ${payload.channelId}`);

    if (payload.conversationId && payload.peerId) {
      return {
        screen: 'Chat',
        params: { conversationId: payload.conversationId, peerId: payload.peerId },
      };
    }

    if (payload.requestId) {
      return {
        screen: 'Contacts',
        params: { tab: 'requests', requestId: payload.requestId },
      };
    }

    if (payload.callId) {
      return {
        screen: 'Call',
        params: { callId: payload.callId },
      };
    }

    return { screen: 'Home' };
  }
}

export const notificationRouter = new NotificationRouter();
export default notificationRouter;
