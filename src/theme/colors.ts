export const colors = {
  light: {
    primary: '#3B82F6', // Electric Blue
    primaryDark: '#2563EB',
    primaryLight: '#60A5FA',
    primaryContainer: '#EFF6FF',
    
    accent: '#6366F1', // Indigo
    
    success: '#10B981',
    successLight: '#D1FAE5',
    
    warning: '#F59E0B',
    warningLight: '#FEF3C7',
    
    error: '#EF4444',
    errorLight: '#FEE2E2',
    
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceVariant: '#F1F5F9',
    card: '#FFFFFF',
    
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    textOnPrimary: '#FFFFFF',
    
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    
    shadow: 'rgba(15, 23, 42, 0.08)',
    overlay: 'rgba(15, 23, 42, 0.4)',

    badge: '#3B82F6',
    online: '#10B981',
    offline: '#94A3B8',
    connecting: '#F59E0B',
  },
  dark: {
    primary: '#60A5FA', // Vibrant Blue on dark
    primaryDark: '#3B82F6',
    primaryLight: '#93C5FD',
    primaryContainer: '#1E293B',
    
    accent: '#818CF8', // Indigo
    
    success: '#34D399',
    successLight: '#064E3B',
    
    warning: '#FBBF24',
    warningLight: '#78350F',
    
    error: '#F87171',
    errorLight: '#7F1D1D',
    
    background: '#0B0F17',
    surface: '#151C28',
    surfaceVariant: '#1E293B',
    card: '#1E293B',
    
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#64748B',
    textOnPrimary: '#0F172A',
    
    border: '#1E293B',
    borderLight: '#334155',
    
    shadow: 'rgba(0, 0, 0, 0.4)',
    overlay: 'rgba(0, 0, 0, 0.7)',

    badge: '#60A5FA',
    online: '#34D399',
    offline: '#64748B',
    connecting: '#FBBF24',
  },
};

export type ThemeColors = typeof colors.light;
