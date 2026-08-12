import { create } from 'zustand';
import { Message, DeliveryStatus } from '../models/types';
import storageService from '../services/StorageService';
import messagingService from '../services/MessagingService';
import { useConversationStore } from './conversationStore';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

interface MessageState {
  messagesByConversation: Record<string, Message[]>;
  messagesMap: Record<string, Message[]>;
  sendingMessages: Message[];
  loading: boolean;
  isLoading: boolean;

  initialize: () => Promise<void>;
  loadMessages: () => Promise<void>;
  addMessage: (message: Message) => Promise<void>;
  updateMessage: (messageId: string, updates: Partial<Message>) => Promise<void>;
  deleteMessage: (messageId: string, conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, peerId: string, text: string, senderId: string) => Promise<void>;
  sendAttachment: (
    conversationId: string,
    peerId: string,
    attachment: {
      type: 'image' | 'file' | 'audio';
      filePath: string;
      fileName: string;
      fileSize: number;
      mimeType: string;
      duration?: number;
    },
    senderId: string
  ) => Promise<void>;
  receiveMessage: (message: Message) => void;
  updateDeliveryStatus: (messageId: string, status: DeliveryStatus, extraData?: Partial<Message>) => void;
  updatePayloadProgress: (messageId: string, bytesTransferred: number, totalBytes: number) => void;
  retryMessage: (message: Message) => Promise<void>;
  retrySendMessage: (message: Message) => Promise<void>;
  clearMessages: (conversationId?: string) => Promise<void>;
}

