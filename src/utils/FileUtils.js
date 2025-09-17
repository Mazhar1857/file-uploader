import { PermissionsAndroid, Platform, Alert } from 'react-native';

export const requestPermissions = async () => {
  if (Platform.OS === 'android') {
    try {
      const permissions = [
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.CAMERA,
      ];

      const grants = await PermissionsAndroid.requestMultiple(permissions);

      const hasStoragePermission =
        grants[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED ||
        grants[PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES] === PermissionsAndroid.RESULTS.GRANTED;

      return hasStoragePermission;
    } catch (err) {
      return false;
    }
  }
  return true;
};

export const getFileTypeFromUri = (uri) => {
  if (!uri) return 'document';

  const lowerUri = uri.toLowerCase();
  if (lowerUri.includes('image') || lowerUri.match(/\.(jpg|jpeg|png|gif|bmp|webp)$/)) {
    return 'image';
  }
  if (lowerUri.includes('video') || lowerUri.match(/\.(mp4|avi|mov|mkv|wmv|flv)$/)) {
    return 'video';
  }
  if (lowerUri.includes('audio') || lowerUri.match(/\.(mp3|wav|flac|aac|m4a)$/)) {
    return 'audio';
  }
  return 'document';
};

export const getMimeTypeFromUri = (uri) => {
  if (!uri) return '*/*';

  const lowerUri = uri.toLowerCase();
  if (lowerUri.includes('image') || lowerUri.match(/\.(jpg|jpeg|png|gif|bmp|webp)$/)) {
    return 'image/*';
  }
  if (lowerUri.includes('video') || lowerUri.match(/\.(mp4|avi|mov|mkv|wmv|flv)$/)) {
    return 'video/*';
  }
  if (lowerUri.includes('audio') || lowerUri.match(/\.(mp3|wav|flac|aac|m4a)$/)) {
    return 'audio/*';
  }
  return '*/*';
};


export const getFileIcon = (fileType) => {
  switch (fileType) {
    case 'image':
      return '🖼️';
    case 'video':
      return '🎥';
    case 'audio':
      return '🎵';
    default:
      return '📄';
  }
};