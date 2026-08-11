import { NearbyPeer, Message, DeliveryStatus } from '../models/types';

export interface MessagingTransport {
  initialize(): Promise<void>;
  startDiscovery(): Promise<void>;
  stopDiscovery(): Promise<void>;
  connect(peerId: string): Promise<void>;
  disconnect(peerId: string): Promise<void>;
  sendMessage(peerId: string, message: Message): Promise<void>;
  sendAttachment?(peerId: string, message: Message, filePath: string): Promise<void>;
  onPeerDiscovered(callback: (peer: NearbyPeer) => void): void;
  onPeerLost?(callback: (peerId: string) => void): void;
  onMessageReceived(callback: (message: Message) => void): void;
  onDeliveryStatusUpdate?(callback: (messageId: string, status: DeliveryStatus) => void): void;
  onPayloadProgress?(callback: (messageId: string, bytesTransferred: number, totalBytes: number) => void): void;
  destroy(): Promise<void>;
}

