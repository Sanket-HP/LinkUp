import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import { useTransferStore, NativeTransferSession } from '../store/transferStore';
import { logger } from '../../utils/logger';

const { LinkUpFileTransferModule } = NativeModules;
const eventEmitter = LinkUpFileTransferModule ? new NativeEventEmitter(LinkUpFileTransferModule) : null;

class FileTransferService {
  private isInitialized = false;

  initialize() {
    if (this.isInitialized || !eventEmitter) return;
    this.isInitialized = true;

    eventEmitter.addListener('onTransferProgress', (session: NativeTransferSession) => {
      useTransferStore.getState().updateTransfer(session);
    });

    eventEmitter.addListener('onTransferStateChanged', (session: NativeTransferSession) => {
      useTransferStore.getState().updateTransfer(session);
      logger.info('FileTransfer', `Transfer ${session.transferId} status: ${session.status}`);
    });

    eventEmitter.addListener('onIncomingTransferOffer', (session: NativeTransferSession) => {
      useTransferStore.getState().addTransfer(session);
      logger.info('FileTransfer', `Incoming transfer offer: ${session.fileName} (${session.fileSize} bytes)`);
    });

    // Load initial transfers from native layer
    this.loadAllTransfers();
  }

  async loadAllTransfers() {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        const transfers: NativeTransferSession[] = await LinkUpFileTransferModule.getAllTransfers();
        useTransferStore.getState().setTransfers(transfers);
      } catch (err) {
        logger.error('FileTransfer', 'Failed to load transfers from native module:', err);
      }
    }
  }

  async startTransfer(
    peerId: string,
    filePath: string,
    fileName: string,
    fileSize: number,
    mimeType: string
  ): Promise<NativeTransferSession | null> {
    this.initialize();
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        const session: NativeTransferSession = await LinkUpFileTransferModule.startTransfer(
          peerId,
          filePath,
          fileName,
          fileSize,
          mimeType
        );
        useTransferStore.getState().addTransfer(session);
        return session;
      } catch (err) {
        logger.error('FileTransfer', 'Failed to start file transfer:', err);
        return null;
      }
    }
    return null;
  }

  async acceptTransfer(transferId: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        return await LinkUpFileTransferModule.acceptTransfer(transferId);
      } catch (err) {
        logger.error('FileTransfer', 'Failed to accept transfer:', err);
        return false;
      }
    }
    return false;
  }

  async rejectTransfer(transferId: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        return await LinkUpFileTransferModule.rejectTransfer(transferId);
      } catch (err) {
        logger.error('FileTransfer', 'Failed to reject transfer:', err);
        return false;
      }
    }
    return false;
  }

  async pauseTransfer(transferId: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        return await LinkUpFileTransferModule.pauseTransfer(transferId);
      } catch (err) {
        logger.error('FileTransfer', 'Failed to pause transfer:', err);
        return false;
      }
    }
    return false;
  }

  async resumeTransfer(transferId: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        return await LinkUpFileTransferModule.resumeTransfer(transferId);
      } catch (err) {
        logger.error('FileTransfer', 'Failed to resume transfer:', err);
        return false;
      }
    }
    return false;
  }

  async cancelTransfer(transferId: string, deletePartial: boolean = true): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        return await LinkUpFileTransferModule.cancelTransfer(transferId, deletePartial);
      } catch (err) {
        logger.error('FileTransfer', 'Failed to cancel transfer:', err);
        return false;
      }
    }
    return false;
  }

  async checkStorage(requiredBytes: number): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpFileTransferModule) {
      try {
        return await LinkUpFileTransferModule.checkAvailableStorage(requiredBytes);
      } catch (err) {
        return true;
      }
    }
    return true;
  }
}

export const fileTransferService = new FileTransferService();
export default fileTransferService;
