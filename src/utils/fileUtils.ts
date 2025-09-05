// utils/fileUtils.ts
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

export interface FileInfo {
  name: string;
  path: string;
  size: number;
  type: string;
  status: 'saving' | 'saved' | 'error';
}

export class FileManager {
  // Save received file to device storage
  static async saveReceivedFile(
    base64Data: string, 
    fileName: string, 
    mimeType: string
  ): Promise<FileInfo> {
    try {
      // Create unique filename if needed
      const timestamp = Date.now();
      const fileExtension = this.getFileExtension(fileName) || this.getExtensionFromMimeType(mimeType);
      const uniqueFileName = `${fileName.replace(/\.[^/.]+$/, '')}_${timestamp}.${fileExtension}`;
      
      // Determine save path based on platform
      const savePath = Platform.OS === 'ios' 
        ? `${RNFS.DocumentDirectoryPath}/${uniqueFileName}`
        : `${RNFS.DocumentDirectoryPath}/${uniqueFileName}`;
      
      // Write file to storage
      await RNFS.writeFile(savePath, base64Data, 'base64');
      
      // Get file stats
      const stats = await RNFS.stat(savePath);
      
      console.log(`File saved successfully: ${savePath}`);
      
      return {
        name: uniqueFileName,
        path: savePath,
        size: stats.size,
        type: mimeType,
        status: 'saved'
      };
      
    } catch (error:any) {
      console.error('Error saving file:', error);
      throw new Error(`Failed to save file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get file extension from filename
  static getFileExtension(fileName: string): string {
    if (!fileName) return '';
    return fileName.split('.').pop()?.toLowerCase() || '';
  }

  // Get file extension from MIME type
  static getExtensionFromMimeType(mimeType: string): string {
    const mimeToExt: { [key: string]: string } = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/quicktime': 'mov',
      'application/pdf': 'pdf',
      'text/plain': 'txt',
      'application/zip': 'zip',
    };
    
    return mimeToExt[mimeType] || 'bin';
  }

  // Format file size for display
  static formatFileSize(bytes: number): string {
    if (!bytes) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }

  // Check if file exists
  static async fileExists(filePath: string): Promise<boolean> {
    try {
      return await RNFS.exists(filePath);
    } catch (error) {
      console.error('Error checking file existence:', error);
      return false;
    }
  }

  // Delete file
  static async deleteFile(filePath: string): Promise<boolean> {
    try {
      if (await this.fileExists(filePath)) {
        await RNFS.unlink(filePath);
        console.log(`File deleted: ${filePath}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }

  // Get list of received files
  static async getReceivedFiles(): Promise<FileInfo[]> {
    try {
      const files = await RNFS.readDir(RNFS.DocumentDirectoryPath);
      const receivedFiles: FileInfo[] = [];
      
      for (const file of files) {
        if (file.isFile()) {
          receivedFiles.push({
            name: file.name,
            path: file.path,
            size: file.size,
            type: this.getMimeTypeFromExtension(file.name),
            status: 'saved'
          });
        }
      }
      
      return receivedFiles.sort((a, b) => b.path.localeCompare(a.path)); // Sort by newest first
    } catch (error) {
      console.error('Error getting received files:', error);
      return [];
    }
  }

  // Get MIME type from file extension
  static getMimeTypeFromExtension(fileName: string): string {
    const ext = this.getFileExtension(fileName).toLowerCase();
    const extToMime: { [key: string]: string } = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'mp4': 'video/mp4',
      'mov': 'video/quicktime',
      'pdf': 'application/pdf',
      'txt': 'text/plain',
      'zip': 'application/zip',
    };
    
    return extToMime[ext] || 'application/octet-stream';
  }

  // Validate file size
  static validateFileSize(fileSize: number, maxSizeMB: number = 100): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return fileSize <= maxSizeBytes;
  }

  // Get file info from URI
  static async getFileInfo(fileUri: string): Promise<FileInfo | null> {
    try {
      const stats = await RNFS.stat(fileUri);
      const fileName = fileUri.split('/').pop() || 'unknown';
      
      return {
        name: fileName,
        path: fileUri,
        size: stats.size,
        type: this.getMimeTypeFromExtension(fileName),
        status: 'saved'
      };
    } catch (error) {
      console.error('Error getting file info:', error);
      return null;
    }
  }
}

export default FileManager;
