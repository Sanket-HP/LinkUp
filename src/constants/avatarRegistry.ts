export interface AvatarDefinition {
  id: string;
  name: string;
  category: 'Minimal' | 'Cyber' | 'Neon' | 'Nature' | 'Space' | 'Robot' | 'Abstract' | 'Professional';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  iconName: string;
  description: string;
}

export const AVATAR_REGISTRY: AvatarDefinition[] = [
  // Minimal
  {
    id: 'cyber-core',
    name: 'Cyber Core',
    category: 'Minimal',
    primaryColor: '#3B82F6',
    secondaryColor: '#1E40AF',
    accentColor: '#60A5FA',
    iconName: 'shield',
    description: 'Quantum node core for secure mesh communication',
  },
  {
    id: 'pulse',
    name: 'Pulse',
    category: 'Minimal',
    primaryColor: '#10B981',
    secondaryColor: '#065F46',
    accentColor: '#34D399',
    iconName: 'wifi',
    description: 'Rhythmic P2P frequency signal',
  },
  {
    id: 'spectrum',
    name: 'Spectrum',
    category: 'Minimal',
    primaryColor: '#8B5CF6',
    secondaryColor: '#5B21B6',
    accentColor: '#C4B5FD',
    iconName: 'signal',
    description: 'Full-spectrum mesh node identity',
  },

  // Cyber
  {
    id: 'matrix',
    name: 'Matrix',
    category: 'Cyber',
    primaryColor: '#22C55E',
    secondaryColor: '#14532D',
    accentColor: '#86EFAC',
    iconName: 'lock',
    description: 'Encrypted matrix stream node',
  },
  {
    id: 'circuit',
    name: 'Circuit',
    category: 'Cyber',
    primaryColor: '#06B6D4',
    secondaryColor: '#155E75',
    accentColor: '#67E8F9',
    iconName: 'settings',
    description: 'Interconnected micro-circuit mesh',
  },
  {
    id: 'digital',
    name: 'Digital',
    category: 'Cyber',
    primaryColor: '#38BDF8',
    secondaryColor: '#0369A1',
    accentColor: '#BAE6FD',
    iconName: 'user',
    description: 'Pure digital cryptographic signature',
  },

  // Neon
  {
    id: 'neon-orb',
    name: 'Neon Orb',
    category: 'Neon',
    primaryColor: '#F43F5E',
    secondaryColor: '#9F1239',
    accentColor: '#FDA4AF',
    iconName: 'sun',
    description: 'Vibrant neon frequency luminary',
  },
  {
    id: 'flame',
    name: 'Flame',
    category: 'Neon',
    primaryColor: '#F97316',
    secondaryColor: '#9A3412',
    accentColor: '#FDBA74',
    iconName: 'sun',
    description: 'High-energy P2P connection beacon',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    category: 'Neon',
    primaryColor: '#EC4899',
    secondaryColor: '#831843',
    accentColor: '#FBCFE8',
    iconName: 'moon',
    description: 'Borealis spectral connection glow',
  },

  // Nature
  {
    id: 'forest',
    name: 'Forest',
    category: 'Nature',
    primaryColor: '#059669',
    secondaryColor: '#064E3B',
    accentColor: '#A7F3D0',
    iconName: 'check',
    description: 'Deep organic mesh cluster node',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    category: 'Nature',
    primaryColor: '#0284C7',
    secondaryColor: '#0C4A6E',
    accentColor: '#7DD3FC',
    iconName: 'refresh',
    description: 'Fluid waveform offline P2P node',
  },
  {
    id: 'wave',
    name: 'Wave',
    category: 'Nature',
    primaryColor: '#14B8A6',
    secondaryColor: '#115E59',
    accentColor: '#99F6E4',
    iconName: 'wifi',
    description: 'Acoustic carrier wave transmission',
  },

  // Space
  {
    id: 'astro',
    name: 'Astro',
    category: 'Space',
    primaryColor: '#6366F1',
    secondaryColor: '#312E81',
    accentColor: '#A5B4FC',
    iconName: 'moon',
    description: 'Deep-space orbital node',
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    category: 'Space',
    primaryColor: '#A855F7',
    secondaryColor: '#581C87',
    accentColor: '#E9D5FF',
    iconName: 'search',
    description: 'Spiral constellation identity',
  },
  {
    id: 'solar',
    name: 'Solar',
    category: 'Space',
    primaryColor: '#EAB308',
    secondaryColor: '#713F12',
    accentColor: '#FEF08A',
    iconName: 'sun',
    description: 'Stellar radiation mesh relay',
  },
  {
    id: 'lunar',
    name: 'Lunar',
    category: 'Space',
    primaryColor: '#94A3B8',
    secondaryColor: '#334155',
    accentColor: '#E2E8F0',
    iconName: 'moon',
    description: 'Sub-zero lunar transceiver',
  },
  {
    id: 'comet',
    name: 'Comet',
    category: 'Space',
    primaryColor: '#0EA5E9',
    secondaryColor: '#075985',
    accentColor: '#38BDF8',
    iconName: 'sun',
    description: 'Hyper-velocity P2P packet trail',
  },

  // Robot
  {
    id: 'robot',
    name: 'Robot',
    category: 'Robot',
    primaryColor: '#64748B',
    secondaryColor: '#1E293B',
    accentColor: '#CBD5E1',
    iconName: 'settings',
    description: 'Autonomous Android hardware node',
  },
  {
    id: 'pixel',
    name: 'Pixel',
    category: 'Robot',
    primaryColor: '#F43F5E',
    secondaryColor: '#881337',
    accentColor: '#FECDD3',
    iconName: 'edit',
    description: 'Retro 8-bit digital identity',
  },
  {
    id: 'phantom',
    name: 'Phantom',
    category: 'Robot',
    primaryColor: '#475569',
    secondaryColor: '#0F172A',
    accentColor: '#94A3B8',
    iconName: 'shield',
    description: 'Stealth privacy-first proxy avatar',
  },

  // Abstract
  {
    id: 'quantum',
    name: 'Quantum',
    category: 'Abstract',
    primaryColor: '#D946EF',
    secondaryColor: '#701A75',
    accentColor: '#F5D0FE',
    iconName: 'sun',
    description: 'Entangled quantum state node',
  },
  {
    id: 'crystal',
    name: 'Crystal',
    category: 'Abstract',
    primaryColor: '#38BDF8',
    secondaryColor: '#164E63',
    accentColor: '#E0F2FE',
    iconName: 'lock',
    description: 'Crystalline AEAD key container',
  },
  {
    id: 'infinity',
    name: 'Infinity',
    category: 'Abstract',
    primaryColor: '#6366F1',
    secondaryColor: '#3730A3',
    accentColor: '#C7D2FE',
    iconName: 'refresh',
    description: 'Endless P2P mesh relay loop',
  },

  // Professional
  {
    id: 'titan',
    name: 'Titan',
    category: 'Professional',
    primaryColor: '#2563EB',
    secondaryColor: '#1E3A8A',
    accentColor: '#93C5FD',
    iconName: 'shield',
    description: 'Enterprise-grade hardened security node',
  },
];

export function getAvatarById(id?: string): AvatarDefinition {
  if (!id) return AVATAR_REGISTRY[0];
  const found = AVATAR_REGISTRY.find((a) => a.id === id);
  return found || AVATAR_REGISTRY[0];
}
