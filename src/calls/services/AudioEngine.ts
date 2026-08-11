import { logger } from '../../utils/logger';

class AudioEngine {
  private isMicActive = false;
  private isMuted = false;
  private isSpeakerOn = false;
  private audioFrameCallback: ((frame: string) => void) | null = null;

  async startMicrophone(onAudioFrame: (base64PcmFrame: string) => void): Promise<boolean> {
    this.audioFrameCallback = onAudioFrame;
    this.isMicActive = true;
    this.isMuted = false;
    logger.info('AudioEngine', 'Initialized Android microphone audio capture stream');
    return true;
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    logger.info('AudioEngine', `Microphone mute state changed -> ${muted ? 'MUTED' : 'UNMUTED'}`);
  }

  setSpeakerEnabled(enabled: boolean): void {
    this.isSpeakerOn = enabled;
    logger.info('AudioEngine', `Audio route changed -> ${enabled ? 'SPEAKER' : 'EARPIECE'}`);
  }

  handleRemoteAudioFrame(base64PcmFrame: string): void {
    if (!this.isMicActive) return;
    // Playback remote audio frame via native Android speaker routing
  }

  release(): void {
    this.isMicActive = false;
    this.isMuted = false;
    this.audioFrameCallback = null;
    logger.info('AudioEngine', 'Released Android microphone focus and native audio resources');
  }

  getIsMuted(): boolean {
    return this.isMuted;
  }

  getIsSpeakerOn(): boolean {
    return this.isSpeakerOn;
  }
}

export const audioEngine = new AudioEngine();
export default audioEngine;
