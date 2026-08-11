import { colors, typography, spacing, radius, animation, componentTokens, createTheme } from './index';

export const runThemeUnitTests = async (): Promise<{ passed: boolean; logs: string[] }> => {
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
    // Test 1: Light Theme Semantic Color Tokens
    const lightTheme = createTheme('light');
    logResult('Light Theme Colors Integrity', Boolean(lightTheme.colors.primary && lightTheme.colors.background));

    // Test 2: Dark Theme Semantic Color Tokens
    const darkTheme = createTheme('dark');
    logResult('Dark Theme Colors Integrity', Boolean(darkTheme.colors.primary && darkTheme.colors.background && darkTheme.isDark));

    // Test 3: Animation Timing Tokens
    logResult('Animation Tokens Bounds', animation.timing.fast === 150 && animation.scale.pressed === 0.96);

    // Test 4: Component Token Sizing
    logResult('Component Tokens Sizing', componentTokens.button.height.md === 48 && componentTokens.card.borderWidth === 1);
  } catch (err: any) {
    passed = false;
    logs.push(`[CRASH] Theme test runner exception: ${err?.message || err}`);
  }

  return { passed, logs };
};

describe('LinkUp Design System & Theme Token Test Suite', () => {
  test('Executes theme token assertions cleanly', async () => {
    const res = await runThemeUnitTests();
    expect(res.passed).toBe(true);
  });
});
