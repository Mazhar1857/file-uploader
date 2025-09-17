import React, { useState } from 'react';
import {
  View,
  StatusBar,

  FlatList,
  Alert,
  SafeAreaView,
} from 'react-native';

import { useFilePicker } from './src/components/FilePicker';
import { useFileUploader } from './src/components/FileUploader';
import {
  FileListHeader,
  EmptyFileList,
  FileItem,
  UploadSection,
  MediaModal,
} from './src/components/FileManager';
import { ServerStatus } from './src/components/ServerStatus';
import { AppStyles } from './src/styles/AppStyles';

function App() {
  const [files, setFiles] = useState([]);
  const [savedFiles, setSavedFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  const { pickFile } = useFilePicker(setFiles);
  const { saveAllFiles, downloadFile } = useFileUploader(
    savedFiles,
    setSavedFiles,
    uploadProgress,
    setUploadProgress,
    setFiles
  );

  const handleUploadAll = () => {
    saveAllFiles(files, setIsUploading);
  };

  const deleteFile = (fileId) => {
    Alert.alert(
      'Delete File',
      'Are you sure you want to remove this file?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setFiles(prevFiles => prevFiles.filter(file => file.id !== fileId));
            setSavedFiles(prevSaved => prevSaved.filter(file => !file.id.includes(fileId)));
          },
        },
      ],
    );
  };

  const openFile = (file) => {
    if (file.type === 'image' || file.type === 'video') {
      setSelectedFile(file);
      setModalVisible(true);
    } else {
      Alert.alert(
        'File Options',
        `What would you like to do with ${file.name}?`,
        [
          { text: 'Download', onPress: () => downloadFile(file) },
          { text: 'Cancel', style: 'cancel' },
        ],
      );
    }
  };

  const renderFile = ({ item }) => (
    <FileItem
      item={item}
      uploadProgress={uploadProgress}
      onOpenFile={openFile}
      onDeleteFile={deleteFile}
      onDownloadFile={downloadFile}
    />
  );

  const allFiles = React.useMemo(() => {
    return [...files, ...savedFiles];
  }, [files, savedFiles]);

  return (
    <SafeAreaView style={AppStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <ServerStatus />
      <FileListHeader onAddFiles={pickFile} />

      {allFiles.length === 0 ? (
        <EmptyFileList />
      ) : (
        <View style={AppStyles.filesContainer}>
          <FlatList
            data={allFiles}
            renderItem={renderFile}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            contentContainerStyle={AppStyles.grid}
            showsVerticalScrollIndicator={false}
          />
          <UploadSection
            isUploading={isUploading}
            onUploadAll={handleUploadAll}
          />
        </View>
      )}

      <MediaModal
        modalVisible={modalVisible}
        selectedFile={selectedFile}
        onCloseModal={() => setModalVisible(false)}
        onDownloadFile={downloadFile}
      />
    </SafeAreaView>
  );
}

export default App;