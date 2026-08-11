import activityService from './services/ActivityService';
import { ActivityItem } from './models/ActivityItem';

export const runDashboardUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
  const logs: string[] = [];
  let passed = true;

  const logResult = (testName: string, success: boolean, detail?: string) => {
    if (success) {
      logs.push(`[PASS] ${testName}`);
    } else {
      passed = false;
      logs.push(`[FAIL] ${testName}: ${detail || 'Assertion failed'}`);
    }
  };

  try {
    // Test 1: Activity Service Ingestion & Category Filtering
    await activityService.loadActivity();

    const sampleItem: ActivityItem = {
      id: 'act_test_101',
      type: 'security',
      title: 'Contact Verified',
      description: 'Verified public key fingerprint for peer node',
      timestamp: Date.now(),
      iconName: 'shield',
    };

    await activityService.addActivity(sampleItem);
    const securityActivities = activityService.getFilteredActivities('security');
    logResult('Activity Service Categorized Ingestion', securityActivities.some((a) => a.id === 'act_test_101'));

    // Test 2: Activity Log All Filtering
    const allActivities = activityService.getFilteredActivities('all');
    logResult('Activity Service All Filter', allActivities.length >= 1);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Dashboard test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Dashboard & Activity Service Test Suite', () => {
  test('Executes dashboard activity assertions cleanly', async () => {
    const res = await runDashboardUnitTests();
    expect(res.passed).toBe(true);
  });
});
