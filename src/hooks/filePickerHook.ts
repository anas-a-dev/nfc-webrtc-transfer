// hooks/useFilePicker.js
import { useState, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';

const useFilePicker = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isPickingFile, setIsPickingFile] = useState(false);

  // Request permissions
  const requestPermissions = useCallback(async (type = 'photo') => {
    try {
      let permission;
      
      if (Platform.OS === 'ios') {
        permission = type === 'camera' 
          ? PERMISSIONS.IOS.CAMERA 
          : PERMISSIONS.IOS.PHOTO_LIBRARY;
      } else {
        permission = type === 'camera'
          ? PERMISSIONS.ANDROID.CAMERA
          : Number(Platform.Version) >= 33
          ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
          : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
      }
      
      const result = await request(permission);
      
      if (result !== RESULTS.GRANTED) {
        Alert.alert(
          'Permission Required',
          `Please grant ${type} permission to select files.`,
          [{ text: 'OK' }]
        );
        return false;
      }
      
      return true;
      
    } catch (error) {
      console.error('Permission request error:', error);
      return false;
    }
  }, []);

  // Pick image from gallery
  const pickImageFromLibrary = useCallback(async () => {
    try {
      const hasPermission = await requestPermissions('photo');
      if (!hasPermission) return null;

      setIsPickingFile(true);

      const options: any = {
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
        includeBase64: false,
      };

      const result: any = await new Promise((resolve) => {
        launchImageLibrary(options, resolve);
      });

      if (result.didCancel || result.errorCode) {
        return null;
      }

      const asset = result.assets[0];
      const fileInfo: any = {
        uri: asset.uri,
        name: asset.fileName || `myDog_${Date.now()}.jpg`, // Default name as per requirements
        size: asset.fileSize,
        type: asset.type || 'image/jpeg',
        width: asset.width,
        height: asset.height,
      };

      setSelectedFile(fileInfo);
      return fileInfo;

    } catch (error) {
      console.error('Error picking image from library:', error);
      Alert.alert('Error', 'Failed to pick image from library');
      return null;
    } finally {
      setIsPickingFile(false);
    }
  }, [requestPermissions]);

  // Take photo with camera
  const takePhotoWithCamera = useCallback(async () => {
    try {
      const hasPermission = await requestPermissions('camera');
      if (!hasPermission) return null;

      setIsPickingFile(true);

      const options: any = {
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: false,
      };

      const result: any = await new Promise((resolve) => {
        launchCamera(options, resolve);
      });

      if (result.didCancel || result.errorCode) {
        return null;
      }

      const asset = result.assets[0];
      const fileInfo: any = {
        uri: asset.uri,
        name: asset.fileName || `myDog_${Date.now()}.jpg`, // Default name as per requirements
        size: asset.fileSize,
        type: asset.type || 'image/jpeg',
        width: asset.width,
        height: asset.height,
      };

      setSelectedFile(fileInfo);
      return fileInfo;

    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
      return null;
    } finally {
      setIsPickingFile(false);
    }
  }, [requestPermissions]);

  // Pick any document
  const pickDocument = useCallback(async () => {
    try {
      setIsPickingFile(true);

      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
        allowMultiSelection: false,
      });

      const document = result[0];
      const fileInfo:any = {
        uri: document.uri,
        name: document.name,
        size: document.size,
        type: document.type,
      };

      setSelectedFile(fileInfo);
      return fileInfo;

    } catch (error) {
      if (DocumentPicker.isCancel(error)) {
        console.log('Document picker cancelled');
        return null;
      }
      
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
      return null;
    } finally {
      setIsPickingFile(false);
    }
  }, []);

  // Show file picker options
  const showFilePickerOptions = useCallback(() => {
    Alert.alert(
      'Select File',
      'Choose how you want to select a file',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Photo Library', onPress: pickImageFromLibrary },
        { text: 'Camera', onPress: takePhotoWithCamera },
        { text: 'Documents', onPress: pickDocument },
      ],
      { cancelable: true }
    );
  }, [pickImageFromLibrary, takePhotoWithCamera, pickDocument]);

  // Get file info
  const getFileInfo = useCallback(async (fileUri:any) => {
    try {
      const stat = await RNFS.stat(fileUri);
      return {
        size: stat.size,
        isFile: stat.isFile(),
        isDirectory: stat.isDirectory(),
        modificationTime: stat.mtime,
        path: stat.path,
      };
    } catch (error) {
      console.error('Error getting file info:', error);
      return null;
    }
  }, []);

  // Format file size
  const formatFileSize = useCallback((bytes:any) => {
    if (!bytes) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }, []);

  // Get file extension
  const getFileExtension = useCallback((filename:any) => {
    if (!filename) return '';
    return filename.split('.').pop()?.toLowerCase() || '';
  }, []);

  // Check if file is image
  const isImageFile = useCallback((mimeType:any) => {
    return mimeType && mimeType.startsWith('image/');
  }, []);

  // Check if file is video
  const isVideoFile = useCallback((mimeType:any) => {
    return mimeType && mimeType.startsWith('video/');
  }, []);

  // Validate file size
  const validateFileSize = useCallback((fileSize:any, maxSizeMB = 100) => {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return fileSize <= maxSizeBytes;
  }, []);

  // Clear selected file
  const clearSelectedFile = useCallback(() => {
    setSelectedFile(null);
  }, []);

  // Copy file to app directory for sharing
  const copyFileForSharing = useCallback(async (fileUri:any, fileName:any) => {
    try {
      const destPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      await RNFS.copyFile(fileUri, destPath);
      return destPath;
    } catch (error) {
      console.error('Error copying file for sharing:', error);
      throw error;
    }
  }, []);

  return {
    // State
    selectedFile,
    isPickingFile,
    
    // Methods
    pickImageFromLibrary,
    takePhotoWithCamera,
    pickDocument,
    showFilePickerOptions,
    getFileInfo,
    formatFileSize,
    getFileExtension,
    isImageFile,
    isVideoFile,
    validateFileSize,
    clearSelectedFile,
    copyFileForSharing,
  };
};

export default useFilePicker;