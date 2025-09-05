// components/ConnectionStatus.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';

const ConnectionStatus = ({ 
  state, 
  connectedDevice, 
  connectionMethod 
}:any) => {
  const getStatusInfo = () => {
    switch (state) {
      case 'new':
      case 'connecting':
        return {
          color: '#FF9800',
          icon: '🔄',
          text: 'Connecting...',
          description: 'Establishing connection'
        };
      case 'connected':
        return {
          color: '#4CAF50',
          icon: '✅',
          text: 'Connected',
          description: connectedDevice ? 
            `Connected to ${connectedDevice.name}` : 
            'Ready to transfer files'
        };
      case 'disconnected':
      case 'failed':
      case 'closed':
        return {
          color: '#F44336',
          icon: '❌',
          text: 'Disconnected',
          description: 'Connection lost or failed'
        };
      default:
        return {
          color: '#9E9E9E',
          icon: '⏳',
          text: 'Waiting',
          description: 'Preparing connection'
        };
    }
  };

  const getConnectionMethodInfo = () => {
    if (!connectionMethod) return null;
    
    switch (connectionMethod) {
      case 'nfc':
        return {
          icon: '📱',
          text: 'NFC Connection',
          platform: Platform.OS === 'android' ? 'Android' : 'iOS'
        };
      case 'qr':
        return {
          icon: '📷',
          text: 'QR Code Connection',
          platform: 'Universal'
        };
      default:
        return null;
    }
  };

  const statusInfo = getStatusInfo();
  const methodInfo = getConnectionMethodInfo();

  return (
    <View style={styles.container}>
      <View style={[styles.statusIndicator, { backgroundColor: statusInfo.color }]}>
        <Text style={styles.statusIcon}>{statusInfo.icon}</Text>
      </View>
      
      <View style={styles.statusContent}>
        <Text style={styles.statusText}>{statusInfo.text}</Text>
        <Text style={styles.statusDescription}>{statusInfo.description}</Text>
        
        {methodInfo && (
          <View style={styles.methodInfo}>
            <Text style={styles.methodText}>
              {methodInfo.icon} {methodInfo.text}
            </Text>
            <Text style={styles.platformText}>
              {methodInfo.platform}
            </Text>
          </View>
        )}
        
        {connectedDevice && (
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>
              📱 {connectedDevice.name}
            </Text>
            {connectedDevice.platform && (
              <Text style={styles.devicePlatform}>
                {connectedDevice.platform.toUpperCase()}
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
    width: '100%',
  },
  statusIndicator: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  statusIcon: {
    fontSize: 24,
  },
  statusContent: {
    flex: 1,
  },
  statusText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 2,
  },
  statusDescription: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
  },
  methodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  methodText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  platformText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  deviceName: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  devicePlatform: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
});

export default ConnectionStatus;