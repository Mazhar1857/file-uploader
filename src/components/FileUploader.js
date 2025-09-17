import React from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { getServerUrl, SERVER_CONFIG } from '../config/serverConfig';

let ReactNativeBlobUtil;
try {
  ReactNativeBlobUtil = require('react-native-blob-util');
} catch (error) {
  ReactNativeBlobUtil = null;
}
const CHUNK_SIZE = SERVER_CONFIG.CHUNK_SIZE;

export const useFileUploader = (savedFiles, setSavedFiles, uploadProgress, setUploadProgress, setFiles) => {
  const checkServerConnection = async () => {
    try {
      const serverUrl = await getServerUrl();

      if (!serverUrl) {
        return { available: false, serverUrl: null };
      }
      return { available: true, serverUrl };
    } catch (error) {
      return { available: false, serverUrl: null };
    }
  };

  const uploadFileDirectlyAsFormData = async (file, serverUrl) => {
    const fileId = file.id;

    try {

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          uploaded: 0,
          total: 100,
          percentage: 0,
          status: 'uploading'
        }
      }));

      const formData = new FormData();

      const fileData = {
        uri: file.uri,
        type: file.mimeType || file.type || 'application/octet-stream',
        name: file.name,
      };

      if (file.size || file.fileSize) {
        fileData.size = file.size || file.fileSize;
      }

      formData.append('file', fileData);

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          const currentProgress = prev[fileId]?.percentage || 0;
          if (currentProgress < 85) {
            return {
              ...prev,
              [fileId]: {
                ...prev[fileId],
                percentage: Math.min(currentProgress + 15, 85),
                uploaded: Math.min(currentProgress + 15, 85)
              }
            };
          }
          return prev;
        });
      }, 500);

      const response = await fetch(`${serverUrl}/upload`, {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);


      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${response.status} - ${errorText}`);
      }

      const result = await response.json();

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          uploaded: 100,
          total: 100,
          percentage: 100,
          status: 'completed'
        }
      }));

      return {
        success: true,
        downloadUrl: `${serverUrl}/uploads/${result.filename}`,
        serverFilename: result.filename
      };

    } catch (error) {

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          ...prev[fileId],
          status: 'failed',
          error: error.message
        }
      }));
      throw error;
    }
  };

  const uploadFileInChunks = async (file, serverUrl) => {
    const fileId = file.id;

    try {

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          uploaded: 0,
          total: 100,
          percentage: 0,
          status: 'uploading'
        }
      }));

      let fileBlob, fileSize, totalChunks;

      try {

        const fileResponse = await fetch(file.uri);

        if (!fileResponse.ok) {
          throw new Error(`Failed to fetch file: ${fileResponse.status} ${fileResponse.statusText}`);
        }

        fileBlob = await fileResponse.blob();
        fileSize = fileBlob.size;

        if (!fileSize || fileSize === 0) {
          throw new Error('File appears to be empty or unreadable');
        }

        totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

      } catch (fetchError) {

        if (file.fileSize || file.size) {
          return await uploadFileDirectlyAsFormData(file, serverUrl);
        } else {
          throw new Error(`Cannot read file: ${fetchError.message}. Make sure the file is accessible.`);
        }
      }

      const initResponse = await fetch(`${serverUrl}/upload/init`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filename: file.name,
          filesize: fileSize,
          totalChunks: totalChunks,
          mimeType: file.mimeType || 'application/octet-stream'
        })
      });

      if (!initResponse.ok) {
        throw new Error(`Failed to initialize upload: ${initResponse.status}`);
      }

      const { sessionId } = await initResponse.json();

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        try {
          const start = chunkIndex * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, fileSize);

          const chunkBlob = fileBlob.slice(start, end);
          const chunkBuffer = await chunkBlob.arrayBuffer();
          const chunkData = new Uint8Array(chunkBuffer);


          const chunkResponse = await fetch(`${serverUrl}/upload/chunk/${sessionId}/${chunkIndex}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/octet-stream',
            },
            body: chunkData
          });


          if (!chunkResponse.ok) {
            const errorText = await chunkResponse.text();
            throw new Error(`Failed to upload chunk ${chunkIndex}: ${chunkResponse.status} - ${errorText}`);
          }

          const chunkResult = await chunkResponse.json();

          setUploadProgress(prev => ({
            ...prev,
            [fileId]: {
              uploaded: chunkResult.uploadedChunks,
              total: chunkResult.totalChunks,
              percentage: chunkResult.progress,
              status: 'uploading'
            }
          }));

        } catch (chunkError) {
          throw chunkError;
        }
      }


      const finalizeResponse = await fetch(`${serverUrl}/upload/finalize/${sessionId}`, {
        method: 'POST'
      });

      if (!finalizeResponse.ok) {
        throw new Error(`Failed to finalize upload: ${finalizeResponse.status}`);
      }

      const result = await finalizeResponse.json();

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          uploaded: 100,
          total: 100,
          percentage: 100,
          status: 'completed'
        }
      }));

      return {
        success: true,
        downloadUrl: `${serverUrl}${result.downloadUrl}`,
        serverFilename: result.filename
      };

    } catch (error) {

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          ...prev[fileId],
          status: 'failed',
          error: error.message
        }
      }));
      throw error;
    }
  };


  const saveFileLocally = async (file) => {
    const fileId = file.id;

    try {
      const connectionResult = await checkServerConnection();

      if (connectionResult.available) {

        let uploadResult;
        try {
          uploadResult = await uploadFileInChunks(file, connectionResult.serverUrl);
        } catch (chunkedError) {
          uploadResult = await uploadFileDirectlyAsFormData(file, connectionResult.serverUrl);
        }

        const fileToSave = {
          ...file,
          savedAt: Date.now(),
          isSaved: true,
          isUploaded: true,
          serverUrl: uploadResult.downloadUrl,
          serverFilename: uploadResult.serverFilename,
          id: `saved_${Date.now()}_${file.id}`
        };

        setSavedFiles(prev => [...prev, fileToSave]);

        if (setFiles) {
          setFiles(prevFiles => prevFiles.filter(f => f.id !== file.id));
        }

        return true;
      } else {
        setUploadProgress(prev => ({
          ...prev,
          [fileId]: {
            uploaded: 0,
            total: 100,
            percentage: 0,
            status: 'saving_locally'
          }
        }));

        const progressSteps = [30, 60, 90, 100];
        for (let i = 0; i < progressSteps.length; i++) {
          const percentage = progressSteps[i];
          setUploadProgress(prev => ({
            ...prev,
            [fileId]: {
              uploaded: percentage,
              total: 100,
              percentage: percentage,
              status: percentage === 100 ? 'processing' : 'saving_locally'
            }
          }));
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        const exists = savedFiles.find(f => f.uri === file.uri);
        if (exists) {
          throw new Error('File already saved');
        }

        const fileToSave = {
          ...file,
          savedAt: Date.now(),
          isSaved: true,
          isUploaded: false,
          id: `saved_${Date.now()}_${file.id}`
        };

        setSavedFiles(prev => [...prev, fileToSave]);

        if (setFiles) {
          setFiles(prevFiles => prevFiles.filter(f => f.id !== file.id));
        }
      }

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          uploaded: 100,
          total: 100,
          percentage: 100,
          status: 'completed'
        }
      }));

      return true;

    } catch (error) {

      setUploadProgress(prev => ({
        ...prev,
        [fileId]: {
          ...prev[fileId],
          status: 'failed',
          error: error.message
        }
      }));

      throw error;
    }
  };

  const saveAllFiles = async (files, setIsUploading) => {
    const filesToSave = files.filter(file => !uploadProgress[file.id] || uploadProgress[file.id].status !== 'completed');

    if (filesToSave.length === 0) {
      Alert.alert('No Files', 'No files to save or all files are already saved/uploaded.');
      return;
    }

    setIsUploading(true);

    let successCount = 0;
    let uploadCount = 0;
    let failureCount = 0;

    const connectionResult = await checkServerConnection();


    try {
      for (const file of filesToSave) {
        try {
          await saveFileLocally(file);
          successCount++;
          if (connectionResult.available) uploadCount++;
        } catch (error) {
          failureCount++;
        }
      }

      if (successCount === filesToSave.length) {
        const message = connectionResult.available
          ? `🎉 All ${successCount} file(s) uploaded to server with chunked upload!`
          : `💾 All ${successCount} file(s) saved locally! (Server unavailable)`;
        Alert.alert('Success', message);
      } else if (successCount > 0) {
        const message = connectionResult.available
          ? `📤 ${uploadCount} file(s) uploaded to server, ${failureCount} failed.`
          : `💾 ${successCount} file(s) saved locally, ${failureCount} failed. (Server unavailable)`;
        Alert.alert('Partial Success', message);
      } else {
        Alert.alert('Save Failed', `❌ All saves failed. Please check file permissions and try again.`);
      }
    } catch (error) {
      Alert.alert('Save Failed', 'Failed to save/upload files.');
    } finally {
      setIsUploading(false);
    }
  };

  const downloadFile = async (file) => {
    try {
      if (!ReactNativeBlobUtil) {
        if (file.isUploaded && file.serverUrl) {
          try {
            const supported = await Linking.canOpenURL(file.serverUrl);
            if (supported) {
              await Linking.openURL(file.serverUrl);
              Alert.alert(
                'Download Started',
                `Opening ${file.name} in browser for download.`,
                [{ text: 'OK' }]
              );
            } else {
              Alert.alert(
                'Download URL',
                `Download URL: ${file.serverUrl}\n\nPlease copy this URL to download the file.`,
                [{ text: 'OK' }]
              );
            }
          } catch (error) {
            Alert.alert(
              'Download Error',
              `Failed to download ${file.name}.\n\nURL: ${file.serverUrl}`,
              [{ text: 'OK' }]
            );
          }
        } else {
          Alert.alert(
            'Download Not Available',
            `File download functionality requires additional setup. Please upload the file to the server first.`,
            [{ text: 'OK' }]
          );
        }
        return;
      }

      if (file.isUploaded && file.serverUrl) {
        try {
          Alert.alert(
            'Download File',
            `Download ${file.name} to your device?`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Download',
                onPress: async () => {
                  try {
                    const { fs } = ReactNativeBlobUtil;
                    const downloadDir = Platform.OS === 'ios'
                      ? fs.dirs.DocumentDir
                      : fs.dirs.DownloadDir;

                    const timestamp = new Date().getTime();
                    const fileName = `${timestamp}_${file.name}`;
                    const filePath = `${downloadDir}/${fileName}`;

                    Alert.alert('Downloading', `Downloading ${file.name}...`);

                    const response = await ReactNativeBlobUtil.config({
                      path: filePath,
                      fileCache: true,
                      addAndroidDownloads: Platform.OS === 'android' ? {
                        useDownloadManager: true,
                        notification: true,
                        mediaScannable: true,
                        title: file.name,
                        description: 'File downloaded by FileUploader app',
                      } : undefined,
                    }).fetch('GET', file.serverUrl);

                    if (Platform.OS === 'ios') {
                      if (file.type === 'image' || file.type === 'video') {
                        try {
                          await fs.writeFile(filePath, response.data, 'base64');
                          Alert.alert(
                            'Download Complete',
                            `${file.name} has been saved to Documents folder.\n\nPath: ${filePath}`,
                            [{ text: 'OK' }]
                          );
                        } catch (saveError) {
                          Alert.alert(
                            'Download Complete',
                            `${file.name} downloaded successfully!\n\nSaved to: ${filePath}`,
                            [{ text: 'OK' }]
                          );
                        }
                      } else {
                        Alert.alert(
                          'Download Complete',
                          `${file.name} has been saved to Documents folder.\n\nPath: ${filePath}`,
                          [{ text: 'OK' }]
                        );
                      }
                    } else {
                      Alert.alert(
                        'Download Complete',
                        `${file.name} has been downloaded to your Downloads folder.`,
                        [{ text: 'OK' }]
                      );
                    }
                  } catch (downloadError) {
                    Alert.alert(
                      'Download Failed',
                      `Failed to download ${file.name}.\n\nError: ${downloadError.message}`,
                      [{ text: 'OK' }]
                    );
                  }
                }
              }
            ]
          );
        } catch (error) {
          Alert.alert(
            'Download Error',
            `Failed to download ${file.name} from server.\n\nError: ${error.message}`,
            [{ text: 'OK' }]
          );
        }
      } else if (file.uri) {
        try {
          Alert.alert(
            'Save File',
            `Save ${file.name} to Downloads folder?`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Save',
                onPress: async () => {
                  try {
                    const { fs } = ReactNativeBlobUtil;
                    const downloadDir = Platform.OS === 'ios'
                      ? fs.dirs.DocumentDir
                      : fs.dirs.DownloadDir;

                    const timestamp = new Date().getTime();
                    const fileName = `${timestamp}_${file.name}`;
                    const destinationPath = `${downloadDir}/${fileName}`;

                    await fs.cp(file.uri.replace('file://', ''), destinationPath);

                    if (Platform.OS === 'android') {
                      await ReactNativeBlobUtil.android.addCompleteDownload({
                        title: file.name,
                        description: 'File saved by FileUploader app',
                        mime: file.mimeType || 'application/octet-stream',
                        path: destinationPath,
                        showNotification: true
                      });
                    }

                    Alert.alert(
                      'File Saved',
                      Platform.OS === 'ios'
                        ? `${file.name} has been saved to Documents folder.\n\nPath: ${destinationPath}`
                        : `${file.name} has been saved to Downloads folder.`,
                      [{ text: 'OK' }]
                    );
                  } catch (copyError) {
                    Alert.alert(
                      'Save Failed',
                      `Failed to save ${file.name}.\n\nError: ${copyError.message}`,
                      [{ text: 'OK' }]
                    );
                  }
                }
              }
            ]
          );
        } catch (error) {
          Alert.alert(
            'File Error',
            `Cannot access file ${file.name}.\n\nError: ${error.message}`,
            [{ text: 'OK' }]
          );
        }
      } else {
        Alert.alert(
          'File Not Available',
          `File: ${file.name}\n\nThis file is not available for download. It may need to be uploaded to the server first.`,
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      Alert.alert(
        'Download Error',
        `Failed to process ${file.name}.\n\nError: ${error.message}`,
        [{ text: 'OK' }]
      );
    }
  };


  return {
    saveAllFiles,
    downloadFile,
  };
};