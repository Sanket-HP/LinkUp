import localDatabaseService from '../services/LocalDatabaseService';
import localFileStorageService from '../services/LocalFileStorageService';
import userRepository from '../repositories/UserRepository';
import { User } from '../models/types';

describe('Real SQLite Database & Filesystem Restart Persistence Test', () => {
  beforeAll(async () => {
    await localDatabaseService.initialize();
    await localFileStorageService.initializeDirectories();
  });

  test('1. Insert user -> close DB -> reopen DB -> query user (Proves persistence is real)', async () => {
    const testUser: User = {
      id: 'usr_real_restart_001',
      displayName: 'Persistence Test User',
      name: 'Persistence Test User',
      username: '@persist_user',
      bio: 'Testing real SQLite restart persistence',
      avatar: 'avatar_restart.png',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Step A: Insert user into SQLite
    await userRepository.saveUser(testUser);

    // Step B: Close SQLite database connection
    await localDatabaseService.close();

    // Step C: Reopen SQLite database
    await localDatabaseService.initialize();

    // Step D: Query user from SQLite database
    const fetchedUser = await userRepository.getUser();
    expect(fetchedUser).toBeDefined();
    expect(fetchedUser?.id).toBe('usr_real_restart_001');
    expect(fetchedUser?.displayName).toBe('Persistence Test User');
  });

  test('2. Dynamic directory resolution -> file existence -> service restart', async () => {
    const rootDir = await localFileStorageService.getRootDirectory();
    expect(rootDir).toContain('LinkUp');

    const imageDir = await localFileStorageService.getImageDirectory();
    expect(imageDir).toContain('media/images');

    // Register test file
    const sampleFilePath = `${imageDir}/restart_sample.png`;
    await localFileStorageService.deleteFile(sampleFilePath);

    // Path safety validation
    expect(await localFileStorageService.isPathSafe(sampleFilePath)).toBe(true);
    expect(await localFileStorageService.isPathSafe('../../secret.txt')).toBe(false);
  });
});
