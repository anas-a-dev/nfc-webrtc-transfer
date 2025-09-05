// components/QRCodeScanner.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import QRCodeScanner from 'react-native-qrcode-scanner';

const { width } = Dimensions.get('window');

const QRScanner = ({ onCodeScanned, onClose, title = "Scan QR Code" }:any) => {
  const [isScanning, setIsScanning] = useState(true);
  const [hasScanned, setHasScanned] = useState(false);

  const handleQRCodeRead = (e:any) => {
    if (hasScanned) return;
    
    setHasScanned(true);
    setIsScanning(false);
    
    try {
      onCodeScanned(e.data);
    } catch (error) {
      console.error('Error handling QR code:', error);
      Alert.alert('Error', 'Failed to process QR code');
      // Reset scanning state on error
      setTimeout(() => {
        setHasScanned(false);
        setIsScanning(true);
      }, 2000);
    }
  };

  const resetScanner = () => {
    setHasScanned(false);
    setIsScanning(true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.scannerContainer}>
        <QRCodeScanner
          onRead={handleQRCodeRead}
          reactivate={isScanning}
          reactivateTimeout={2000}
          showMarker={true}
          markerStyle={styles.marker}
          cameraStyle={styles.camera}
          containerStyle={styles.qrContainer}
          topContent={
            <Text style={styles.instructionText}>
              Position the QR code within the frame
            </Text>
          }
          bottomContent={
            <View style={styles.bottomControls}>
              {hasScanned && (
                <TouchableOpacity style={styles.rescanButton} onPress={resetScanner}>
                  <Text style={styles.rescanButtonText}>Scan Again</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      </View>
      
      <View style={styles.overlay}>
        <View style={styles.scanArea}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 40,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
  },
  scannerContainer: {
    flex: 1,
  },
  qrContainer: {
    flex: 1,
  },
  camera: {
    height: '100%',
  },
  marker: {
    borderColor: '#2196F3',
    borderWidth: 2,
    borderRadius: 10,
  },
  instructionText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 10,
    borderRadius: 5,
  },
  bottomControls: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  rescanButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  rescanButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  scanArea: {
    width: width * 0.7,
    height: width * 0.7,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#2196F3',
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
});

export default QRScanner;