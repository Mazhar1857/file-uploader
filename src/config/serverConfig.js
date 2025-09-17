export const SERVER_CONFIG = {
  PORT: 3001,
  CHUNK_SIZE: 1024 * 1024,
  TIMEOUT: 5000,
  COMMON_RANGES: [
    '192.168.1',
    '192.168.0',
    '192.168.2',
    '10.0.0',
    '172.16.0',
  ]
};

let cachedServerUrl = null;
let lastScanTime = 0;
const CACHE_DURATION = 5 * 60 * 1000;

const testServerAtIP = async (ip) => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SERVER_CONFIG.TIMEOUT);

    const response = await fetch(`http://${ip}:${SERVER_CONFIG.PORT}/`, {
      method: 'GET',
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.message && data.message.includes('File upload server')) {
        return `http://${ip}:${SERVER_CONFIG.PORT}`;
      }
    }
  } catch (error) {
  }
  return null;
};

const scanNetworkRange = async (baseRange, maxHosts = 120) => {

  const ipsToTest = [];

  for (let i = 2; i <= 20; i++) {
    ipsToTest.push(`${baseRange}.${i}`);
  }

  for (let i = 100; i <= maxHosts; i++) {
    ipsToTest.push(`${baseRange}.${i}`);
  }


  const batchSize = 4;

  for (let i = 0; i < ipsToTest.length; i += batchSize) {
    const batch = ipsToTest.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(ip => testServerAtIP(ip))
    );

    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        return result.value;
      }
    }
  }

  return null;
};

export const discoverServer = async () => {
  const now = Date.now();

  if (cachedServerUrl && (now - lastScanTime) < CACHE_DURATION) {
    return cachedServerUrl;
  }

  try {

    const scanPromises = SERVER_CONFIG.COMMON_RANGES.map(async (range) => {
      try {
        const result = await scanNetworkRange(range);
        return result;
      } catch (error) {
        return null;
      }
    });

    const results = await Promise.allSettled(scanPromises);

    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        cachedServerUrl = result.value;
        lastScanTime = now;
        return result.value;
      }
    }

    return null;

  } catch (error) {
    return null;
  }
};

export const getServerUrl = async () => {
  if (__DEV__) {
    const emulatorUrl = 'http://10.0.2.2:3001';
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);

      const response = await fetch(`${emulatorUrl}/`, {
        method: 'GET',
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data.message && data.message.includes('File upload server')) {
          return emulatorUrl;
        }
      }
    } catch (error) {
    }
  }

  return await discoverServer();
};

export const clearServerCache = () => {
  cachedServerUrl = null;
  lastScanTime = 0;
};