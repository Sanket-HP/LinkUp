import React from 'react';
import { requireNativeComponent, ViewProps } from 'react-native';

export interface LinkUpQRScannerNativeViewProps extends ViewProps {
  torch?: boolean;
  active?: boolean;
  onQRScanned?: (event: { nativeEvent: { qrData: string } }) => void;
  onCameraError?: (event: { nativeEvent: { error: string } }) => void;
}

export const LinkUpQRScannerNativeView = requireNativeComponent<LinkUpQRScannerNativeViewProps>(
  'LinkUpQRScannerView'
);
