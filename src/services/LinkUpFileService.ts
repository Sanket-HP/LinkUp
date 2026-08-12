import { NativeModules, Platform } from 'react-native';
import linkUpStorageService, { DirectoryStructure } from './LinkUpStorageService';
import { logger } from '../utils/logger';

const { LinkUpStorageModule } = NativeModules;

export interface FileMetadata {
  filePath: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sha256?: string;
  uri?: string;
}

export type StorageCategory =
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'archive'
  | 'group_avatar'
  | 'group_attachment'
  | 'voice_call'
  | 'video_call'
  | 'other';

class LinkUpFileService {
  private dirs: DirectoryStructure | null = null;

  async initialize(): Promise<void> {
    this.dirs = await linkUpStorageService.initialize();
  }

  private ensureInitialized(): DirectoryStructure {
    if (!this.dirs) {
      return linkUpStorageService.getDirectories();
    }
    return this.dirs;
  }

  getRootDirectory(): string {
    return this.ensureInitialized().root;
  }

  getImagesDirectory(): string {
    return this.ensureInitialized().mediaImages;
  }

  getVideosDirectory(): string {
    return this.ensureInitialized().mediaVideos;
  }

  getAudioDirectory(): string {
    return this.ensureInitialized().mediaAudio;
  }

  getDocumentsDirectory(): string {
    return this.ensureInitialized().filesDocuments;
  }

  getGroupsDirectory(): string {
    return this.ensureInitialized().groupsAttachments;
  }

  getCallsDirectory(): string {
    return this.ensureInitialized().callsVoice;
  }

  async copyFromContentUri(uri: string, destinationType: StorageCategory): Promise<FileMetadata> {
    if (Platform.OS === 'android' && LinkUpStorageModule?.copyContentUriToCache) {
      const typeStr =
        destinationType === 'image'
          ? 'image'
          : destinationType === 'video'
          ? 'video'
          : destinationType === 'audio'
          ? 'audio'
          : 'document';
      const meta = await LinkUpStorageModule.copyContentUriToCache(uri, typeStr);

      let sha256 = '';
      try {
        if (LinkUpStorageModule?.calculateSha256) {
          sha256 = await LinkUpStorageModule.calculateSha256(meta.filePath);
        }
      } catch (err) {
        logger.warn('LinkUpFileService', 'Failed to compute SHA256 for copied URI:', err);
      }

      return {
        filePath: meta.filePath,
        fileName: meta.fileName,
        fileSize: Number(meta.fileSize),
        mimeType: meta.mimeType,
        sha256,
        uri: meta.uri,
      };
    } else {
      throw new Error('Native LinkUpStorageModule unavailable on non-Android platform');
    }
  }

  async captureCameraMedia(type: 'camera' | 'camera_video' = 'camera'): Promise<FileMetadata> {
    if (Platform.OS === 'android' && LinkUpStorageModule?.launchMediaPicker) {
      const meta = await LinkUpStorageModule.launchMediaPicker(type);
      let sha256 = '';
      try {
        if (LinkUpStorageModule?.calculateSha256) {
          sha256 = await LinkUpStorageModule.calculateSha256(meta.filePath);
        }
      } catch (err) {
        logger.warn('LinkUpFileService', 'Failed to compute SHA256 for camera capture:', err);
      }
      return {
        filePath: meta.filePath,
        fileName: meta.fileName,
        fileSize: Number(meta.fileSize),
        mimeType: meta.mimeType,
        sha256,
        uri: meta.uri,
      };
    } else {
      throw new Error('Native LinkUpStorageModule unavailable');
    }
  }

  async fileExists(filePath: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpStorageModule?.fileExists) {
      return await LinkUpStorageModule.fileExists(filePath);
    }
    return false;
  }

  async deleteFile(filePath: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpStorageModule?.deleteFile) {
      return await LinkUpStorageModule.deleteFile(filePath);
    }
    return false;
  }

  async calculateSha256(filePath: string): Promise<string> {
    if (Platform.OS === 'android' && LinkUpStorageModule?.calculateSha256) {
      return await LinkUpStorageModule.calculateSha256(filePath);
    }
    return '';
  }

  async getAvailableStorage(): Promise<number> {
    if (Platform.OS === 'android' && LinkUpStorageModule?.getAvailableStorageBytes) {
      return await LinkUpStorageModule.getAvailableStorageBytes();
    }
    return 0;
  }

  getMimeType(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase() || '';
    switch (ext) {
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'png':
        return 'image/png';
      case 'gif':
        return 'image/gif';
      case 'mp4':
        return 'video/mp4';
      case 'm4a':
      case 'aac':
        return 'audio/aac';
      case 'mp3':
        return 'audio/mpeg';
      case 'wav':
        return 'audio/wav';
      case 'pdf':
        return 'application/pdf';
      case 'zip':
        return 'application/zip';
      case 'doc':
      case 'docx':
        return 'application/msword';
      default:
        return 'application/octet-stream';
    }
  }

  createUniqueFileName(prefix: string = 'file', extension: string = 'dat'): string {
    const time = Date.now();
    const rand = Math.floor(Math.random() * 10000);
    const cleanExt = extension.startsWith('.') ? extension.substring(1) : extension;
    return `${prefix}_${time}_${rand}.${cleanExt}`;
  }
}

export const linkUpFileService = new LinkUpFileService();
export default linkUpFileService;
