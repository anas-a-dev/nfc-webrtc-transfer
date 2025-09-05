// components/FilePreview.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';

const FilePreview = ({ file, onSend, onRemove }:any) => {
  if (!file) return null;

  const formatFileSize = (bytes:any) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getFileIcon = (mimeType:any) => {
    if (mimeType?.startsWith('image/')) return '🖼️';
    if (mimeType?.startsWith('video/')) return '🎥';
    if (mimeType?.startsWith('audio/')) return '🎵';
    if (mimeType?.includes('pdf')) return '📄';
    if (mimeType?.includes('document') || mimeType?.includes('word')) return '📝';
    if (mimeType?.includes('spreadsheet') || mimeType?.includes('excel')) return '📊';
    return '📁';
  };

  const isImage = file.type?.startsWith('image/');

  const handleSendPress = () => {
    Alert.alert(
      'Send File',
      `Send "${file.name}" (${formatFileSize(file.size)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send', onPress: onSend },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.fileInfo}>
        <View style={styles.filePreview}>
          {isImage && file.uri ? (
            <Image source={{ uri: file.uri }} style={styles.thumbnail} />
          ) : (
            <View style={styles.iconContainer}>
              <Text style={styles.fileIcon}>{getFileIcon(file.type)}</Text>
            </View>
          )}
        </View>
        
        <View style={styles.fileDetails}>
          <Text style={styles.fileName} numberOfLines={2}>
            {file.name}
          </Text>
          <Text style={styles.fileSize}>
            {formatFileSize(file.size)}
          </Text>
          <Text style={styles.fileType}>
            {file.type || 'Unknown type'}
          </Text>
          
          {isImage && file.width && file.height && (
            <Text style={styles.fileDimensions}>
              {file.width} × {file.height}
            </Text>
          )}
        </View>
      </View>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.sendButton]} 
          onPress={handleSendPress}
        >
          <Text style={styles.buttonText}>📤 Send</Text>
        </TouchableOpacity>
        
        {onRemove && (
          <TouchableOpacity 
            style={[styles.button, styles.removeButton]} 
            onPress={onRemove}
          >
            <Text style={styles.buttonText}>🗑️ Remove</Text>
          </TouchableOpacity>
        )}
      </View>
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
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  filePreview: {
    marginRight: 15,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileIcon: {
    fontSize: 32,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  fileType: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 2,
  },
  fileDimensions: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  sendButton: {
    backgroundColor: '#4CAF50',
  },
  removeButton: {
    backgroundColor: '#F44336',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default FilePreview;