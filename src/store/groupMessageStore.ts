import { create } from 'zustand';
import { GroupMessage } from '../models/groupTypes';
import groupMessageRepository from '../repositories/GroupMessageRepository';
import groupService from '../services/GroupService';
import identityService from '../services/IdentityService';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

interface GroupMessageState {
  messagesByGroup: Record<string, GroupMessage[]>;
  loading: boolean;
  isLoading: boolean;

  initialize: () => Promise<void>;
  loadMessages: (groupId: string) => Promise<GroupMessage[]>;
  getMessages: (groupId: string) => GroupMessage[];
  addMessage: (message: GroupMessage) => Promise<void>;
  sendGroupMessage: (groupId: string, text: string, replyToMessageId?: string) => Promise<void>;
  receiveGroupMessage: (message: GroupMessage) => Promise<void>;
  updateDeliveryStatus: (messageId: string, status: GroupMessage['status']) => void;
  deleteMessage: (messageId: string, groupId: string) => Promise<void>;
  clearGroupMessages: (groupId: string) => Promise<void>;
}

export const useGroupMessageStore = create<GroupMessageState>((set, get) => ({
  messagesByGroup: {},
  loading: false,
  isLoading: false,

  initialize: async () => {
    logger.info('GroupMessageStore', 'Initialized group message store');
  },

  loadMessages: async (groupId: string) => {
    set({ loading: true, isLoading: true });
    try {
      const messages = await groupMessageRepository.getGroupMessages(groupId);
      set((state) => ({
        messagesByGroup: {
          ...state.messagesByGroup,
          [groupId]: messages,
        },
        loading: false,
        isLoading: false,
      }));
      return messages;
    } catch (err) {
      logger.error('GroupMessageStore', `Failed to load messages for group ${groupId}:`, err);
      set({ loading: false, isLoading: false });
      return [];
    }
  },

  getMessages: (groupId: string) => {
    return get().messagesByGroup[groupId] || [];
  },

  addMessage: async (message: GroupMessage) => {
    await groupMessageRepository.saveGroupMessage(message);
    set((state) => {
      const groupId = message.groupId;
      const currentList = state.messagesByGroup[groupId] || [];
      const updatedList = [...currentList.filter((m) => m.id !== message.id), message];
      return {
        messagesByGroup: {
          ...state.messagesByGroup,
          [groupId]: updatedList,
        },
      };
    });
  },

  sendGroupMessage: async (groupId: string, text: string, replyToMessageId?: string) => {
    const { user } = await identityService.getOrInitializeIdentity();
    const messageId = 'gmsg_' + generateId('m');

    const message: GroupMessage = {
      id: messageId,
      groupId,
      senderId: user.id,
      senderName: user.displayName || user.name || 'Me',
      senderAvatar: user.avatar,
      text,
      content: text,
      type: 'text',
      timestamp: Date.now(),
      status: 'sending',
      isOutgoing: true,
      replyToMessageId,
    };

    await get().addMessage(message);

    try {
      await groupService.sendGroupMessage(groupId, text);
      get().updateDeliveryStatus(messageId, 'sent');
    } catch (err) {
      logger.error('GroupMessageStore', `Failed to deliver group message ${messageId}:`, err);
      get().updateDeliveryStatus(messageId, 'failed');
    }
  },

  receiveGroupMessage: async (message: GroupMessage) => {
    const { user } = await identityService.getOrInitializeIdentity();
    const isOutgoing = message.senderId === user.id;

    const formatted: GroupMessage = {
      ...message,
      isOutgoing,
      status: 'delivered',
    };

    await get().addMessage(formatted);
    logger.info('GroupMessageStore', `Received and stored group message ${message.id} for group ${message.groupId}`);
  },

  updateDeliveryStatus: (messageId: string, status: GroupMessage['status']) => {
    groupMessageRepository.updateDeliveryStatus(messageId, status);
    set((state) => {
      const updatedMap: Record<string, GroupMessage[]> = {};
      Object.keys(state.messagesByGroup).forEach((groupId) => {
        const list = state.messagesByGroup[groupId];
        updatedMap[groupId] = list.map((m) => {
          if (m.id === messageId) {
            return { ...m, status };
          }
          return m;
        });
      });
      return { messagesByGroup: updatedMap };
    });
  },

  deleteMessage: async (messageId: string, groupId: string) => {
    await groupMessageRepository.deleteGroupMessage(messageId);
    set((state) => {
      const currentList = state.messagesByGroup[groupId] || [];
      const updatedList = currentList.filter((m) => m.id !== messageId);
      return {
        messagesByGroup: {
          ...state.messagesByGroup,
          [groupId]: updatedList,
        },
      };
    });
  },

  clearGroupMessages: async (groupId: string) => {
    await groupMessageRepository.clearGroupMessages(groupId);
    set((state) => {
      const updated = { ...state.messagesByGroup };
      delete updated[groupId];
      return { messagesByGroup: updated };
    });
  },
}));
