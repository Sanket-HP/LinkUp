import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { TrustLevel, TrustRecord } from '../../models/trustTypes';
import { colors, radius, spacing } from '../../theme';
import { useTrustStore } from '../../store/trustStore';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import identityService from '../../services/IdentityService';
import cryptoService from '../../services/CryptoService';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Trust'>;

export const LinkUpTrustScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const { records, loadTrustRecords, setTrustLevel, getVerificationCode } = useTrustStore();

  const [myPublicKey, setMyPublicKey] = useState('');
  const [myFingerprint, setMyFingerprint] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<TrustRecord | null>(null);
  const [verificationCode, setVerificationCode] = useState<string | null>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    loadTrustRecords();
    const loadIdentity = async () => {
      const { identity } = await identityService.getOrInitializeIdentity();
      const pub = identity.publicKey || `lk_pub_${identity.id}`;
      setMyPublicKey(pub);
      setMyFingerprint(cryptoService.computeFingerprintSync(pub));
    };
    loadIdentity();
  }, []);

  const handleStartVerification = (record: TrustRecord) => {
    triggerHaptic('medium');
    setSelectedRecord(record);
    const code = getVerificationCode(myPublicKey, record.publicKey || record.userId);
    setVerificationCode(code);
  };

  const handleConfirmVerification = async () => {
    if (!selectedRecord) return;
    triggerHaptic('medium');
    await setTrustLevel(selectedRecord.userId, selectedRecord.displayName, selectedRecord.publicKey, 'VERIFIED');
    setSelectedRecord(null);
    setVerificationCode(null);
    Alert.alert('Identity Verified', `Connection with ${selectedRecord.displayName} is now verified ✓`);
  };

  const getLevelBadgeColor = (level: TrustLevel) => {
    switch (level) {
      case 'TRUSTED':
        return '#10B981';
      case 'VERIFIED':
        return '#3B82F6';
      case 'UNVERIFIED':
        return '#F59E0B';
      case 'BLOCKED':
        return '#EF4444';
      case 'UNKNOWN':
      default:
        return '#94A3B8';
    }
  };

  const topPadding = Math.max(insets.top, 16);

  const trustedRecords = records.filter((r) => r.trustLevel === 'TRUSTED');
  const verifiedRecords = records.filter((r) => r.trustLevel === 'VERIFIED');
  const unverifiedRecords = records.filter((r) => r.trustLevel === 'UNVERIFIED' || r.trustLevel === 'UNKNOWN');
  const blockedRecords = records.filter((r) => r.trustLevel === 'BLOCKED');

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          LinkUp Trust & Security
        </AppText>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Your Identity Card */}
        <View style={[styles.identityCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={styles.identityHeader}>
            <AppAvatar name={user?.name || 'User'} uri={user?.avatar} size={54} />
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <AppText variant="md" weight="bold">
                {user?.name}
              </AppText>
              <AppText variant="xs" colorKey="primary" weight="semiBold">
                {user?.username}
              </AppText>
              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                KeyStore Hardened Identity
              </AppText>
            </View>
          </View>

          <View style={[styles.fingerprintBox, { backgroundColor: themeColors.surfaceVariant }]}>
            <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9 }}>
              MY CRYPTOGRAPHIC FINGERPRINT
            </AppText>
            <AppText variant="xs" weight="bold" colorKey="primary" style={{ letterSpacing: 1.5, marginTop: 2 }}>
              {myFingerprint || 'A7C4-91D2-38F1-72AB'}
            </AppText>
          </View>
        </View>

        {/* Section: Trusted Connections */}
        <View style={styles.sectionHeader}>
          <AppText variant="sm" weight="bold" style={{ color: '#10B981' }}>
            🟢 Trusted Connections ({trustedRecords.length})
          </AppText>
        </View>
        {trustedRecords.length > 0 ? (
          trustedRecords.map((item) => (
            <View key={item.userId} style={[styles.contactRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <AppAvatar name={item.displayName} uri={item.publicKey} size={44} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <AppText variant="sm" weight="bold">
                  {item.displayName}
                </AppText>
                <AppText variant="xs" colorKey="textMuted">
                  Fingerprint: {item.fingerprint}
                </AppText>
              </View>
              <TouchableOpacity onPress={() => handleStartVerification(item)} style={styles.actionIconBtn}>
                <Icon name="shield" size={18} color="#10B981" />
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.md }}>
            No trusted connections added yet.
          </AppText>
        )}

        {/* Section: Verified Connections */}
        <View style={styles.sectionHeader}>
          <AppText variant="sm" weight="bold" style={{ color: '#3B82F6' }}>
            🔵 Verified Connections ({verifiedRecords.length})
          </AppText>
        </View>
        {verifiedRecords.length > 0 ? (
          verifiedRecords.map((item) => (
            <View key={item.userId} style={[styles.contactRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <AppAvatar name={item.displayName} uri={item.publicKey} size={44} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <AppText variant="sm" weight="bold">
                  {item.displayName}
                </AppText>
                <AppText variant="xs" colorKey="textMuted">
                  Identity Verified ✓
                </AppText>
              </View>
              <TouchableOpacity
                onPress={async () => {
                  triggerHaptic('medium');
                  await setTrustLevel(item.userId, item.displayName, item.publicKey, 'TRUSTED');
                }}
                style={[styles.smallBtn, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}
              >
                <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
                  Make Trusted
                </AppText>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.md }}>
            No verified connections. Tap Verify on any peer to verify keys out-of-band.
          </AppText>
        )}

        {/* Section: Blocked Connections */}
        <View style={styles.sectionHeader}>
          <AppText variant="sm" weight="bold" style={{ color: '#EF4444' }}>
            🔴 Blocked Connections ({blockedRecords.length})
          </AppText>
        </View>
        {blockedRecords.length > 0 ? (
          blockedRecords.map((item) => (
            <View key={item.userId} style={[styles.contactRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <AppAvatar name={item.displayName} uri={item.publicKey} size={44} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <AppText variant="sm" weight="bold">
                  {item.displayName}
                </AppText>
                <AppText variant="xs" style={{ color: '#EF4444' }}>
                  Blocked from P2P Mesh
                </AppText>
              </View>
              <TouchableOpacity
                onPress={async () => {
                  triggerHaptic('medium');
                  await setTrustLevel(item.userId, item.displayName, item.publicKey, 'UNKNOWN');
                }}
                style={[styles.smallBtn, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}
              >
                <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
                  Unblock
                </AppText>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.md }}>
            No blocked users.
          </AppText>
        )}
      </ScrollView>

      {/* Out-of-band SAS Verification Modal */}
      <Modal visible={verificationCode !== null} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.verificationCard, { backgroundColor: themeColors.surface }]}>
            <Icon name="shield" size={48} color="#3B82F6" />
            <AppText variant="lg" weight="bold" style={{ marginTop: spacing.sm }}>
              Verify Connection Identity
            </AppText>
            <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: spacing.xs, paddingHorizontal: spacing.md }}>
              Compare this 6-digit security code with {selectedRecord?.displayName} in person or via out-of-band call.
            </AppText>

            <View style={[styles.sasCodeBox, { backgroundColor: themeColors.surfaceVariant }]}>
              <AppText variant="xxl" weight="bold" colorKey="primary" style={{ letterSpacing: 6 }}>
                {verificationCode}
              </AppText>
            </View>

            <View style={{ flexDirection: 'row', marginTop: spacing.lg, width: '100%' }}>
              <AppButton
                title="Cancel"
                onPress={() => setVerificationCode(null)}
                variant="outline"
                style={{ flex: 1, marginRight: spacing.xs }}
                accessibilityLabel="Cancel verification"
              />
              <AppButton
                title="Confirm Match ✓"
                onPress={handleConfirmVerification}
                variant="primary"
                style={{ flex: 1, marginLeft: spacing.xs }}
                accessibilityLabel="Confirm match"
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.md,
  },
  identityCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
  },
  identityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fingerprintBox: {
    width: '100%',
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  sectionHeader: {
    marginBottom: spacing.xs,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  actionIconBtn: {
    padding: spacing.xs,
  },
  smallBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  verificationCard: {
    width: '90%',
    maxWidth: 400,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  sasCodeBox: {
    width: '100%',
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
});
