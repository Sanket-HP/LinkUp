import { NativeModules, Platform } from 'react-native';
import { logger } from '../utils/logger';

const { LinkUpStorageModule } = NativeModules;

export interface DirectoryStructure {
  root: string;
  profile: string;
  messages: string;
  mediaImages: string;
  mediaVideos: string;
  mediaAudio: string;
  filesDocuments: string;
  filesArchives: string;
  filesOther: string;
  groupsAvatars: string;
  groupsAttachments: string;
  callsVoice: string;
  callsVideo: string;
  downloads: string;
  database: string;
  logs: string;
}

class LinkUpStorageService {
  private rootPath: string = '';
  private dirs: DirectoryStructure | null = null;
  private initialized: boolean = false;

  async initialize(): Promise<DirectoryStructure> {
    if (this.initialized && this.dirs) {
      return this.dirs;
    }

    try {
      if (Platform.OS === 'android' && LinkUpStorageModule?.getStorageRootPath) {
        this.rootPath = await LinkUpStorageModule.getStorageRootPath();
      } else {
        this.rootPath = '/data/user/0/com.linkup.app/files/LinkUp';
      }

      logger.info('LinkUpStorageService', `Initializing LinkUp storage root at ${this.rootPath}`);

      const subDirs: Record<keyof DirectoryStructure, string> = {
        root: this.rootPath,
        profile: `${this.rootPath}/Profile`,
        messages: `${this.rootPath}/Messages`,
        mediaImages: `${this.rootPath}/Media/Images`,
        mediaVideos: `${this.rootPath}/Media/Videos`,
        mediaAudio: `${this.rootPath}/Media/Audio`,
        filesDocuments: `${this.rootPath}/Files/Documents`,
        filesArchives: `${this.rootPath}/Files/Archives`,
        filesOther: `${this.rootPath}/Files/Other`,
        groupsAvatars: `${this.rootPath}/Groups/avatars`,
        groupsAttachments: `${this.rootPath}/Groups/attachments`,
        callsVoice: `${this.rootPath}/Calls/Voice`,
        callsVideo: `${this.rootPath}/Calls/Video`,
        downloads: `${this.rootPath}/Downloads`,
        database: `${this.rootPath}/Database`,
        logs: `${this.rootPath}/Logs`,
      };

      // Create each directory idempotently
      if (Platform.OS === 'android' && LinkUpStorageModule?.createDirectory) {
        for (const key of Object.keys(subDirs)) {
          const path = subDirs[key as keyof DirectoryStructure];
          await LinkUpStorageModule.createDirectory(path);
        }
      }

      this.dirs = subDirs;
      this.initialized = true;
      logger.info('LinkUpStorageService', 'LinkUp local storage hierarchy initialized successfully');
      return subDirs;
    } catch (err) {
      logger.error('LinkUpStorageService', 'Failed to initialize LinkUp storage hierarchy:', err);
      throw err;
    }
  }

  getDirectories(): DirectoryStructure {
    if (!this.dirs) {
      throw new Error('LinkUpStorageService not initialized. Call initialize() first.');
    }
    return this.dirs;
  }

  getRootPath(): string {
    return this.rootPath;
  }
}

export const linkUpStorageService = new LinkUpStorageService();
export default linkUpStorageService;
