// components/TransferProgress.js
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

const TransferProgress = ({ 
  progress = 0, 
  fileName = '',
  isReceiving = false,
  speed = 0 
}) => {
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animate progress bar
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();

    // Pulse animation during transfer
    if (progress > 0 && progress < 100) {
      const pulse = Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]);

      Animated.loop(pulse).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [progress]);

  const getTransferStatus = () => {
    if (progress === 0) {
      return {
        text: 'Preparing transfer...',
        icon: '⏳',
        color: '#FF9800'
      };
    } else if (progress < 100) {
      return {
        text: isReceiving ? 'Receiving...' : 'Sending...',
        icon: isReceiving ? '📥' : '📤',
        color: '#2196F3'
      };
    } else {
      return {
        text: isReceiving ? 'Received successfully!' : 'Sent successfully!',
        icon: '✅',
        color: '#4CAF50'
      };
    }
  };

  const formatSpeed = (bytesPerSecond:any) => {
    if (!bytesPerSecond) return '';
    
    const units = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    let size = bytesPerSecond;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const status = getTransferStatus();
  const progressWidth = (width - 80) * 0.8;

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.statusContainer,
          { transform: [{ scale: pulseAnim }] }
        ]}
      >
        <Text style={styles.statusIcon}>{status.icon}</Text>
        <View style={styles.statusTextContainer}>
          <Text style={styles.statusText}>{status.text}</Text>
          {fileName && (
            <Text style={styles.fileName} numberOfLines={1}>
              {fileName}
            </Text>
          )}
        </View>
      </Animated.View>

      <View style={styles.progressContainer}>
        <View style={[styles.progressTrack, { width: progressWidth }]}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 100],
                  outputRange: [0, progressWidth],
                  extrapolate: 'clamp',
                }),
                backgroundColor: status.color,
              },
            ]}
          />
        </View>
        
        <Text style={styles.progressText}>
          {Math.round(progress)}%
        </Text>
      </View>

      {speed > 0 && progress > 0 && progress < 100 && (
        <View style={styles.speedContainer}>
          <Text style={styles.speedText}>
            🚀 {formatSpeed(speed)}
          </Text>
          <Text style={styles.estimateText}>
            {/* You could calculate ETA here */}
            Transferring...
          </Text>
        </View>
      )}

      {progress === 100 && (
        <View style={styles.completeContainer}>
          <Text style={styles.completeText}>
            Transfer completed successfully! 🎉
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 15,
    padding: 20,
    marginVertical: 10,
    width: '100%',
    alignItems: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  statusIcon: {
    fontSize: 32,
    marginRight: 15,
  },
  statusTextContainer: {
    flex: 1,
  },
  statusText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 2,
  },
  fileName: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 15,
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    flex: 1,
    marginRight: 15,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
    minWidth: 2,
  },
  progressText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    minWidth: 45,
    textAlign: 'right',
  },
  speedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  speedText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  estimateText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  completeContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  completeText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default TransferProgress;