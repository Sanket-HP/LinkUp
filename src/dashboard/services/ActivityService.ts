import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityItem, ActivityCategory } from '../models/ActivityItem';
import { logger } from '../../utils/logger';

const ACTIVITY_STORAGE_KEY = '@linkup_activity_log';

class ActivityService {
  private activities: ActivityItem[] = [];

  async loadActivity(): Promise<ActivityItem[]> {
    try {
      const data = await AsyncStorage.getItem(ACTIVITY_STORAGE_KEY);
      this.activities = data ? JSON.parse(data) : [];
      logger.info('ActivityService', `Loaded ${this.activities.length} activity items`);
      return this.activities;
    } catch (err) {
      logger.error('ActivityService', 'Failed to load activity log:', err);
      return [];
    }
  }

  getActivities(): ActivityItem[] {
    return this.activities;
  }

  getFilteredActivities(category: 'all' | ActivityCategory): ActivityItem[] {
    if (category === 'all') return this.activities;
    return this.activities.filter((item) => item.type === category);
  }

  async addActivity(item: ActivityItem): Promise<void> {
    try {
      this.activities = [item, ...this.activities.filter((a) => a.id !== item.id)];
      // Keep up to 200 activity log entries
      if (this.activities.length > 200) {
        this.activities = this.activities.slice(0, 200);
      }
      await AsyncStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(this.activities));
      logger.info('ActivityService', `Recorded activity: ${item.title}`);
    } catch (err) {
      logger.error('ActivityService', 'Failed to save activity item:', err);
    }
  }

  async clearActivity(): Promise<void> {
    try {
      await AsyncStorage.removeItem(ACTIVITY_STORAGE_KEY);
      this.activities = [];
      logger.info('ActivityService', 'Cleared activity log');
    } catch (err) {
      logger.error('ActivityService', 'Failed to clear activity log:', err);
    }
  }
}

export const activityService = new ActivityService();
export default activityService;
