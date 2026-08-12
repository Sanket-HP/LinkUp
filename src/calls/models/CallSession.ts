export type CallType = 'audio' | 'video';

export type CallState =
  | 'idle'
  | 'calling'
  | 'ringing'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'ended'
  | 'failed'
  | 'declined'
  | 'busy'
  | 'timeout';

export interface CallSession {
  callId: string;
  callerId: string;
  receiverId: string;
  type: CallType;
  state: CallState;
  startedAt?: number;
  connectedAt?: number;
  endedAt?: number;
  durationSeconds: number;
  muted: boolean;
  cameraEnabled: boolean;
  speakerEnabled: boolean;
  isRecording?: boolean;
  recordingStartedAt?: number;
  recordingFilePath?: string;
}

export type CallResult =
  | 'completed'
  | 'missed'
  | 'declined'
  | 'cancelled'
  | 'failed'
  | 'busy'
  | 'timeout';

export interface CallHistoryItem {
  id: string;
  peerId: string;
  peerName?: string;
  callType: CallType;
  type: 'outgoing' | 'incoming';
  result: CallResult;
  startedAt: number;
  durationSeconds: number;
  isRecorded?: boolean;
  recordingFilePath?: string;
  recordingSizeBytes?: number;
}
