import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { usePeerStore } from '../../store/peerStore';
import { useTrustStore } from '../../store/trustStore';
import { useSettingsStore } from '../../store/settingsStore';
import transportManager, { DiagnosticsStats } from '../../transports/TransportManager';
import identityService from '../../services/IdentityService';
import messagingService from '../../services/MessagingService';
import fileTransferService from '../../transfer/services/FileTransferService';
import callService from '../../calls/services/CallService';
import audioEngine from '../../calls/services/AudioEngine';
import videoEngine from '../../calls/services/VideoEngine';
import { triggerHaptic } from '../../utils/haptics';
import { logger } from '../../utils/logger';

type Props = NativeStackScreenProps<RootStackParamList, 'Diagnostics'>;

export const LinkUpDiagnosticsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { peers, isScanning, startScanning } = usePeerStore();
  const { records } = useTrustStore();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const [stats, setStats] = useState<DiagnosticsStats>(transportManager.getDiagnosticsStats());
  const [localUserId, setLocalUserId] = useState<string>('me');
  const [testingStatus, setTestingStatus] = useState<string>('');

  useEffect(() => {
    identityService.getOrInitializeIdentity().then(({ user }) => {
      setLocalUserId(user.id);
    });

    const interval = setInterval(() => {
      setStats(transportManager.getDiagnosticsStats());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async () => {
    triggerHaptic('light');
    await startScanning();
    setStats(transportManager.getDiagnosticsStats());
  };

  const runTestMessage = async () => {
    triggerHaptic('medium');
    const firstPeer = peers[0];
    if (!firstPeer) {
      Alert.alert('Test Message', 'No nearby connected peer discovered to test messaging.');
      return;
    }
    setTestingStatus('Transmitting P2P test payload...');
    try {
      const msgId = `test_msg_${Date.now()}`;
      await messagingService.sendMessage(firstPeer.id, {
        id: msgId,
        conversationId: `conv_${firstPeer.id}`,
        senderId: localUserId,
        receiverId: firstPeer.id,
        recipientId: firstPeer.id,
        text: `LinkUp Diagnostic Test Payload #${Date.now()}`,
        content: `LinkUp Diagnostic Test Payload #${Date.now()}`,
        timestamp: Date.now(),
        type: 'text',
        status: 'sending',
        isOutgoing: true,
      });
      setTestingStatus('Test message payload transmitted successfully!');
    } catch (e: any) {
      setTestingStatus(`Test message failed: ${e.message}`);
    }
  };

  const runTestFile = async () => {
    triggerHaptic('medium');
    const firstPeer = peers[0];
    if (!firstPeer) {
      Alert.alert('Test File Transfer', 'No nearby connected peer discovered to test file transfer.');
      return;
    }
    setTestingStatus('Initiating P2P file transfer test...');
    try {
      await fileTransferService.startTransfer(
        firstPeer.id,
        '/data/user/0/com.linkup.app/files/LinkUp/media/documents/test_sample.pdf',
        'diagnostic_test_doc.pdf',
        1024 * 1024,
        'application/pdf'
      );
      setTestingStatus('File transfer offer initiated!');
    } catch (e: any) {
      setTestingStatus(`Test file transfer error: ${e.message}`);
    }
  };

  const runTestConnection = async () => {
    triggerHaptic('medium');
    setTestingStatus('Testing P2P Nearby connection status...');
    await startScanning();
    setTestingStatus('Nearby discovery scan refreshed.');
  };

  const runTestAudio = async () => {
    triggerHaptic('medium');
    setTestingStatus('Testing native microphone & audio engine...');
    try {
      const ok = await audioEngine.startMicrophone(() => {});
      setTimeout(() => {
        audioEngine.release();
        setTestingStatus(ok ? 'Audio engine capture test OK!' : 'Audio engine error');
      }, 1500);
    } catch (e: any) {
      setTestingStatus(`Audio engine test failed: ${e.message}`);
    }
  };

  const runTestVideo = async () => {
    triggerHaptic('medium');
    setTestingStatus('Testing native Camera2 video engine...');
    try {
      const ok = await videoEngine.startCamera(() => {});
      setTimeout(() => {
        videoEngine.release();
        setTestingStatus(ok ? 'Camera2 video engine capture test OK!' : 'Video engine error');
      }, 1500);
    } catch (e: any) {
      setTestingStatus(`Camera2 video engine test failed: ${e.message}`);
    }
  };

  const topPadding = Math.max(insets.top, 16);
  const activePeer = peers[0];
  const activeEndpoint = activePeer ? transportManager.getEndpointIdForUser(activePeer.id) || activePeer.id : 'None';

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Network Diagnostics
        </AppText>
        <TouchableOpacity onPress={handleRefresh} style={styles.backBtn} accessibilityLabel="Refresh diagnostics">
          <Icon name="refresh" size={18} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Connection Status Banner */}
        <View
          style={[
            styles.bannerCard,
            {
              backgroundColor: peers.length > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(59, 130, 246, 0.12)',
              borderColor: peers.length > 0 ? '#10B981' : '#3B82F6',
            },
          ]}
        >
          <Icon name="wifi" size={24} color={peers.length > 0 ? '#10B981' : '#3B82F6'} />
          <View style={{ marginLeft: spacing.sm, flex: 1 }}>
            <AppText variant="md" weight="bold" style={{ color: peers.length > 0 ? '#10B981' : '#3B82F6' }}>
              {peers.length > 0 ? `🟢 LINKUP P2P ACTIVE (${peers.length} nearby)` : '🟡 SEARCHING FOR NEARBY PEERS'}
            </AppText>
            <AppText variant="xs" colorKey="textMuted">
              100% Offline Google Nearby Connections Engine
            </AppText>
          </View>
        </View>

        {testingStatus ? (
          <View style={[styles.testBox, { backgroundColor: 'rgba(59, 130, 246, 0.15)', borderColor: '#3B82F6' }]}>
            <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
              {testingStatus}
            </AppText>
          </View>
        ) : null}

        {/* Detailed Metrics Table */}
        <View style={[styles.diagCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
            REAL-TIME P2P METRICS & RADIOS
          </AppText>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Transport Engine</AppText>
            <AppText variant="xs" weight="bold" colorKey="primary">{stats.transportName}</AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">LinkUp User ID</AppText>
            <AppText variant="xs" weight="bold" style={{ color: themeColors.text }}>{localUserId}</AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Connected Peer</AppText>
            <AppText variant="xs" weight="bold" style={{ color: activePeer ? '#10B981' : '#94A3B8' }}>
              {activePeer ? activePeer.name : 'None'}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Endpoint ID</AppText>
            <AppText variant="xs" weight="bold" style={{ color: themeColors.textMuted }}>{activeEndpoint}</AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Connection State</AppText>
            <View style={[styles.statusBadge, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>{stats.connectionState}</AppText>
            </View>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Bandwidth Quality</AppText>
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>{stats.bandwidthQuality.toUpperCase()}</AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Bytes Transmitted</AppText>
            <AppText variant="xs" weight="bold" style={{ color: themeColors.text }}>
              {`Sent: ${(stats.bytesSent / 1024).toFixed(1)} KB | Recv: ${(stats.bytesReceived / 1024).toFixed(1)} KB`}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Messages Lifecycle</AppText>
            <AppText variant="xs" weight="bold" style={{ color: '#F59E0B' }}>
              {`Queued: ${stats.messagesQueued} | Delivered: ${stats.messagesDelivered}`}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Packet Failures / Reconnects</AppText>
            <AppText variant="xs" weight="bold" style={{ color: stats.packetFailuresCount > 0 ? '#EF4444' : '#10B981' }}>
              {`Failures: ${stats.packetFailuresCount} | Reconnects: ${stats.reconnectCount}`}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">Audio & Video Engines</AppText>
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
              {`PCM Audio: ${stats.audioState} | Camera2: ${stats.videoState}`}
            </AppText>
          </View>
        </View>

        {/* Diagnostic Action Tests */}
        <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.xs, letterSpacing: 0.5 }}>
          INTERACTIVE DIAGNOSTIC TESTS
        </AppText>

        <View style={styles.testButtonsGrid}>
          <AppButton title="Test Connection" onPress={runTestConnection} variant="secondary" size="md" style={styles.gridBtn} />
          <AppButton title="Test Message" onPress={runTestMessage} variant="primary" size="md" style={styles.gridBtn} />
        </View>

        <View style={styles.testButtonsGrid}>
          <AppButton title="Test File" onPress={runTestFile} variant="secondary" size="md" style={styles.gridBtn} />
          <AppButton title="Test Audio" onPress={runTestAudio} variant="secondary" size="md" style={styles.gridBtn} />
        </View>

        <View style={styles.testButtonsGrid}>
          <AppButton title="Test Video" onPress={runTestVideo} variant="secondary" size="md" style={styles.gridBtn} />
        </View>

        <AppButton
          title="Refresh Network Diagnostics"
          onPress={handleRefresh}
          variant="primary"
          size="lg"
          fullWidth
          style={{ marginTop: spacing.md, marginBottom: spacing.xxl }}
          accessibilityLabel="Refresh diagnostics"
        />
      </ScrollView>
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
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  testBox: {
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  diagCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  diagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  statusBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  testButtonsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  gridBtn: {
    flex: 0.48,
  },
});
