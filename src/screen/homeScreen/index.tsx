// App.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Platform,
  StatusBar,
  Image,
  Vibration,
} from 'react-native';
import ConnectionStatus from '../../component/connectionStatus';
import QRCodeDisplay from '../../component/qrCodeDisplay';
import FilePreview from '../../component/filePreview';
import TransferProgress from '../../component/transferProgress';
import QRScanner from '../../component/qrCodeScanner';
import useWebRTC from '../../hooks/useWebRtc';
import useNFC from '../../hooks/ntcService';
import useQRCode from '../../hooks/qrCodeHookService';
import useFilePicker from '../../hooks/filePickerHook';


const HomeScreen = () => {
  // App state
  const [appState, setAppState] = useState('home'); // home, sender, receiver, connected, transferring
  const [deviceRole, setDeviceRole] = useState<any>(null); // sender, receiver
  const [connectedDevice, setConnectedDevice] = useState<any>(null);
  const [showQRScanner, setShowQRScanner] = useState<any>(false);
  const [showQRDisplay, setShowQRDisplay] = useState<any>(false);
  const [connectionMethod, setConnectionMethod] = useState<any>(null); // nfc, qr

  // Hooks
  const webrtc:any = useWebRTC();
  const nfc:any = useNFC();
  const qrCode:any = useQRCode();
  const filePicker:any = useFilePicker();

  // Initialize app
  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize NFC
      await nfc.initializeNFC();
      console.log('App initialized successfully');
    } catch (error) {
      console.error('App initialization error:', error);
    }
  };

  // Handle connection state changes
  useEffect(() => {
    if (webrtc.connectionState === 'connected') {
      setAppState('connected');
      Vibration.vibrate([100, 50, 100]);
    } else if (webrtc.connectionState === 'disconnected' && appState !== 'home') {
      handleDisconnect();
    }
  }, [webrtc.connectionState]);

  // Handle file transfer completion
  useEffect(() => {
    if (webrtc.transferProgress === 100 && deviceRole === 'receiver') {
      // Show notification for received file
      Alert.alert(
        '📂 File Received!',
        'File has been successfully received and saved to your device.',
        [{ text: 'OK' }]
      );
    }
  }, [webrtc.transferProgress, deviceRole]);

  // Start as sender
  const startAsSender = async () => {
    try {
      setDeviceRole('sender');
      setAppState('sender');
      
      if (nfc.supportsNFCP2P()) {
        // Android-to-Android: Show NFC tap option
        await handleNFCSenderMode();
      } else {
        // iOS or mixed: Show QR code
        await handleQRSenderMode();
      }
    } catch (error) {
      console.error('Error starting as sender:', error);
      Alert.alert('Error', 'Failed to start sender mode');
      resetToHome();
    }
  };

  // Start as receiver
  const startAsReceiver = async () => {
    try {
      setDeviceRole('receiver');
      setAppState('receiver');
      
      if (nfc.supportsNFCP2P()) {
        // Android: Show NFC waiting screen
        await handleNFCReceiverMode();
      } else {
        // iOS: Show QR scanner
        await handleQRReceiverMode();
      }
    } catch (error) {
      console.error('Error starting as receiver:', error);
      Alert.alert('Error', 'Failed to start receiver mode');
      resetToHome();
    }
  };

  // Handle NFC sender mode (Android)
  const handleNFCSenderMode = async () => {
    try {
      setConnectionMethod('nfc');
      
      // Create WebRTC offer
      const offer = await webrtc.createOffer();
      
      // Write offer to NFC tag
      await nfc.writeNFCTag(offer);
      
      console.log('WebRTC offer written to NFC tag - ready for tap');
      
    } catch (error) {
      console.error('NFC sender error:', error);
      throw error;
    }
  };

  // Handle NFC receiver mode (Android)
  const handleNFCReceiverMode = async () => {
    try {
      setConnectionMethod('nfc');
      
      // Start NFC scanning
      const unsubscribe = await nfc.startNFCScanning(async (result: { type: string, data: string }) => {
        try {
          if (result.type === 'offer') {
            // Handle received offer
            const answer = await webrtc.handleOfferAndCreateAnswer(result.data);
            
            // Write answer back to NFC tag
            await nfc.writeAnswerToNFCTag(answer);
            
            console.log('NFC offer received, answer written back to NFC tag');
            
            setConnectedDevice({ name: 'NFC Device', method: 'nfc' });
          } else if (result.type === 'answer') {
            // Handle received answer
            await webrtc.handleAnswer(result.data);
            
            console.log('NFC answer received, WebRTC connection established');
            
            setConnectedDevice({ name: 'NFC Device', method: 'nfc' });
          }
        } catch (error) {
          console.error('Error handling NFC data:', error);
        }
      });
      
      // Clean up on unmount
      return () => unsubscribe && unsubscribe();
      
    } catch (error) {
      console.error('NFC receiver error:', error);
      throw error;
    }
  };

  // Handle QR sender mode (iOS/mixed)
  const handleQRSenderMode = async () => {
    try {
      setConnectionMethod('qr');
      
      // Create WebRTC offer
      const offer = await webrtc.createOffer();
      
      // Generate QR code with offer
      const deviceName = qrCode.getDeviceName();
      await qrCode.generateQRCode(offer, deviceName);
      
      setShowQRDisplay(true);
      
    } catch (error) {
      console.error('QR sender error:', error);
      throw error;
    }
  };

  // Handle QR receiver mode (iOS/mixed)
  const handleQRReceiverMode = async () => {
    try {
      setConnectionMethod('qr');
      setShowQRScanner(true);
      
    } catch (error) {
      console.error('QR receiver error:', error);
      throw error;
    }
  };

  // Handle QR code scanned
  const handleQRCodeScanned = async (qrString:any) => {
    try {
      setShowQRScanner(false);
      
      const validation = qrCode.validateQRCode(qrString);
      if (!validation.valid) {
        Alert.alert('Invalid QR Code', validation.reason);
        return;
      }
      
      if (validation.type === 'webrtc-offer') {
        // Receiver scanned sender's QR code
        const qrPayload = qrCode.parseQRData(qrString);
        const answer = await webrtc.handleOfferAndCreateAnswer(qrPayload.offer);
        
        // Generate QR code with answer for sender to scan
        await qrCode.generateAnswerQRCode(answer, qrCode.getDeviceName());
        setShowQRDisplay(true);
        
        setConnectedDevice({ 
          name: qrPayload.deviceName, 
          method: 'qr',
          platform: qrPayload.platform 
        });
        
      } else if (validation.type === 'webrtc-answer') {
        // Sender scanned receiver's answer QR code
        const qrPayload = qrCode.parseAnswerQRData(qrString);
        await webrtc.handleAnswer(qrPayload.answer);
        
        setConnectedDevice({ 
          name: qrPayload.deviceName, 
          method: 'qr',
          platform: qrPayload.platform 
        });
      }
      
    } catch (error) {
      console.error('Error handling QR code:', error);
      Alert.alert('Error', 'Failed to process QR code');
    }
  };

  // Send file
  const handleSendFile = async () => {
    try {
      if (!filePicker.selectedFile) {
        Alert.alert('No File Selected', 'Please select a file first');
        return;
      }
      
      if (!webrtc.isConnected) {
        Alert.alert('Not Connected', 'Please connect to a device first');
        return;
      }
      
      setAppState('transferring');
      
      const { uri, name, size, type } = filePicker.selectedFile;
      await webrtc.sendFile(uri, name, size, type);
      
    } catch (error) {
      console.error('Error sending file:', error);
      Alert.alert('Transfer Failed', 'Failed to send file');
      setAppState('connected');
    }
  };

  // Handle disconnect
  const handleDisconnect = () => {
    webrtc.closeConnection();
    nfc.stopNFCScanning();
    qrCode.clearQRCode();
    filePicker.clearSelectedFile();
    setConnectedDevice(null);
    setShowQRScanner(false);
    setShowQRDisplay(false);
    resetToHome();
  };

  // Reset to home state
  const resetToHome = () => {
    setAppState('home');
    setDeviceRole(null);
    setConnectionMethod(null);
  };

  // Render home screen
  const renderHomeScreen = () => (
    <View style={styles.container}>
      <Text style={styles.title}>NFC File Transfer</Text>
      <Text style={styles.subtitle}>
        {nfc.supportsNFCP2P() ? 'Tap phones to connect' : 'Scan QR codes to connect'}
      </Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.senderButton]} 
          onPress={startAsSender}
        >
          <Text style={styles.buttonText}>Send File</Text>
          <Text style={styles.buttonSubtext}>Share a file with another device</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.receiverButton]} 
          onPress={startAsReceiver}
        >
          <Text style={styles.buttonText}>Receive File</Text>
          <Text style={styles.buttonSubtext}>Wait for incoming file</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          NFC Support: {nfc.isNFCSupported ? '✅' : '❌'}
        </Text>
        <Text style={styles.infoText}>
          Platform: {Platform.OS.toUpperCase()}
        </Text>
      </View>
    </View>
  );

  // Render sender screen
  const renderSenderScreen = () => (
    <View style={styles.container}>
      <ConnectionStatus 
        state={webrtc.connectionState}
        connectedDevice={connectedDevice}
        connectionMethod={connectionMethod}
      />
      
      {!webrtc.isConnected && connectionMethod === 'nfc' && deviceRole === 'sender' && (
        <View style={styles.nfcContainer}>
          <Text style={styles.title}>📱 Tap to Connect</Text>
          <Text style={styles.subtitle}>Hold your phone against the receiving device</Text>
          <View style={styles.nfcIndicator}>
            <Text style={styles.nfcIcon}>📱</Text>
          </View>
          <Text style={styles.nfcStatus}>
            {nfc.isWriting ? 'Writing to NFC...' : 'Ready for NFC tap'}
          </Text>
        </View>
      )}

      {!webrtc.isConnected && connectionMethod === 'nfc' && deviceRole === 'receiver' && (
        <View style={styles.nfcContainer}>
          <Text style={styles.title}>📱 Waiting for Tap</Text>
          <Text style={styles.subtitle}>Ready to receive connection via NFC</Text>
          <View style={styles.nfcIndicator}>
            <Text style={styles.nfcIcon}>📱</Text>
          </View>
          <Text style={styles.nfcStatus}>
            {nfc.isScanning ? 'Scanning for NFC...' : 'Ready to receive'}
          </Text>
        </View>
      )}
      
      {!webrtc.isConnected && showQRDisplay && (
        <QRCodeDisplay 
          qrData={qrCode.qrData}
          title="Scan this QR code"
          subtitle="Show this to the receiving device"
        />
      )}
      
      {webrtc.isConnected && (
        <View style={styles.connectedContainer}>
          <TouchableOpacity 
            style={styles.filePickerButton}
            onPress={filePicker.showFilePickerOptions}
          >
            <Text style={styles.buttonText}>Select File</Text>
          </TouchableOpacity>
          
          {filePicker.selectedFile && (
            <FilePreview 
              file={filePicker.selectedFile}
              onSend={handleSendFile}
            />
          )}
          
          {webrtc.transferProgress > 0 && (
            <TransferProgress progress={webrtc.transferProgress} />
          )}
        </View>
      )}
      
      <TouchableOpacity style={styles.backButton} onPress={handleDisconnect}>
        <Text style={styles.backButtonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  // Render receiver screen
  const renderReceiverScreen = () => (
    <View style={styles.container}>
      <ConnectionStatus 
        state={webrtc.connectionState}
        connectedDevice={connectedDevice}
        connectionMethod={connectionMethod}
      />
      
      
      {showQRScanner && (
        <QRScanner 
          onCodeScanned={handleQRCodeScanned}
          onClose={() => setShowQRScanner(false)}
        />
      )}
      
      {!webrtc.isConnected && showQRDisplay && (
        <QRCodeDisplay 
          qrData={qrCode.qrData}
          title="Show this QR code"
          subtitle="Let the sender scan this code"
        />
      )}
      
      {webrtc.isConnected && (
        <View style={styles.connectedContainer}>
          <Text style={styles.waitingText}>Ready to receive files</Text>
          
          {webrtc.transferProgress > 0 && (
            <TransferProgress progress={webrtc.transferProgress} />
          )}
        </View>
      )}
      
      <TouchableOpacity style={styles.backButton} onPress={handleDisconnect}>
        <Text style={styles.backButtonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  // Main render
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#2196F3" />
      
      {appState === 'home' && renderHomeScreen()}
      {(appState === 'sender' || appState === 'connected' || appState === 'transferring') && 
       deviceRole === 'sender' && renderSenderScreen()}
      {(appState === 'receiver' || appState === 'connected' || appState === 'transferring') && 
       deviceRole === 'receiver' && renderReceiverScreen()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#2196F3',
  },
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 40,
  },
  buttonContainer: {
    width: '100%',
    gap: 20,
  },
  button: {
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  senderButton: {
    backgroundColor: '#4CAF50',
  },
  receiverButton: {
    backgroundColor: '#FF9800',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  buttonSubtext: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 5,
  },
  infoContainer: {
    marginTop: 40,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    width: '100%',
  },
  infoText: {
    color: 'white',
    textAlign: 'center',
    marginBottom: 5,
  },
  nfcContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  nfcIndicator: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  nfcIcon: {
    fontSize: 48,
  },
  nfcStatus: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: 10,
  },
  connectedContainer: {
    width: '100%',
    alignItems: 'center',
  },
  filePickerButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  waitingText: {
    fontSize: 18,
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  backButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default HomeScreen;