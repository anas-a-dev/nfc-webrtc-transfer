// hooks/useQRCode.js
import { useState, useCallback } from 'react';
import { Platform, Alert } from 'react-native';

// Import the correct QR code library
// You need to install one of these libraries first:
// npm install react-native-qrcode-svg react-native-svg
// OR
// npm install react-native-qrcode-generator

// Try to import available QR libraries with fallbacks
let QRCodeSVG = null;
let QRCode = null;

try {
  // Option 1: react-native-qrcode-svg (recommended)
  QRCodeSVG = require('react-native-qrcode-svg').default;
} catch (e) {
  console.log('react-native-qrcode-svg not available');
}

try {
  // Option 2: react-native-qrcode-generator
  QRCode = require('react-native-qrcode-generator');
} catch (e) {
  console.log('react-native-qrcode-generator not available');
}

const useQRCode = () => {
  const [qrData, setQrData] = useState(null);
  const [qrValue, setQrValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Generate QR code with WebRTC offer data
  const generateQRCode = useCallback(async (offerData:any, deviceName = 'Unknown Device') => {
    try {
      setIsGenerating(true);
      
      // Create QR data object
      const qrPayload = {
        type: 'webrtc-offer',
        offer: offerData,
        deviceName: deviceName,
        timestamp: Date.now(),
        platform: Platform.OS,
      };
      
      const qrString = JSON.stringify(qrPayload);
      setQrValue(qrString);
      
      // Try different QR generation methods
      let qrCodeData = null;
      
      // Method 1: Using react-native-qrcode-generator (if available)
      if (QRCode && QRCode.generate) {
        try {
          qrCodeData = await QRCode.generate({
            value: qrString,
            height: 300,
            width: 300,
            correctionLevel: 'M',
          });
        } catch (error) {
          console.log('QRCode.generate failed:', error);
        }
      }
      
      // Method 2: Fallback for SVG-based QR codes
      if (!qrCodeData) {
        qrCodeData = {
          value: qrString,
          size: 300,
          type: 'svg'
        };
      }
      
      setQrData(qrCodeData);
      
      console.log('QR code generated successfully');
      return qrCodeData;
      
    } catch (error) {
      console.error('Error generating QR code:', error);
      Alert.alert('Error', 'Failed to generate QR code');
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // Parse scanned QR code data
  const parseQRData = useCallback((qrString:any) => {
    try {
      const qrPayload = JSON.parse(qrString);
      
      // Validate QR code structure
      if (qrPayload.type !== 'webrtc-offer' || !qrPayload.offer) {
        throw new Error('Invalid QR code format');
      }
      
      console.log('QR code parsed successfully:', {
        deviceName: qrPayload.deviceName,
        platform: qrPayload.platform,
        timestamp: new Date(qrPayload.timestamp).toISOString()
      });
      
      return qrPayload;
      
    } catch (error) {
      console.error('Error parsing QR code:', error);
      Alert.alert('Invalid QR Code', 'This QR code is not compatible with file sharing');
      throw error;
    }
  }, []);

  // Generate QR code for WebRTC answer (receiver responds to sender)
  const generateAnswerQRCode = useCallback(async (answerData:any, deviceName = 'Unknown Device') => {
    try {
      setIsGenerating(true);
      
      // Create QR data object for answer
      const qrPayload = {
        type: 'webrtc-answer',
        answer: answerData,
        deviceName: deviceName,
        timestamp: Date.now(),
        platform: Platform.OS,
      };
      
      const qrString = JSON.stringify(qrPayload);
      setQrValue(qrString);
      
      // Try different QR generation methods (same as generateQRCode)
      let qrCodeData = null;
      
      if (QRCode && QRCode.generate) {
        try {
          qrCodeData = await QRCode.generate({
            value: qrString,
            height: 300,
            width: 300,
            correctionLevel: 'M',
          });
        } catch (error) {
          console.log('QRCode.generate failed for answer:', error);
        }
      }
      
      if (!qrCodeData) {
        qrCodeData = {
          value: qrString,
          size: 300,
          type: 'svg'
        };
      }
      
      setQrData(qrCodeData);
      
      console.log('Answer QR code generated successfully');
      return qrCodeData;
      
    } catch (error) {
      console.error('Error generating answer QR code:', error);
      Alert.alert('Error', 'Failed to generate response QR code');
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // Parse scanned answer QR code
  const parseAnswerQRData = useCallback((qrString:any) => {
    try {
      const qrPayload = JSON.parse(qrString);
      
      // Validate answer QR code structure
      if (qrPayload.type !== 'webrtc-answer' || !qrPayload.answer) {
        throw new Error('Invalid answer QR code format');
      }
      
      console.log('Answer QR code parsed successfully:', {
        deviceName: qrPayload.deviceName,
        platform: qrPayload.platform,
        timestamp: new Date(qrPayload.timestamp).toISOString()
      });
      
      return qrPayload;
      
    } catch (error) {
      console.error('Error parsing answer QR code:', error);
      Alert.alert('Invalid QR Code', 'This QR code is not a valid response');
      throw error;
    }
  }, []);

  // Clear generated QR code
  const clearQRCode = useCallback(() => {
    setQrData(null);
    setQrValue('');
  }, []);

  // Validate QR code content before processing
  const validateQRCode = useCallback((qrString:any) => {
    try {
      const qrPayload = JSON.parse(qrString);
      
      // Check if it's a valid WebRTC QR code
      if (!qrPayload.type || !['webrtc-offer', 'webrtc-answer'].includes(qrPayload.type)) {
        return { valid: false, reason: 'Not a file sharing QR code' };
      }
      
      // Check if required fields are present
      const requiredField = qrPayload.type === 'webrtc-offer' ? 'offer' : 'answer';
      if (!qrPayload[requiredField]) {
        return { valid: false, reason: 'Invalid QR code data' };
      }
      
      // Check timestamp (optional - reject very old QR codes)
      const maxAge = 10 * 60 * 1000; // 10 minutes
      if (qrPayload.timestamp && (Date.now() - qrPayload.timestamp) > maxAge) {
        return { valid: false, reason: 'QR code has expired' };
      }
      
      return { 
        valid: true, 
        type: qrPayload.type,
        deviceName: qrPayload.deviceName || 'Unknown Device',
        platform: qrPayload.platform || 'unknown'
      };
      
    } catch (error) {
      return { valid: false, reason: 'Invalid QR code format' };
    }
  }, []);

  // Get device name for QR code generation
  const getDeviceName = useCallback(() => {
    // In a real app, you might get this from device info or user settings
    const platform = Platform.OS === 'ios' ? 'iPhone' : 'Android';
    return `${platform} Device`;
  }, []);

  // Set scanning state
  const setScanning = useCallback((scanning:any) => {
    setIsScanning(scanning);
  }, []);

  // Helper method to set QR data directly (for testing)
  const setQRData = useCallback((data:any) => {
    setQrData(data);
  }, []);

  return {
    // State
    qrData,
    qrValue,
    isGenerating,
    isScanning,
    
    // Methods
    generateQRCode,
    parseQRData,
    generateAnswerQRCode,
    parseAnswerQRData,
    clearQRCode,
    validateQRCode,
    getDeviceName,
    setScanning,
    setQRData, // Added for testing/debugging
  };
};

export default useQRCode;