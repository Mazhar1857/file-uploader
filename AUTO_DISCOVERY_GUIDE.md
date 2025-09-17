# 🚀 Auto-Discovery File Upload Setup

## 🎯 **Zero Configuration Required!**

The File Uploader app now features **automatic server discovery** - no need to manually update server IPs when switching networks!

## ✨ How Auto-Discovery Works

### 🔍 **Smart Network Scanning**
1. **Current Network Detection**: Gets your device's WiFi network range (e.g., 192.168.1.x)
2. **Parallel Scanning**: Tests multiple IPs simultaneously for fast discovery
3. **Server Verification**: Confirms it's our file upload server (not just any web server)
4. **Intelligent Caching**: Remembers discovered servers for 5 minutes to avoid repeated scans

### 🎯 **Discovery Process**
```
📱 Device starts upload → 🔍 Scans network for server → ✅ Finds server → 📤 Uploads files
```

## 🛠️ Setup Instructions

### 1. **Start the Server** (One-time setup)
```bash
cd /path/to/your/project
npm run server
```
Server will start and show:
```
🚀 File upload server running on http://localhost:3001
📁 Upload directory: /path/to/uploads
🔄 Temp chunks directory: /path/to/chunks
```

### 2. **Build & Install APK**
```bash
# Build the APK with auto-discovery
./gradlew assembleDebug

# Install on your device
adb install ./app/build/outputs/apk/debug/app-debug.apk
```

### 3. **That's It!** 🎉
- No IP configuration needed
- No network-specific builds
- No manual updates when changing networks

## 📱 User Experience

### **Server Status Indicator**
The app shows a real-time server status at the top:
- 🟢 **Green**: Server found and connected
- 🟠 **Orange**: Searching for server...
- 🔴 **Red**: No server found (will save locally)

### **Automatic Behavior**
- **Server Available**: Real chunked upload with progress
- **Server Not Found**: Graceful fallback to local save
- **Network Change**: Tap refresh (🔄) to re-scan

## 🌐 Network Discovery Logic

### **Scanning Order** (Smart Priority)
1. **Current Network Range**: 192.168.1.x (if device is on 192.168.1.5)
2. **Common Ranges**: 192.168.0.x, 10.0.0.x, 172.16.0.x
3. **Emulator Support**: 10.0.2.2 (Android emulator localhost)

### **Scanning Parameters**
- **IP Range**: Tests .2 to .20 in each network (avoids router at .1)
- **Batch Size**: 5 IPs tested simultaneously
- **Timeout**: 3 seconds per IP, 15 seconds total
- **Cache**: 5-minute discovery result cache

## 🔧 Advanced Configuration

### **Customizing Scan Ranges** (Optional)
Edit `/src/config/serverConfig.js`:
```javascript
COMMON_RANGES: [
  '192.168.1',   // Your home network
  '192.168.2',   // Your office network
  '10.0.1',      // Custom range
]
```

### **Performance Tuning**
```javascript
SERVER_CONFIG: {
  TIMEOUT: 3000,        // Per-IP timeout (ms)
  SCAN_TIMEOUT: 15000,  // Total scan timeout (ms)
  // Adjust based on network speed
}
```

## 📋 Testing Scenarios

### **✅ Test Cases**
1. **Same Network**: Phone and laptop on same WiFi
2. **Network Switch**: Move both devices to different WiFi
3. **Server Restart**: Stop/start server while app is running
4. **Offline Mode**: Disconnect server, verify local save
5. **Multiple Networks**: Test different router types/ranges

### **🔍 Troubleshooting**
- **Check Console Logs**: Shows discovery process step-by-step
- **Try Refresh**: Tap 🔄 to clear cache and re-scan
- **Verify Server**: Ensure server shows "File upload server running"
- **Network Issues**: Some routers block device-to-device communication

## 🆚 Before vs After

### **❌ Before Auto-Discovery**
```
1. Find server IP address (ipconfig/ifconfig)
2. Edit serverConfig.js
3. Update IP: 'http://192.168.1.100:3001'
4. Rebuild APK
5. Repeat for every network change
```

### **✅ After Auto-Discovery**
```
1. npm run server
2. Build APK once
3. Use anywhere! 🎉
```

## 🚀 Benefits

### **🔧 For Developers**
- **No Configuration**: Build once, run anywhere
- **Network Agnostic**: Works on any WiFi network
- **Development Friendly**: Automatic emulator detection
- **Smart Caching**: Avoids repeated network scans

### **👤 For Users**
- **Seamless Experience**: Just works without setup
- **Visual Feedback**: Clear server status indicator
- **Graceful Fallback**: Always works, even offline
- **Fast Discovery**: Finds server in ~3-5 seconds

## 🔐 Security Considerations

- **Local Network Only**: Scans only private IP ranges
- **Server Verification**: Confirms genuine file upload server
- **No External Requests**: All discovery traffic stays local
- **Timeout Protection**: Limited scan duration prevents network flooding

## 🎯 Network Compatibility

### **✅ Supported Networks**
- Home WiFi routers
- Office networks
- Mobile hotspots
- Hotel WiFi (device-to-device enabled)
- Android emulator (localhost)

### **⚠️ Limitations**
- Public WiFi with client isolation
- Corporate networks with strict firewall rules
- Networks blocking port 3001

## 📈 Performance Metrics

- **Discovery Time**: 3-15 seconds (network dependent)
- **Cache Duration**: 5 minutes
- **Network Impact**: Minimal (5 concurrent connections max)
- **Battery Usage**: Negligible (runs only during uploads)

---

**🎉 Result: Zero-configuration file uploads that work on any network!**