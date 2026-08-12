export type PacketType =
  | 'HELLO'
  | 'HELLO_ACK'
  | 'AUTH_CHALLENGE'
  | 'AUTH_RESPONSE'
  | 'ENCRYPTED_MESSAGE'
  | 'MESSAGE'
  | 'MESSAGE_ACK'
  | 'MESSAGE_OPENED'
  | 'MESSAGE_OPENED_ACK'
  | 'GROUP_MESSAGE'
  | 'GROUP_MESSAGE_ACK'
  | 'ATTACHMENT_HEADER'
  | 'ATTACHMENT_ACK'
  | 'DELIVERY_RECEIPT'
  | 'READ_RECEIPT'
  | 'SYNC_REQUEST'
  | 'SYNC_RESPONSE'
  | 'MESSAGE_REQUEST'
  | 'MESSAGE_BATCH'
  | 'ROUTE_REQUEST'
  | 'ROUTE_RESPONSE'
  | 'ROUTE_ERROR'
  | 'MESH_ENVELOPE'
  | 'WEBRTC_OFFER'
  | 'WEBRTC_ANSWER'
  | 'ICE_CANDIDATE'
  | 'WEBRTC_CALL_START'
  | 'WEBRTC_CALL_ACCEPT'
  | 'WEBRTC_CALL_REJECT'
  | 'WEBRTC_CALL_END'
  | 'FILE_START'
  | 'FILE_CHUNK'
  | 'FILE_END'
  | 'FRIEND_REQUEST'
  | 'FRIEND_RESPONSE'
  | 'PING'
  | 'PONG'
  | 'DISCONNECT'
  | 'ERROR';

export interface LinkUpPacket {
  version: number;
  type: PacketType;
  id: string;
  senderId: string;
  receiverId: string;
  timestamp: number;
  payload: string;
}

export interface HelloPayload {
  userId: string;
  displayName: string;
  username: string;
  deviceId: string;
  publicKey: string;
  avatar?: string;
  bio?: string;
}

export interface AuthChallengePayload {
  challenge: string;
  senderPublicKey: string;
}

export interface AuthResponsePayload {
  challenge: string;
  signature: string;
  responderPublicKey: string;
}

export interface EncryptedMessagePayload {
  messageId: string;
  conversationId: string;
  sessionId: string;
  ciphertext: string;
  nonce: string;
  tag: string;
  sequenceNumber: number;
  timestamp: number;
}

export interface MessagePayload {
  messageId: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: number;
  type?: string;
}

export interface GroupMessagePayload {
  groupId: string;
  messageId: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'audio' | 'system';
  attachment?: {
    filePath?: string;
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
    duration?: number;
  };
  timestamp: number;
}

export interface AttachmentHeaderPayload {
  messageId: string;
  conversationId: string;
  payloadId?: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  attachmentType: 'image' | 'file' | 'audio';
  duration?: number;
  timestamp: number;
}

export interface MessageAckPayload {
  messageId: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  status: 'received' | 'opened' | 'delivered' | 'read';
  timestamp: number;
  sequenceNumber?: number;
}

export interface MessageOpenedPayload {
  messageId: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  timestamp: number;
}

export interface MessageOpenedAckPayload {
  messageId: string;
  conversationId: string;
  timestamp: number;
}

export interface ReadReceiptPayload {
  conversationId: string;
  readUpToTimestamp: number;
}

export interface SyncRequestPayload {
  conversationId: string;
  lastKnownSequenceNumber: number;
  lastKnownTimestamp: number;
}

export interface SyncResponsePayload {
  conversationId: string;
  highestSequenceNumber: number;
  missingMessageIds: string[];
}

export interface MessageBatchPayload {
  conversationId: string;
  messages: MessagePayload[];
}

export const LINKUP_SERVICE_ID = 'com.linkup.app.p2p.v1';
const CURRENT_PROTOCOL_VERSION = 1;
const MAX_PACKET_SIZE_BYTES = 500 * 1024; // 500 KB ceiling

export const createPacket = (
  type: PacketType,
  id: string,
  senderId: string,
  receiverId: string,
  payloadObject: any
): LinkUpPacket => {
  return {
    version: CURRENT_PROTOCOL_VERSION,
    type,
    id,
    senderId,
    receiverId,
    timestamp: Date.now(),
    payload: JSON.stringify(payloadObject),
  };
};

export const parseAndValidatePacket = (rawString: string): LinkUpPacket | null => {
  if (!rawString || rawString.length > MAX_PACKET_SIZE_BYTES) {
    console.warn('[LinkUp][Protocol] Rejected packet: invalid size or empty payload');
    return null;
  }

  try {
    const packet: LinkUpPacket = JSON.parse(rawString);

    if (typeof packet.version !== 'number' || packet.version !== CURRENT_PROTOCOL_VERSION) {
      console.warn('[LinkUp][Protocol] Rejected packet: unsupported version', packet.version);
      return null;
    }

    if (!packet.type || !packet.id || !packet.senderId) {
      console.warn('[LinkUp][Protocol] Rejected packet: missing required envelope header fields');
      return null;
    }

    return packet;
  } catch (error) {
    console.warn('[LinkUp][Protocol] Rejected packet: malformed JSON parsing error', error);
    return null;
  }
};
