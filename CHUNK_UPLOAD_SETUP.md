# Chunk Upload Setup Instructions

## Overview

The File Uploader app now supports real chunked file uploads to an Express server. When the server is available on the same network, files will be uploaded in chunks with real progress tracking. When the server is unavailable, files are saved locally as a fallback.

## Server Setup

### 1. Start the Server

```bash
# Start the Express server
npm run server
```

The server will run on port 3001 and accept connections from any IP address (0.0.0.0).

### 2. Find Your Server IP Address

**On Windows:**
```cmd
ipconfig
```
Look for your WiFi adapter's IPv4 address.

**On macOS/Linux:**
```bash
ifconfig | grep inet
```
or
```bash
hostname -I
```

**Example IP:** `192.168.1.100`

## Client Configuration

### 1. Update Server URL

Edit `/src/config/serverConfig.js` and update the `BASE_URL` with your server's IP address:

```javascript
export const SERVER_CONFIG = {
  BASE_URL: 'http://192.168.1.100:3001', // Replace with your server IP
  CHUNK_SIZE: 1024 * 1024, // 1MB chunks
  TIMEOUT: 5000, // 5 seconds timeout for connection check
};
```

### 2. Network Requirements

- **Same Network:** Both the server (laptop/PC) and mobile device must be connected to the same WiFi network
- **Firewall:** Ensure port 3001 is not blocked by firewall
- **Router:** Some routers may block device-to-device communication (AP isolation). Disable this if needed.

## Testing the Setup

### 1. Server Health Check

Visit `http://YOUR_SERVER_IP:3001` in a browser to confirm the server is running:

```json
{
  "message": "File upload server running",
  "status": "ok",
  "activeUploads": 0
}
```

### 2. Mobile App Testing

1. **Build and install APK:**
   ```bash
   cd android
   ./gradlew assembleDebug
   adb install ./app/build/outputs/apk/debug/app-debug.apk
   ```

2. **Test upload modes:**
   - **With server:** Connect to same WiFi, select files, and tap "Upload All Files"
   - **Without server:** Disconnect WiFi or stop server, repeat upload process

## How It Works

### Chunk Upload Process

1. **Connection Check:** App attempts to connect to server with 5-second timeout
2. **Server Available:**
   - File is read and split into 1MB chunks
   - Upload session is initialized on server
   - Chunks are uploaded sequentially with progress tracking
   - Server assembles chunks into final file
   - File becomes available at `/uploads/filename`

3. **Server Unavailable:**
   - App falls back to local storage simulation
   - Files are marked as saved but not uploaded
   - Progress shows "saving locally" status

### File States

- **isUploaded: true** - Successfully uploaded to server
- **isUploaded: false** - Saved locally only
- **serverUrl** - Download URL when uploaded to server

## API Endpoints

- `GET /` - Health check
- `POST /upload/init` - Initialize chunked upload session
- `POST /upload/chunk/:sessionId/:chunkIndex` - Upload individual chunk
- `POST /upload/finalize/:sessionId` - Finalize upload (assemble chunks)
- `GET /upload/progress/:sessionId` - Get upload progress
- `GET /files` - List uploaded files
- `GET /uploads/:filename` - Download uploaded file

## Configuration Options

### Chunk Size
Adjust in `/src/config/serverConfig.js`:
```javascript
CHUNK_SIZE: 1024 * 1024, // 1MB (recommended for mobile)
```

### Connection Timeout
```javascript
TIMEOUT: 5000, // 5 seconds (increase for slower networks)
```

### Server Port
Change in `server.js`:
```javascript
const PORT = 3001; // Choose any available port
```

## Troubleshooting

### Common Issues

1. **"Server not reachable"**
   - Check WiFi connection on both devices
   - Verify server IP address is correct
   - Ensure server is running (`npm run server`)
   - Check firewall settings

2. **"Failed to read file"**
   - Verify file permissions
   - Check if react-native-fs is properly installed
   - Try selecting different file types

3. **Slow upload**
   - Reduce chunk size for slower networks
   - Check network quality
   - Verify server hardware capacity

4. **Upload fails midway**
   - Check network stability
   - Increase timeout values
   - Monitor server logs for errors

### Server Logs

Monitor server activity:
```bash
npm run server
# Watch for upload progress logs
```

### File Locations

- **Server uploads:** `./uploads/` directory
- **Temp chunks:** `./chunks/` directory (auto-cleaned)
- **Mobile files:** Handled by React Native file picker

## Security Notes

- This setup is intended for local network file sharing
- Server accepts all origins (CORS: *)
- No authentication implemented
- Use only on trusted networks
- Files are stored in plain text on server