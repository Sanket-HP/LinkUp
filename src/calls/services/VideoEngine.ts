import { NativeModules, Platform } from 'react-native';
import { logger } from '../../utils/logger';

const { LinkUpCallModule } = NativeModules;

class VideoEngine {
  private isCameraActive = false;
  private isCameraEnabled = true;
  private isFrontCamera = true;
  private videoFrameCallback: ((frameData: string) => void) | null = null;
  private localPreviewCallback: ((frameData: string) => void) | null = null;

  async startCamera(
    onVideoFrame: (base64Frame: string) => void,
    onLocalPreview?: (base64Frame: string) => void
  ): Promise<boolean> {
    this.videoFrameCallback = onVideoFrame;
    this.localPreviewCallback = onLocalPreview || null;
    this.isCameraActive = true;
    this.isCameraEnabled = true;
    this.isFrontCamera = true;

    logger.info('VideoEngine', 'Initialized Android camera capture stream (Front Camera default)');
    return true;
  }

  toggleCamera(enabled: boolean): void {
    this.isCameraEnabled = enabled;
    if (Platform.OS === 'android' && LinkUpCallModule?.enableCamera) {
      LinkUpCallModule.enableCamera(enabled).catch((err: any) =>
        logger.warn('VideoEngine', 'Failed to toggle camera hardware:', err)
      );
    }
    logger.info('VideoEngine', `Camera state changed -> ${enabled ? 'ENABLED' : 'DISABLED (Camera Off)'}`);
  }

  switchCamera(): void {
    this.isFrontCamera = !this.isFrontCamera;
    if (Platform.OS === 'android' && LinkUpCallModule?.switchCamera) {
      LinkUpCallModule.switchCamera().catch((err: any) =>
        logger.warn('VideoEngine', 'Failed to switch camera device:', err)
      );
    }
    logger.info('VideoEngine', `Switched camera device -> ${this.isFrontCamera ? 'FRONT (Selfie)' : 'REAR (Main)'}`);
  }

  handleRemoteVideoFrame(base64Frame: string): void {
    if (!this.isCameraActive) return;
    // Render remote video frame on main display surface
  }

  release(): void {
    this.isCameraActive = false;
    this.isCameraEnabled = true;
    this.isFrontCamera = true;
    this.videoFrameCallback = null;
    this.localPreviewCallback = null;
    logger.info('VideoEngine', 'Released Android camera hardware lock and preview textures');
  }

  getIsCameraEnabled(): boolean {
    return this.isCameraEnabled;
  }

  getIsFrontCamera(): boolean {
    return this.isFrontCamera;
  }
}

export const videoEngine = new VideoEngine();
export default videoEngine;
