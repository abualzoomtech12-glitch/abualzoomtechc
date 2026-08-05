const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const port = process.env.PORT || 3000;
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`;
    cb(null, safeName);
  }
});
const upload = multer({ storage });

function ensureDirectory(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadJson(fileName, fallback) {
  const filePath = path.join(dataDir, fileName);
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    return fallback;
  }
}

function saveJson(fileName, data) {
  const filePath = path.join(dataDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

ensureDirectory(dataDir);
ensureDirectory(uploadsDir);

app.use(express.static(__dirname));
app.use(express.json());

app.get('/api/sync', (req, res) => {
  res.json({
    users: loadJson('users.json', null),
    updates: loadJson('updates.json', []),
    homepage: loadJson('homepage.json', null),
    strip: loadJson('strip.json', null),
    library: loadJson('library.json', []),
    stats: loadJson('stats.json', null)
  });
});

app.post('/api/data/:key', (req, res) => {
  const { key } = req.params;
  const allowed = ['users', 'updates', 'homepage', 'strip', 'library', 'stats'];
  if (!allowed.includes(key)) {
    return res.status(400).json({ message: 'Key not allowed' });
  }
  saveJson(`${key}.json`, req.body);
  res.json({ ok: true });
});

app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'اسم المستخدم وكلمة المرور مطلوبان' });
  }
  const users = loadJson('users.json', null) || [
    { username: 'admin', password: '66d260b2c7a31ebb3f91fd4dd383fbca027ac340ceb222b2f69d124b7441e6d9', role: 'admin' }
  ];
  if (users.some((user) => user.username === username)) {
    return res.status(409).json({ message: 'اسم المستخدم موجود' });
  }
  users.push({ username, password, role: 'user' });
  saveJson('users.json', users);
  res.json({ username, role: 'user', users });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'اسم المستخدم وكلمة المرور مطلوبان' });
  }
  const users = loadJson('users.json', null) || [
    { username: 'admin', password: '66d260b2c7a31ebb3f91fd4dd383fbca027ac340ceb222b2f69d124b7441e6d9', role: 'admin' }
  ];
  const user = users.find((item) => item.username === username && item.password === password);
  if (!user) {
    return res.status(401).json({ message: 'بيانات غير صحيحة' });
  }
  res.json({ username: user.username, role: user.role, users });
});

app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'الملف مطلوب' });
  }
  res.json({ url: `uploads/${req.file.filename}` });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
