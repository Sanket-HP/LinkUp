export interface CallRequestPayload {
  callId: string;
  callerId: string;
  callerName: string;
  callerAvatar?: string;
  callType: 'audio' | 'video';
  timestamp: number;
}

export interface CallAcceptPayload {
  callId: string;
  responderId: string;
  timestamp: number;
}

export interface CallDeclinePayload {
  callId: string;
  reason?: 'declined' | 'busy';
  timestamp: number;
}

export interface CallCancelPayload {
  callId: string;
  timestamp: number;
}

export interface CallEndPayload {
  callId: string;
  durationSeconds: number;
  timestamp: number;
}

export interface CallAudioFramePayload {
  callId: string;
  frameIndex: number;
  audioData: string; // Base64 PCM audio stream
  timestamp: number;
}

export interface CallVideoFramePayload {
  callId: string;
  frameIndex: number;
  videoData: string; // Base64 JPEG/H264 video frame stream
  width: number;
  height: number;
  isFrontCamera: boolean;
  timestamp: number;
}
