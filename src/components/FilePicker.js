import React from 'react';
import { Alert, NativeModules } from 'react-native';
import { requestPermissions, getFileTypeFromUri, getMimeTypeFromUri } from '../utils/FileUtils';

const { GalleryPicker } = NativeModules;

export const useFilePicker = (setFiles) => {
  const pickFile = async () => {
    if (!GalleryPicker) {
      Alert.alert(
        'Native Module Error',
        'Gallery picker is not available. Please ensure the app is properly built and the native module is linked.',
        [{ text: 'OK' }]
      );
      return;
    }

    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert('Permission Required', 'Please grant storage permission to access your gallery.');
      return;
    }

    try {
      const fileInfo = await GalleryPicker.openPhoneGallery();

      let uri, fileName, fileSize;
      if (typeof fileInfo === 'string') {
        uri = fileInfo;
        fileName = `file_${Date.now()}`;
        fileSize = 0;
      } else if (fileInfo && fileInfo.uri) {
        uri = fileInfo.uri;
        fileName = fileInfo.originalFileName || fileInfo.fileName || `file_${Date.now()}`;
        fileSize = fileInfo.size || 0;
      } else {
        Alert.alert('No Files', 'No file was selected from the gallery.');
        return;
      }

      if (uri && uri.trim() !== '') {
        const fileType = getFileTypeFromUri(uri);
        const newFile = {
          id: Date.now(),
          name: fileName,
          type: fileType,
          uri: uri,
          size: fileSize,
          mimeType: getMimeTypeFromUri(uri),
          realPath: uri,
        };

        setFiles(prevFiles => [...prevFiles, newFile]);
        Alert.alert('Success', `Added file: ${fileName}`);
      } else {
        Alert.alert('No Files', 'No file was selected from the gallery.');
      }
    } catch (error) {
      const errorMessage = error.message || error.toString();
      Alert.alert('Error', 'Failed to access gallery: ' + errorMessage);
    }
  };


  return {
    pickFile,
  };
};