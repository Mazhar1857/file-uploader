import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  Modal,
  SafeAreaView,
} from 'react-native';
import { getFileIcon } from '../utils/FileUtils';
import { FileManagerStyles } from '../styles/FileManagerStyles';

export const FileListHeader = ({ onAddFiles }) => (
  <View style={FileManagerStyles.header}>
    <Text style={FileManagerStyles.title}>File Manager</Text>
    <TouchableOpacity style={FileManagerStyles.addFilesButton} onPress={onAddFiles}>
      <Text style={FileManagerStyles.uploadText}>+ Add Files</Text>
    </TouchableOpacity>
  </View>
);

export const EmptyFileList = () => (
  <View style={FileManagerStyles.emptyState}>
    <Text style={FileManagerStyles.emptyIcon}>📁</Text>
    <Text style={FileManagerStyles.emptyText}>No files added yet</Text>
    <Text style={FileManagerStyles.emptySubtext}>Tap "+ Add Files" to select files from your device</Text>
  </View>
);

export const FileItem = ({ item, uploadProgress, onOpenFile, onDeleteFile, onDownloadFile }) => {
  const progress = uploadProgress[item.id];

  return (
    <TouchableOpacity
      style={FileManagerStyles.fileItem}
      onPress={() => onOpenFile(item)}
      onLongPress={() => onDeleteFile(item.id)}>
      <View style={FileManagerStyles.filePreview}>
        {item.type === 'image' ? (
          <Image source={{ uri: item.uri }} style={FileManagerStyles.imagePreview} />
        ) : (
          <View style={FileManagerStyles.iconContainer}>
            <Text style={FileManagerStyles.fileIcon}>{getFileIcon(item.type)}</Text>
          </View>
        )}
        {progress && (progress.status === 'uploading' || progress.status === 'processing') && (
          <View style={FileManagerStyles.progressOverlay}>
            <View style={[FileManagerStyles.progressBar, { width: `${progress.percentage}%` }]} />
            <Text style={FileManagerStyles.progressText}>
              {progress.status === 'processing' ? 'Processing...' : `${progress.percentage}%`}
            </Text>
          </View>
        )}
        {progress && progress.status === 'completed' && (
          <View style={FileManagerStyles.completedOverlay}>
            <Text style={FileManagerStyles.completedText}>✓</Text>
          </View>
        )}
        {progress && progress.status === 'failed' && (
          <View style={FileManagerStyles.failedOverlay}>
            <Text style={FileManagerStyles.failedText}>✗</Text>
          </View>
        )}
      </View>
      <Text style={FileManagerStyles.fileName} numberOfLines={2}>
        {item.name}
      </Text>
      <TouchableOpacity
        style={FileManagerStyles.downloadButton}
        onPress={() => onDownloadFile(item)}>
        <Text style={FileManagerStyles.downloadText}>⬇️</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

export const UploadSection = ({ isUploading, onUploadAll }) => (
  <View style={FileManagerStyles.uploadSection}>
    <TouchableOpacity
      style={[FileManagerStyles.uploadAllButton, isUploading && FileManagerStyles.disabledButton]}
      onPress={onUploadAll}
      disabled={isUploading}>
      <Text style={FileManagerStyles.uploadAllText}>
        {isUploading ? 'Uploading...' : '⬆️ Upload Files'}
      </Text>
    </TouchableOpacity>
  </View>
);

export const MediaModal = ({
  modalVisible,
  selectedFile,
  onCloseModal,
  onDownloadFile
}) => (
  <Modal
    visible={modalVisible}
    transparent={true}
    animationType="slide"
    onRequestClose={onCloseModal}>
    <View style={FileManagerStyles.modalContainer}>
      <SafeAreaView style={FileManagerStyles.modalContent}>
        <TouchableOpacity
          style={FileManagerStyles.closeButton}
          onPress={onCloseModal}>
          <Text style={FileManagerStyles.closeText}>✕</Text>
        </TouchableOpacity>

        {selectedFile?.type === 'image' && (
          <Image
            source={{ uri: selectedFile.uri }}
            style={FileManagerStyles.fullImage}
            resizeMode="contain"
          />
        )}

        {selectedFile?.type === 'video' && (
          <View style={FileManagerStyles.videoContainer}>
            <View style={FileManagerStyles.videoPlaceholder}>
              <Text style={FileManagerStyles.videoIcon}>🎥</Text>
              <Text style={FileManagerStyles.videoTitle}>{selectedFile.name}</Text>
              <Text style={FileManagerStyles.videoSubtitle}>Video file</Text>
              <TouchableOpacity
                style={FileManagerStyles.playVideoButton}
                onPress={() => {
                  Alert.alert(
                    'Play Video',
                    'In a full implementation, this would play the video using the device\'s native video player.',
                    [
                      { text: 'Open in Browser', onPress: () => onDownloadFile(selectedFile) },
                      { text: 'OK', style: 'cancel' }
                    ]
                  );
                }}>
                <Text style={FileManagerStyles.playVideoText}>▶️ Play Video</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={FileManagerStyles.modalActions}>
          <TouchableOpacity
            style={FileManagerStyles.actionButton}
            onPress={() => {
              onDownloadFile(selectedFile);
              onCloseModal();
            }}>
            <Text style={FileManagerStyles.actionText}>Download</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  </Modal>
);
