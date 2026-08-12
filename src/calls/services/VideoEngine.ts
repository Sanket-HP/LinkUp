import { NativeModules, Platform } from 'react-native';
import { logger } from '../../utils/logger';

const { LinkUpCallModule } = NativeModules;

export type CameraState =
  | 'CAMERA_INITIALIZING'
  | 'CAMERA_ACTIVE'
  | 'CAMERA_DISABLED'
  | 'CAMERA_ERROR'
  | 'CAMERA_RELEASED';

type StateListener = (state: CameraState) => void;

class VideoEngine {
  private cameraState: CameraState = 'CAMERA_RELEASED';
  private isCameraEnabled = true;
  private isFrontCamera = true;
  private listeners: Set<StateListener> = new Set();
  private videoFrameCallback: ((frameData: string) => void) | null = null;
  private localPreviewCallback: ((frameData: string) => void) | null = null;

  subscribeState(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.cameraState);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setCameraState(newState: CameraState) {
    this.cameraState = newState;
    this.listeners.forEach((l) => l(newState));
  }

  async startCamera(
    onVideoFrame?: (base64Frame: string) => void,
    onLocalPreview?: (base64Frame: string) => void
  ): Promise<boolean> {
    this.videoFrameCallback = onVideoFrame || null;
    this.localPreviewCallback = onLocalPreview || null;
    this.isCameraEnabled = true;
    this.isFrontCamera = true;
    this.setCameraState('CAMERA_INITIALIZING');

    try {
      if (Platform.OS === 'android' && LinkUpCallModule?.enableCamera) {
        await LinkUpCallModule.enableCamera(true);
      }
      this.setCameraState('CAMERA_ACTIVE');
      logger.info('VideoEngine', 'Initialized Android camera capture stream (Front Camera default)');
      return true;
    } catch (err) {
      logger.error('VideoEngine', 'Failed to initialize camera capture stream:', err);
      this.setCameraState('CAMERA_ERROR');
      return false;
    }
  }

  toggleCamera(enabled: boolean): void {
    this.isCameraEnabled = enabled;
    if (enabled) {
      this.setCameraState('CAMERA_ACTIVE');
    } else {
      this.setCameraState('CAMERA_DISABLED');
    }

    if (Platform.OS === 'android' && LinkUpCallModule?.enableCamera) {
      LinkUpCallModule.enableCamera(enabled).catch((err: any) =>
        logger.warn('VideoEngine', 'Failed to toggle camera hardware:', err)
      );
    }
    logger.info('VideoEngine', `Camera state changed -> ${enabled ? 'ENABLED (Camera Active)' : 'DISABLED (Camera Off)'}`);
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

  private localFrameListeners: Set<(frame: string) => void> = new Set();
  private remoteFrameListeners: Set<(frame: string) => void> = new Set();

  subscribeLocalFrame(cb: (frame: string) => void): () => void {
    this.localFrameListeners.add(cb);
    return () => {
      this.localFrameListeners.delete(cb);
    };
  }

  subscribeRemoteFrame(cb: (frame: string) => void): () => void {
    this.remoteFrameListeners.add(cb);
    return () => {
      this.remoteFrameListeners.delete(cb);
    };
  }

  handleLocalVideoFrame(base64Frame: string): void {
    if (this.isCameraEnabled) {
      this.localFrameListeners.forEach((cb) => cb(base64Frame));
    }
  }

  handleRemoteVideoFrame(base64Frame: string): void {
    this.remoteFrameListeners.forEach((cb) => cb(base64Frame));
  }

  release(): void {
    this.isCameraEnabled = true;
    this.isFrontCamera = true;
    this.videoFrameCallback = null;
    this.localPreviewCallback = null;
    this.localFrameListeners.clear();
    this.remoteFrameListeners.clear();
    this.setCameraState('CAMERA_RELEASED');

    if (Platform.OS === 'android' && LinkUpCallModule?.enableCamera) {
      LinkUpCallModule.enableCamera(false).catch((err: any) =>
        logger.warn('VideoEngine', 'Failed to release camera hardware:', err)
      );
    }
    logger.info('VideoEngine', 'Released Android camera hardware lock and preview textures');
  }

  getCameraState(): CameraState {
    return this.cameraState;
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
