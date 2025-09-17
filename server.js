
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;
const uploadsDir = path.join(__dirname, 'uploads');
const chunksDir = path.join(__dirname, 'chunks');

[uploadsDir, chunksDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

app.use(cors());
app.use(express.json());
app.use(express.raw({ type: 'application/octet-stream', limit: '50mb' }));

const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads/',
    filename: (req, file, cb) => cb(null, file.originalname)
  })
});

const uploadSessions = new Map();

app.use('/uploads', (req, res) => {
  try {
    const filename = decodeURIComponent(req.path.substring(1));
    const filePath = path.join(uploadsDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/', (req, res) => {
  res.json({
    message: 'File upload server running',
    status: 'ok',
    activeUploads: uploadSessions.size
  });
});

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  res.json({
    message: 'File uploaded successfully',
    filename: req.file.filename,
    size: req.file.size
  });
});

app.post('/upload/init', (req, res) => {
  const { filename, filesize, totalChunks, mimeType } = req.body;

  if (!filename || !filesize || !totalChunks) {
    return res.status(400).json({ error: 'Missing required fields: filename, filesize, totalChunks' });
  }

  const sessionId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const sessionDir = path.join(chunksDir, sessionId);

  fs.mkdirSync(sessionDir, { recursive: true });

  uploadSessions.set(sessionId, {
    filename,
    filesize: parseInt(filesize),
    totalChunks: parseInt(totalChunks),
    mimeType: mimeType || 'application/octet-stream',
    uploadedChunks: 0,
    sessionDir,
    createdAt: Date.now()
  });

  console.log(`Initialized upload session ${sessionId} for ${filename} (${filesize} bytes, ${totalChunks} chunks, ${mimeType})`);

  res.json({
    sessionId,
    message: 'Upload session initialized successfully'
  });
});

app.post('/upload/chunk/:sessionId/:chunkIndex', (req, res) => {
  const { sessionId, chunkIndex } = req.params;
  const session = uploadSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Upload session not found' });
  }

  const chunkPath = path.join(session.sessionDir, `chunk_${chunkIndex}`);

  try {
    let chunkData;

       if (req.headers['content-type'] === 'application/json') {
      const { chunkData: base64Data } = req.body;
      if (!base64Data) {
        return res.status(400).json({ error: 'No chunk data provided' });
      }
           chunkData = Buffer.from(base64Data, 'base64');
    } else {
           chunkData = req.body;
    }

    fs.writeFileSync(chunkPath, chunkData);
    session.uploadedChunks++;

    const progress = (session.uploadedChunks / session.totalChunks) * 100;
    console.log(`Chunk ${chunkIndex}/${session.totalChunks - 1} uploaded for ${session.filename} (${progress.toFixed(1)}%)`);

    res.json({
      success: true,
      progress: Math.round(progress),
      uploadedChunks: session.uploadedChunks,
      totalChunks: session.totalChunks,
      message: `Chunk ${parseInt(chunkIndex) + 1} of ${session.totalChunks} uploaded successfully`
    });
  } catch (error) {
    console.error('Error writing chunk:', error);
    res.status(500).json({ error: 'Failed to write chunk' });
  }
});

app.post('/upload/finalize/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = uploadSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Upload session not found' });
  }

  if (session.uploadedChunks !== session.totalChunks) {
    return res.status(400).json({
      error: 'Not all chunks uploaded',
      uploaded: session.uploadedChunks,
      total: session.totalChunks
    });
  }

  const finalPath = path.join(uploadsDir, session.filename);
  const writeStream = fs.createWriteStream(finalPath);

  try {
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(session.sessionDir, `chunk_${i}`);
      if (fs.existsSync(chunkPath)) {
        const chunkData = fs.readFileSync(chunkPath);
        writeStream.write(chunkData);
      } else {
        throw new Error(`Missing chunk ${i}`);
      }
    }

    writeStream.end();

       fs.rmSync(session.sessionDir, { recursive: true, force: true });
    uploadSessions.delete(sessionId);

    console.log(`Successfully assembled ${session.filename} from ${session.totalChunks} chunks`);

    res.json({
      message: 'File uploaded successfully',
      filename: session.filename,
      size: session.filesize,
      downloadUrl: `/uploads/${session.filename}`
    });
  } catch (error) {
    console.error('Error finalizing upload:', error);
    res.status(500).json({ error: 'Failed to assemble file' });
  }
});

app.get('/upload/progress/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = uploadSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Upload session not found' });
  }

  const progress = (session.uploadedChunks / session.totalChunks) * 100;

  res.json({
    progress: Math.round(progress),
    uploadedChunks: session.uploadedChunks,
    totalChunks: session.totalChunks,
    filename: session.filename,
    status: progress === 100 ? 'completed' : 'uploading'
  });
});

app.get('/files', (req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir).map(filename => {
      const filePath = path.join(uploadsDir, filename);
      const stats = fs.statSync(filePath);
      return {
        name: filename,
        size: stats.size,
        modified: stats.mtime,
        downloadUrl: `/uploads/${filename}`
      };
    });
    res.json({ files });
  } catch (error) {
    res.status(500).json({ error: 'Failed to list files' });
  }
});

setInterval(() => {
  const now = Date.now();
  const staleTimeout = 60 * 60 * 1000; 

  uploadSessions.forEach((session, sessionId) => {
    if (now - session.createdAt > staleTimeout) {
      try {
        fs.rmSync(session.sessionDir, { recursive: true, force: true });
        uploadSessions.delete(sessionId);
        console.log(`Cleaned up stale upload session: ${sessionId}`);
      } catch (error) {
        console.error(`Failed to cleanup session ${sessionId}:`, error);
      }
    }
  });
}, 5 * 60 * 1000); 

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 File upload server running on http://localhost:${PORT}`);
  console.log(`📁 Upload directory: ${uploadsDir}`);
  console.log(`🔄 Temp chunks directory: ${chunksDir}`);
});