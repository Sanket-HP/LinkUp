import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { generateQRMatrix } from '../../utils/qrEncoder';
import { AppAvatar } from './AppAvatar';

interface QRCodeViewProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
  userAvatar?: string;
  userName?: string;
}

export const QRCodeView: React.FC<QRCodeViewProps> = ({
  value,
  size = 220,
  color = '#000000',
  backgroundColor = '#FFFFFF',
  userAvatar,
  userName = 'LinkUp User',
}) => {
  const matrixSize = 25;
  const matrix = useMemo(() => generateQRMatrix(value, matrixSize), [value]);
  const cellSize = Math.floor(size / matrixSize);
  const actualViewSize = cellSize * matrixSize;
  const centerLogoSize = Math.floor(size * 0.22);

  return (
    <View style={[styles.container, { width: actualViewSize, height: actualViewSize, backgroundColor }]}>
      {matrix.map((row, rIdx) => (
        <View key={rIdx} style={styles.row}>
          {row.map((cell, cIdx) => (
            <View
              key={cIdx}
              style={{
                width: cellSize,
                height: cellSize,
                backgroundColor: cell ? color : 'transparent',
                borderRadius: cell ? cellSize * 0.15 : 0,
              }}
            />
          ))}
        </View>
      ))}

      {/* Center Avatar Overlay */}
      {userAvatar !== undefined && (
        <View style={[styles.centerOverlay, { width: centerLogoSize + 8, height: centerLogoSize + 8, backgroundColor }]}>
          <AppAvatar uri={userAvatar} name={userName} size={centerLogoSize} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 6,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  centerOverlay: {
    position: 'absolute',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
