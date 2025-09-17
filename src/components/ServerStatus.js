import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { getServerUrl, clearServerCache } from '../config/serverConfig';
import { styles } from '../styles/ServerStatusStyles';

export const ServerStatus = () => {
  const [serverStatus, setServerStatus] = useState({
    url: null,
    isDiscovering: false,
    lastChecked: null
  });

  const checkServerStatus = async () => {
    setServerStatus(prev => ({ ...prev, isDiscovering: true }));

    try {
      const serverUrl = await getServerUrl();
      setServerStatus({
        url: serverUrl,
        isDiscovering: false,
        lastChecked: new Date().toLocaleTimeString()
      });
    } catch (error) {
      setServerStatus({
        url: null,
        isDiscovering: false,
        lastChecked: new Date().toLocaleTimeString()
      });
    }
  };

  const refreshServer = async () => {
    clearServerCache();
    await checkServerStatus();
  };

  useEffect(() => {
    checkServerStatus();
  }, []);

  const getStatusColor = () => {
    if (serverStatus.isDiscovering) return '#FFA500';
    return serverStatus.url ? '#4CAF50' : '#F44336';
  };

  const getStatusText = () => {
    if (serverStatus.isDiscovering) return 'Discovering server...';
    if (serverStatus.url) return `Server: ${serverStatus.url}`;
    return 'No server found';
  };

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View style={[styles.indicator, { backgroundColor: getStatusColor() }]} />
        <Text style={styles.statusText} numberOfLines={1}>
          {getStatusText()}
        </Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={refreshServer}
          disabled={serverStatus.isDiscovering}
        >
          <Text style={styles.refreshText}>🔄</Text>
        </TouchableOpacity>
      </View>
      {serverStatus.lastChecked && (
        <Text style={styles.lastChecked}>
          Last checked: {serverStatus.lastChecked}
        </Text>
      )}
    </View>
  );
};

