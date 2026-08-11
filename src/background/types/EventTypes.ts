export type LinkUpEventType =
  | 'MESSAGE_RECEIVED'
  | 'MESSAGE_DELIVERED'
  | 'CONTACT_REQUEST'
  | 'CONTACT_ACCEPTED'
  | 'MEDIA_TRANSFER_REQUEST'
  | 'MEDIA_TRANSFER_PROGRESS'
  | 'MEDIA_TRANSFER_COMPLETE'
  | 'VOICE_CALL'
  | 'VIDEO_CALL'
  | 'MISSED_CALL'
  | 'PEER_CONNECTED'
  | 'PEER_DISCONNECTED'
  | 'SYSTEM_WARNING';

export interface LinkUpEvent {
  eventId: string;
  type: LinkUpEventType;
  sourceDeviceId: string;
  senderName: string;
  timestamp: number;
  payload: Record<string, any>;
  processed?: boolean;
}
