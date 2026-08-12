import { create } from 'zustand';
import { Conversation, NearbyPeer } from '../models/types';
import storageService from '../services/StorageService';
import identityService from '../services/IdentityService';
import { logger } from '../utils/logger';

interface ConversationState {
  conversations: Conversation[];
  loading: boolean;
  isLoading: boolean;
  searchQuery: string;
  activeConversationId: string | null;

  initialize: () => Promise<void>;
  loadConversations: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchConversations: (query: string) => void;
  setActiveConversationId: (id: string | null) => void;
  addConversation: (conversation: Conversation) => Promise<void>;
  updateConversation: (id: string, updates: Partial<Conversation>) => Promise<void>;
  getOrCreateConversation: (peer: NearbyPeer) => Conversation;
  getConversationByPeerId: (peerId: string) => Conversation | undefined;
  updateConversationLastMessage: (
    conversationId: string,
    lastMessageText: string,
    timestamp: number,
    incrementUnread?: boolean
  ) => void;
  markAsRead: (conversationId: string) => void;
  togglePinned: (conversationId: string) => void;
  togglePin: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  clearAllConversations: () => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  conversations: [],
  loading: true,
  isLoading: true,
  searchQuery: '',
  activeConversationId: null,

  initialize: async () => {
    set({ loading: true, isLoading: true });
    try {
      let loaded = (await storageService.getConversations()) || [];

      // Ensure EXACTLY ONE dedicated "Message Yourself" conversation (canonical ID: conv_self)
      try {
        const { user } = await identityService.getOrInitializeIdentity();
        const CANONICAL_SELF_ID = 'conv_self';

        const isSelfMatch = (c: Conversation) =>
          c.id === CANONICAL_SELF_ID ||
          c.id === `conv_${user.id}` ||
          c.peerId === user.id ||
          c.peerId === 'usr_self' ||
          (c.peerName && c.peerName.toLowerCase().includes('message yourself'));

        const selfMatches = loaded.filter(isSelfMatch);
        const nonSelfConvs = loaded.filter((c) => !isSelfMatch(c));

        let selfConv: Conversation;
        if (selfMatches.length > 0) {
          // Preserve the most recently updated self-conversation content
          const primary = selfMatches[0];
          selfConv = {
            ...primary,
            id: CANONICAL_SELF_ID,
            peerId: 'usr_self',
            peerName: 'Message Yourself 📝',
            peerUsername: user.username || 'me',
            peerAvatar: user.avatar || '',
            peerStatus: 'connected',
            isPinned: true,
            pinned: true,
          };
        } else {
          selfConv = {
            id: CANONICAL_SELF_ID,
            peerId: 'usr_self',
            peerName: 'Message Yourself 📝',
            peerUsername: user.username || 'me',
            peerAvatar: user.avatar || '',
            peerStatus: 'connected',
            distanceMeters: 0,
            lastMessage: 'Message yourself for notes, drafts & local media storage.',
            lastMessageAt: Date.now(),
            lastMessageTime: Date.now(),
            unreadCount: 0,
            pinned: true,
            isPinned: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
        }

        loaded = [selfConv, ...nonSelfConvs];
        await storageService.saveConversations(loaded);
      } catch (selfErr) {
        logger.warn('Conversations', 'Self conversation deduplication warning:', selfErr);
      }

      // Sort pinned first then timestamp
      loaded.sort((a, b) => {
        const aPinned = a.isPinned || a.pinned;
        const bPinned = b.isPinned || b.pinned;
        if (aPinned !== bPinned) return aPinned ? -1 : 1;
        return (b.lastMessageTime || b.lastMessageAt || 0) - (a.lastMessageTime || a.lastMessageAt || 0);
      });

      set({ conversations: loaded, loading: false, isLoading: false });
      logger.info('Conversations', `Loaded ${loaded.length} conversations from storage`);
    } catch (error) {
      logger.error('Conversations', 'Failed to initialize conversation store:', error);
      set({ conversations: [], loading: false, isLoading: false });
    }
  },

  loadConversations: async () => {
    await get().initialize();
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchConversations: (query: string) => {
    set({ searchQuery: query });
  },

  setActiveConversationId: (id: string | null) => {
    set({ activeConversationId: id });
    if (id) {
      get().markAsRead(id);
    }
  },

  addConversation: async (conv: Conversation) => {
    set((state) => {
      const filtered = state.conversations.filter((c) => c.id !== conv.id);
      const updated = [conv, ...filtered];
      storageService.saveConversations(updated);
      return { conversations: updated };
    });
    logger.info('Conversations', `Added conversation: ${conv.id}`);
  },

  updateConversation: async (id: string, updates: Partial<Conversation>) => {
    set((state) => {
      const updated = state.conversations.map((c) => {
        if (c.id === id) {
          const isPinnedVal = updates.isPinned ?? updates.pinned ?? c.isPinned;
          return {
            ...c,
            ...updates,
            isPinned: isPinnedVal,
            pinned: isPinnedVal,
            updatedAt: Date.now(),
          };
        }
        return c;
      });
      storageService.saveConversations(updated);
      return { conversations: updated };
    });
  },

  getOrCreateConversation: (peer: NearbyPeer) => {
    const state = get();
    const existing = state.conversations.find((c) => c.peerId === peer.id);
    if (existing) {
      return existing;
    }

    const now = Date.now();
    const newConv: Conversation = {
      id: `conv_${peer.id}`,
      peerId: peer.id,
      peerName: peer.name || peer.displayName || 'Peer',
      peerUsername: peer.username,
      peerAvatar: peer.avatar,
      peerStatus: peer.status,
      distanceMeters: peer.distanceMeters,
      lastMessage: 'Tap to send a message nearby.',
      lastMessageAt: now,
      lastMessageTime: now,
      unreadCount: 0,
      pinned: false,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newConv, ...state.conversations];
    set({ conversations: updated });
    storageService.saveConversations(updated);
    logger.info('Conversations', `Created new conversation with ${peer.name}`);
    return newConv;
  },

  getConversationByPeerId: (peerId: string) => {
    return get().conversations.find((c) => c.peerId === peerId);
  },

  updateConversationLastMessage: (conversationId, lastMessageText, timestamp, incrementUnread = false) => {
    set((state) => {
      const updated = state.conversations.map((c) => {
        if (c.id === conversationId) {
          const isCurrentlyActive = state.activeConversationId === conversationId;
          const newUnread = incrementUnread && !isCurrentlyActive ? c.unreadCount + 1 : c.unreadCount;
          return {
            ...c,
            lastMessage: lastMessageText,
            lastMessageAt: timestamp,
            lastMessageTime: timestamp,
            unreadCount: newUnread,
            updatedAt: timestamp,
          };
        }
        return c;
      });

      updated.sort((a, b) => {
        const aPinned = a.isPinned || a.pinned;
        const bPinned = b.isPinned || b.pinned;
        if (aPinned !== bPinned) return aPinned ? -1 : 1;
        return (b.lastMessageTime || b.lastMessageAt || 0) - (a.lastMessageTime || a.lastMessageAt || 0);
      });

      storageService.saveConversations(updated);
      return { conversations: updated };
    });
  },

  markAsRead: (conversationId: string) => {
    set((state) => {
      const updated = state.conversations.map((c) => {
        if (c.id === conversationId) {
          return { ...c, unreadCount: 0 };
        }
        return c;
      });
      storageService.saveConversations(updated);
      return { conversations: updated };
    });
  },

  togglePinned: (conversationId: string) => {
    set((state) => {
      const updated = state.conversations.map((c) => {
        if (c.id === conversationId) {
          const newPinned = !(c.isPinned || c.pinned);
          return { ...c, pinned: newPinned, isPinned: newPinned };
        }
        return c;
      });
      updated.sort((a, b) => {
        const aPinned = a.isPinned || a.pinned;
        const bPinned = b.isPinned || b.pinned;
        if (aPinned !== bPinned) return aPinned ? -1 : 1;
        return (b.lastMessageTime || b.lastMessageAt || 0) - (a.lastMessageTime || a.lastMessageAt || 0);
      });
      storageService.saveConversations(updated);
      return { conversations: updated };
    });
  },

  togglePin: (conversationId: string) => {
    get().togglePinned(conversationId);
  },

  deleteConversation: (conversationId: string) => {
    set((state) => {
      const updated = state.conversations.filter((c) => c.id !== conversationId);
      storageService.saveConversations(updated);
      return { conversations: updated };
    });
    logger.info('Conversations', `Deleted conversation ${conversationId}`);
  },

  clearAllConversations: () => {
    set({ conversations: [] });
    storageService.saveConversations([]);
  },
}));
