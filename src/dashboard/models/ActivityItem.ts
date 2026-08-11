import { IconName } from '../../components/common/Icon';

export type ActivityCategory =
  | 'message'
  | 'contact'
  | 'media'
  | 'voice_call'
  | 'video_call'
  | 'security'
  | 'system';

export interface ActivityItem {
  id: string;
  type: ActivityCategory;
  title: string;
  description?: string;
  timestamp: number;
  relatedId?: string;
  iconName?: IconName;
}
