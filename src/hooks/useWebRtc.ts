// hooks/useWebRTC.js
import { useState, useRef, useCallback, RefObject } from 'react';
import {
  RTCPeerConnection,
  RTCSessionDescription,
} from 'react-native-webrtc';

const useWebRTC = () => {
  const [connectionState, setConnectionState] = useState('disconnected');
  const [transferProgress, setTransferProgress] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  
  const peerConnectionRef: RefObject<RTCPeerConnection | any> = useRef(null);
  const dataChannelRef:any = useRef(null);
  const isInitiatorRef = useRef(false);
  
  // File transfer state
  const fileBufferRef:any = useRef([]);
  const receivedSizeRef = useRef(0);
  const totalSizeRef = useRef(0);
  const fileNameRef = useRef('');
  const fileTypeRef = useRef('');
  
  // STUN servers for NAT traversal
  const pcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  // Initialize WebRTC connection
  const initializePeerConnection = useCallback(async () => {
    try {
      peerConnectionRef.current = new RTCPeerConnection(pcConfig);
      
      // Handle ICE candidates
      peerConnectionRef.current.onicecandidate = (event: any) => {
        if (event.candidate) {
          console.log('ICE candidate:', event.candidate);
        }
      };
      
      // Handle connection state changes
      peerConnectionRef.current.onconnectionstatechange = () => {
        if (!peerConnectionRef.current) return;
        const state = peerConnectionRef.current.connectionState;
        console.log('Connection state:', state);
        setConnectionState(state);
        setIsConnected(state === 'connected');
      };
      
      // Handle data channel from remote peer
      peerConnectionRef.current.ondatachannel = (event: any) => {
        const channel = event.channel;
        setupDataChannel(channel);
      };
      
      return true;
    } catch (error) {
      console.error('Error initializing peer connection:', error);
      return false;
    }
  }, []);

  // Setup data channel event handlers
  const setupDataChannel = useCallback((channel: any) => {
    dataChannelRef.current = channel;
    
    channel.onopen = () => {
      console.log('Data channel opened');
      setConnectionState('connected');
      setIsConnected(true);
    };
    
    channel.onclose = () => {
      console.log('Data channel closed');
      setConnectionState('disconnected');
      setIsConnected(false);
    };
    
    channel.onerror = (error: any) => {
      console.error('Data channel error:', error);
    };
    
    channel.onmessage = (event: any) => {
      handleDataChannelMessage(event.data);
    };
  }, []);

  // Handle incoming data channel messages
  const handleDataChannelMessage = useCallback((data: any) => {
    try {
      const message = JSON.parse(data);
      
      if (message.type === 'fileInfo') {
        // File metadata
        fileNameRef.current = message.name;
        fileTypeRef.current = message.type;
        totalSizeRef.current = message.size;
        receivedSizeRef.current = 0;
        fileBufferRef.current = [];
        setTransferProgress(0);
        
        console.log(`Receiving file: ${fileNameRef.current} (${totalSizeRef.current} bytes)`);
        
        // Send acknowledgment
        sendMessage({ type: 'ack', message: 'Ready to receive' });
        
      } else if (message.type === 'fileChunk') {
        // File data chunk - store as base64 string
        fileBufferRef.current.push(message.data);
        receivedSizeRef.current += message.data.length;
        
        // Report progress
        const progress = (receivedSizeRef.current / totalSizeRef.current) * 100;
        setTransferProgress(Math.round(progress));
        
        // Send progress acknowledgment
        sendMessage({ 
          type: 'progress', 
          received: receivedSizeRef.current, 
          total: totalSizeRef.current 
        });
        
        // Check if file transfer is complete
        if (receivedSizeRef.current >= totalSizeRef.current) {
          handleFileTransferComplete();
        }
        
      } else if (message.type === 'progress') {
        // Progress update from receiver
        const progress = (message.received / message.total) * 100;
        setTransferProgress(Math.round(progress));
        
      } else if (message.type === 'fileComplete') {
        console.log('File transfer completed successfully');
        setTransferProgress(100);
        
      } else if (message.type === 'ack') {
        console.log('Received acknowledgment:', message.message);
      }
      
    } catch (error) {
      console.error('Error parsing data channel message:', error);
    }
  }, []);

  // Handle completed file transfer
  const handleFileTransferComplete = useCallback(async () => {
    try {
      // Combine all base64 chunks into single string
      const completeBase64Data = fileBufferRef.current.join('');
      
      // Save file using FileManager utility
      const FileManager = require('../utils/fileUtils').default;
      const fileInfo = await FileManager.saveReceivedFile(
        completeBase64Data,
        fileNameRef.current,
        fileTypeRef.current
      );
      
      console.log(`File saved: ${fileInfo.path}`);
      setTransferProgress(100);
      
      // Send completion acknowledgment
      sendMessage({ type: 'fileComplete', message: 'File received successfully' });
      
      // Reset state
      fileBufferRef.current = [];
      receivedSizeRef.current = 0;
      totalSizeRef.current = 0;
      
      // Return file info for UI update
      return fileInfo;
      
    } catch (error) {
      console.error('Error handling file transfer completion:', error);
      throw error;
    }
  }, []);

  // Send message through data channel
  const sendMessage = useCallback((message: any) => {
    if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
      dataChannelRef.current.send(JSON.stringify(message));
    } else {
      console.warn('Data channel not ready for sending');
    }
  }, []);

  // Create offer (Sender/Initiator)
  const createOffer = useCallback(async () => {
    try {
      isInitiatorRef.current = true;
      await initializePeerConnection();
      
      // Create data channel
      dataChannelRef.current = peerConnectionRef.current.createDataChannel('fileTransfer', {
        ordered: true,
      });
      
      setupDataChannel(dataChannelRef.current);
      
      // Create offer
      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);
      
      return JSON.stringify(offer);
    } catch (error) {
      console.error('Error creating offer:', error);
      throw error;
    }
  }, [initializePeerConnection, setupDataChannel]);

  // Handle offer and create answer (Receiver)
  const handleOfferAndCreateAnswer = useCallback(async (offerString: any) => {
    try {
      isInitiatorRef.current = false;
      await initializePeerConnection();
      
      const offer = JSON.parse(offerString);
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer));
      
      // Create answer
      const answer = await peerConnectionRef.current.createAnswer();
      await peerConnectionRef.current.setLocalDescription(answer);
      
      return JSON.stringify(answer);
    } catch (error) {
      console.error('Error handling offer:', error);
      throw error;
    }
  }, [initializePeerConnection]);

  // Handle answer (Initiator receives this)
  const handleAnswer = useCallback(async (answerString: any) => {
    try {
      const answer = JSON.parse(answerString);
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error('Error handling answer:', error);
      throw error;
    }
  }, []);

  // Send file through WebRTC data channel
  const sendFile = useCallback(async (fileUri: any, fileName: any, fileSize: any, mimeType: any) => {
    try {
      if (!dataChannelRef.current || dataChannelRef.current.readyState !== 'open') {
        throw new Error('Data channel not ready');
      }
      
      // Read file data using react-native-fs
      const RNFS = require('react-native-fs');
      const base64Data = await RNFS.readFile(fileUri, 'base64');
      
      // Send file metadata first
      sendMessage({
        // type: 'fileInfo',
        name: fileName,
        size: fileSize,
        type: mimeType
      });
      
      // Send file in chunks (16KB chunks as per requirements)
      const chunkSize = 16000; // 16KB chunks
      let offset = 0;
      setTransferProgress(0);
      
      const sendNextChunk = () => {
        if (offset >= base64Data.length) {
          console.log('File transfer completed');
          sendMessage({ type: 'fileComplete', message: 'File transfer completed' });
          return;
        }
        
        const chunk = base64Data.slice(offset, offset + chunkSize);
        
        sendMessage({
          type: 'fileChunk',
          data: chunk,
          offset: offset,
          total: base64Data.length
        });
        
        offset += chunkSize;
        const progress = Math.min((offset / base64Data.length) * 100, 100);
        setTransferProgress(Math.round(progress));
        
        // Send next chunk after small delay to prevent overwhelming
        setTimeout(sendNextChunk, 10);
      };
      
      sendNextChunk();
      
    } catch (error) {
      console.error('Error sending file:', error);
      throw error;
    }
  }, [sendMessage]);

  // Close connection
  const closeConnection = useCallback(() => {
    if (dataChannelRef.current) {
      dataChannelRef.current.close();
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    
    setConnectionState('disconnected');
    setIsConnected(false);
    setTransferProgress(0);
    
    // Reset refs
    peerConnectionRef.current = null;
    dataChannelRef.current = null;
    fileBufferRef.current = [];
    receivedSizeRef.current = 0;
    totalSizeRef.current = 0;
  }, []);

  return {
    // State
    connectionState,
    transferProgress,
    isConnected,
    
    // Methods
    createOffer,
    handleOfferAndCreateAnswer,
    handleAnswer,
    sendFile,
    closeConnection,
  };
};

export default useWebRTC;