export const useMessageStore = create<MessageState>((set, get) => ({
  messagesByConversation: {},
  messagesMap: {},
  sendingMessages: [],
  loading: true,
  isLoading: true,

  initialize: async () => {
    set({ loading: true, isLoading: true });
    try {
      const map = (await storageService.getMessages()) || {};
      set({
        messagesByConversation: map,
        messagesMap: map,
        loading: false,
        isLoading: false,
      });

      messagingService.initialize(
        (msg) => get().receiveMessage(msg),
        (msgId, status) => get().updateDeliveryStatus(msgId, status),
        (msgId, bytesTransferred, totalBytes) => get().updatePayloadProgress(msgId, bytesTransferred, totalBytes)
      );
      logger.info('Messages', 'Initialized message store from local storage');
    } catch (error) {
      logger.error('Messages', 'Failed to initialize message store:', error);
      set({
        messagesByConversation: {},
        messagesMap: {},
        loading: false,
        isLoading: false,
      });
    }
  },

  loadMessages: async () => {
    await get().initialize();
  },

  addMessage: async (message: Message) => {
    set((state) => {
      const convId = message.conversationId;
      const currentList = state.messagesByConversation[convId] || [];
      const updatedList = [...currentList.filter((m) => m.id !== message.id), message];
      const updatedMap = { ...state.messagesByConversation, [convId]: updatedList };

      storageService.saveMessagesMap(updatedMap);
      return {
        messagesByConversation: updatedMap,
        messagesMap: updatedMap,
      };
    });
  },

  updateMessage: async (messageId: string, updates: Partial<Message>) => {
    set((state) => {
      const updatedMap: Record<string, Message[]> = {};
      Object.keys(state.messagesByConversation).forEach((convId) => {
        const list = state.messagesByConversation[convId];
        updatedMap[convId] = list.map((m) => {
          if (m.id === messageId) {
            return { ...m, ...updates };
          }
          return m;
        });
      });

      storageService.saveMessagesMap(updatedMap);
      return {
        messagesByConversation: updatedMap,
        messagesMap: updatedMap,
      };
    });
  },

  deleteMessage: async (messageId: string, conversationId: string) => {
    await storageService.deleteMessage(messageId, conversationId);
    set((state) => {
      const currentList = state.messagesByConversation[conversationId] || [];
      const updatedList = currentList.filter((m) => m.id !== messageId);
      const updatedMap = { ...state.messagesByConversation, [conversationId]: updatedList };
      return {
        messagesByConversation: updatedMap,
        messagesMap: updatedMap,
      };
    });
  },

  sendMessage: async (conversationId: string, peerId: string, text: string, senderId: string) => {
    const newMessage: Message = {
      id: generateId('msg'),
      conversationId,
      senderId,
      receiverId: peerId,
      recipientId: peerId,
      text,
      content: text,
      timestamp: Date.now(),
      type: 'text',
      status: 'sending',
      isOutgoing: true,
    };

    set((state) => ({
      sendingMessages: [...state.sendingMessages, newMessage],
    }));

    await get().addMessage(newMessage);

    useConversationStore.getState().updateConversationLastMessage(
      conversationId,
      text,
      newMessage.timestamp
    );

    try {
      await messagingService.sendMessage(peerId, newMessage);
      set((state) => ({
        sendingMessages: state.sendingMessages.filter((m) => m.id !== newMessage.id),
      }));
    } catch (error) {
      logger.error('Messages', `Failed to send message ${newMessage.id}:`, error);
      get().updateDeliveryStatus(newMessage.id, 'failed');
    }
  },

  sendAttachment: async (conversationId, peerId, attachment, senderId) => {
    const newMessage: Message = {
      id: generateId('msg'),
      conversationId,
      senderId,
      receiverId: peerId,
      recipientId: peerId,
      text: `Sent attachment: ${attachment.fileName}`,
      content: `Sent attachment: ${attachment.fileName}`,
      mediaUrl: `file://${attachment.filePath}`,
      filePath: attachment.filePath,
      fileName: attachment.fileName,
      fileSize: attachment.fileSize,
      mimeType: attachment.mimeType,
      duration: attachment.duration,
      transferProgress: 0,
      timestamp: Date.now(),
      type: attachment.type,
      status: 'sending',
      isOutgoing: true,
    };

    set((state) => ({
      sendingMessages: [...state.sendingMessages, newMessage],
    }));

    await get().addMessage(newMessage);

    useConversationStore.getState().updateConversationLastMessage(
      conversationId,
      `📎 ${attachment.fileName}`,
      newMessage.timestamp
    );

    try {
      await messagingService.sendMessage(peerId, newMessage, attachment.filePath);
      set((state) => ({
        sendingMessages: state.sendingMessages.filter((m) => m.id !== newMessage.id),
      }));
    } catch (error) {
      logger.error('Messages', `Failed to send attachment ${newMessage.id}:`, error);
      get().updateDeliveryStatus(newMessage.id, 'failed');
    }
  },

  receiveMessage: (message: Message) => {
    const msg: Message = {
      ...message,
      receiverId: message.receiverId || message.recipientId || '',
      recipientId: message.recipientId || message.receiverId || '',
      text: message.text || message.content || '',
      content: message.content || message.text || '',
    };

    get().addMessage(msg);

    useConversationStore.getState().updateConversationLastMessage(
      msg.conversationId,
      msg.text || msg.content || '',
      msg.timestamp,
      true
    );
  },

  updateDeliveryStatus: (messageId: string, status: DeliveryStatus, extraData?: Partial<Message>) => {
    const now = Date.now();
    const statusUpdates: Partial<Message> = { status, ...extraData };
    if (status === 'sent') statusUpdates.sentAt = extraData?.sentAt || now;
    if (status === 'received' || status === 'delivered') {
      statusUpdates.status = 'received';
      statusUpdates.receivedAt = extraData?.receivedAt || extraData?.deliveredAt || now;
      statusUpdates.deliveredAt = statusUpdates.receivedAt;
    }
    if (status === 'opened' || status === 'read') {
      statusUpdates.status = 'opened';
      statusUpdates.openedAt = extraData?.openedAt || extraData?.readAt || now;
      statusUpdates.readAt = statusUpdates.openedAt;
    }
    if (status === 'failed') {
      statusUpdates.failedAt = extraData?.failedAt || now;
    }
    get().updateMessage(messageId, statusUpdates);
  },

  updatePayloadProgress: (messageId: string, bytesTransferred: number, totalBytes: number) => {
    const progress = totalBytes > 0 ? Math.round((bytesTransferred / totalBytes) * 100) : 0;
    const isDone = progress >= 100;
    get().updateDeliveryStatus(messageId, isDone ? 'sent' : 'sending', { transferProgress: progress });
  },

  retryMessage: async (message: Message) => {
    // Preserve exact message ID: failed -> queued -> sending
    get().updateDeliveryStatus(message.id, 'queued', { failedAt: undefined, deliveryError: undefined });
    get().updateDeliveryStatus(message.id, 'sending');
    try {
      await messagingService.sendMessage(message.receiverId || message.recipientId || '', message, message.filePath);
    } catch (error: any) {
      logger.error('Messages', 'Retry failed:', error);
      get().updateDeliveryStatus(message.id, 'failed', { deliveryError: error?.message || 'Retry transmission failed' });
    }
  },

  retrySendMessage: async (message: Message) => {
    await get().retryMessage(message);
  },

  clearMessages: async (conversationId?: string) => {
    if (conversationId) {
      await storageService.deleteConversationMessages(conversationId);
      set((state) => {
        const newByConv = { ...state.messagesByConversation };
        const newMap = { ...state.messagesMap };
        delete newByConv[conversationId];
        delete newMap[conversationId];
        return { messagesByConversation: newByConv, messagesMap: newMap };
      });
      logger.info('Messages', `Cleared messages in SQLite for conversation: ${conversationId}`);
    } else {
      set({ messagesByConversation: {}, messagesMap: {}, sendingMessages: [] });
      await storageService.clearMessages();
      logger.info('Messages', 'Cleared all messages across all conversations in SQLite');
    }
  },
}));
