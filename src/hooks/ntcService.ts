// hooks/useNFC.js
import { useState, useCallback, useEffect } from 'react';
import { Platform, Vibration, Alert } from 'react-native';
import NfcManager, { NfcTech, Ndef, NfcEvents } from 'react-native-nfc-manager';

const useNFC = () => {
  const [isNFCSupported, setIsNFCSupported] = useState(false);
  const [isNFCEnabled, setIsNFCEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [nfcData, setNfcData] = useState<string | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [pendingAnswer, setPendingAnswer] = useState<string | null>(null);

  // Initialize NFC
  const initializeNFC = useCallback(async () => {
    try {
      const supported = await NfcManager.isSupported();
      setIsNFCSupported(supported);
      
      if (supported) {
        await NfcManager.start();
        const enabled = await NfcManager.isEnabled();
        setIsNFCEnabled(enabled);
        
        console.log('NFC initialized:', { supported, enabled });
        return { supported, enabled };
      }
      
      return { supported: false, enabled: false };
    } catch (error) {
      console.error('NFC initialization error:', error);
      return { supported: false, enabled: false };
    }
  }, []);

  // Check if device supports NFC P2P (Android only)
  const supportsNFCP2P = useCallback(() => {
    return Platform.OS === 'android' && isNFCSupported;
  }, [isNFCSupported]);

  // Write NFC tag with WebRTC offer (Android sender)
  const writeNFCTag = useCallback(async (offerData: any) => {
    try {
      if (!supportsNFCP2P()) {
        throw new Error('NFC P2P not supported on this device');
      }

      setIsWriting(true);
      
      // Create NDEF record with WebRTC offer
      const offerRecord = Ndef.textRecord(offerData, 'en', 'webrtc-offer');
      const bytes = Ndef.encodeMessage([offerRecord]);

      // Start NFC writing session
      await NfcManager.requestTechnology(NfcTech.Ndef);
      
      // Write the offer to NFC tag
      await (NfcManager as any).writeNdefMessage(bytes);
      
      console.log('WebRTC offer written to NFC tag');
      Vibration.vibrate([100, 50, 100]);
      
      return true;
      
    } catch (error) {
      console.error('NFC write error:', error);
      throw error;
    } finally {
      setIsWriting(false);
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch (e) {
        console.warn('Error canceling NFC request:', e);
      }
    }
  }, [supportsNFCP2P]);

  // Write NFC tag with WebRTC answer (Android receiver)
  const writeAnswerToNFCTag = useCallback(async (answerData: any) => {
    try {
      if (!supportsNFCP2P()) {
        throw new Error('NFC P2P not supported on this device');
      }

      setIsWriting(true);
      
      // Create NDEF record with WebRTC answer
      const answerRecord = Ndef.textRecord(answerData, 'en', 'webrtc-answer');
      const bytes = Ndef.encodeMessage([answerRecord]);

      // Start NFC writing session
      await NfcManager.requestTechnology(NfcTech.Ndef);
      
      // Write the answer to NFC tag
      await (NfcManager as any).writeNdefMessage(bytes);
      
      console.log('WebRTC answer written to NFC tag');
      Vibration.vibrate([100, 50, 100]);
      
      return true;
      
    } catch (error) {
      console.error('NFC write answer error:', error);
      throw error;
    } finally {
      setIsWriting(false);
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch (e) {
        console.warn('Error canceling NFC request:', e);
      }
    }
  }, [supportsNFCP2P]);

  // Read NFC tag for WebRTC offer/answer (Android receiver)
  const readNFCTag = useCallback(async () => {
    try {
      if (!supportsNFCP2P()) {
        throw new Error('NFC P2P not supported on this device');
      }

      setIsScanning(true);
      
      // Start NFC reading session
      await NfcManager.requestTechnology(NfcTech.Ndef);
      
      // Set up tag discovery
      const tag = await NfcManager.getTag();
      
      if (tag && tag.ndefMessage) {
        const ndefRecords = tag.ndefMessage;
        
        for (let record of ndefRecords) {
          if (record.type && record.payload) {
            // Decode the NDEF record
            const text = Ndef.text.decodePayload(record.payload as any);
            
            if (text.includes('webrtc-offer')) {
              // Found WebRTC offer data
              const offerData = text.replace('webrtc-offer:', '').trim();
              
              // Provide haptic feedback
              Vibration.vibrate([100, 50, 100]);
              
              setNfcData(offerData);
              return { type: 'offer', data: offerData };
            } else if (text.includes('webrtc-answer')) {
              // Found WebRTC answer data
              const answerData = text.replace('webrtc-answer:', '').trim();
              
              // Provide haptic feedback
              Vibration.vibrate([100, 50, 100]);
              
              setNfcData(answerData);
              return { type: 'answer', data: answerData };
            }
          }
        }
      }
      
      return null;
      
    } catch (error) {
      console.error('NFC read error:', error);
      throw error;
    } finally {
      setIsScanning(false);
      try {
        await NfcManager.cancelTechnologyRequest();
      } catch (e) {
        console.warn('Error canceling NFC request:', e);
      }
    }
  }, [supportsNFCP2P]);

  // Start continuous NFC scanning (Android receiver mode)
  const startNFCScanning = useCallback(async (onTagDiscovered: (result: { type: string, data: string }) => void) => {
    try {
      if (!supportsNFCP2P()) {
        throw new Error('NFC P2P not supported on this device');
      }

      setIsScanning(true);
      
      // Register for tag discovery events
      const unsubscribe = NfcManager.setEventListener(NfcEvents.DiscoverTag, (tag: any) => {
        try {
          if (tag && tag.ndefMessage) {
            const ndefRecords = tag.ndefMessage;
            
            for (let record of ndefRecords) {
              if (record.type && record.payload) {
                const text = Ndef.text.decodePayload(record.payload as any);
                
                if (text.includes('webrtc-offer')) {
                  const offerData = text.replace('webrtc-offer:', '').trim();
                  
                  // Provide haptic feedback
                  Vibration.vibrate([100, 50, 100]);
                  
                  setNfcData(offerData);
                  onTagDiscovered({ type: 'offer', data: offerData });
                  return;
                } else if (text.includes('webrtc-answer')) {
                  const answerData = text.replace('webrtc-answer:', '').trim();
                  
                  // Provide haptic feedback
                  Vibration.vibrate([100, 50, 100]);
                  
                  setNfcData(answerData);
                  onTagDiscovered({ type: 'answer', data: answerData });
                  return;
                }
              }
            }
          }
        } catch (error) {
          console.error('Error processing NFC tag:', error);
        }
      });
      
      // Start discovery
      await NfcManager.registerTagEvent();
      
      return unsubscribe;
      
    } catch (error) {
      console.error('Error starting NFC scanning:', error);
      setIsScanning(false);
      throw error;
    }
  }, [supportsNFCP2P]);

  // Stop NFC scanning
  const stopNFCScanning = useCallback(async () => {
    try {
      setIsScanning(false);
      await NfcManager.unregisterTagEvent();
      NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
    } catch (error) {
      console.error('Error stopping NFC scanning:', error);
    }
  }, []);

  // Simulate NFC tap for demo purposes (when real NFC isn't available)
  const simulateNFCTap = useCallback(async (offerData: string) => {
    try {
      // Simulate the tap experience with vibration
      Vibration.vibrate([100, 50, 100]);
      
      // Simulate slight delay as if reading NFC
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setNfcData(offerData);
      return offerData;
    } catch (error) {
      console.error('Error simulating NFC tap:', error);
      throw error;
    }
  }, []);

  // Check NFC availability and show appropriate message
  const checkNFCAvailability = useCallback(async () => {
    const { supported, enabled } = await initializeNFC();
    
    if (!supported) {
      Alert.alert(
        'NFC Not Supported',
        'This device does not support NFC. You can still use QR codes to connect.',
        [{ text: 'OK' }]
      );
      return { available: false, reason: 'not_supported' };
    }
    
    if (!enabled) {
      Alert.alert(
        'NFC Disabled',
        'Please enable NFC in your device settings to use tap-to-connect feature.',
        [
          { text: 'Cancel' },
          { 
            text: 'Settings', 
            onPress: () => NfcManager.goToNfcSetting() 
          }
        ]
      );
      return { available: false, reason: 'disabled' };
    }
    
    return { available: true };
  }, [initializeNFC]);

  // Cleanup NFC on unmount
  useEffect(() => {
    return () => {
      stopNFCScanning();
    };
  }, [stopNFCScanning]);

  return {
    // State
    isNFCSupported,
    isNFCEnabled,
    isScanning,
    isWriting,
    nfcData,
    pendingAnswer,
    
    // Methods
    initializeNFC,
    supportsNFCP2P,
    writeNFCTag,
    writeAnswerToNFCTag,
    readNFCTag,
    startNFCScanning,
    stopNFCScanning,
    simulateNFCTap,
    checkNFCAvailability,
    setPendingAnswer,
  };
};

export default useNFC;