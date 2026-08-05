const usersKey = 'abuAlzoomUsers';
const sessionKey = 'abuAlzoomSession';
const updatesKey = 'abuAlzoomUpdates';
const homepageKey = 'abuAlzoomHomepage';
const stripKey = 'abuAlzoomStrip';
const libraryKey = 'abuAlzoomLibrary';
const statsKey = 'abuAlzoomVisitorStats';
const loginLockKey = 'abuAlzoomLoginLock';
const maxLoginAttempts = 5;
const loginLockDuration = 5 * 60 * 1000;

const defaultUsers = [
  { username: 'admin', password: '66d260b2c7a31ebb3f91fd4dd383fbca027ac340ceb222b2f69d124b7441e6d9', role: 'admin' },
  { username: 'user1', password: 'aaeb8a12155416612558b3b88861a327e8ddfa5e12f73f9af5d0d16a5554b5c0', role: 'user' }
];

function getUsers() {
  const saved = localStorage.getItem(usersKey);
  return saved ? JSON.parse(saved) : defaultUsers;
}

function saveUsers(users) {
  localStorage.setItem(usersKey, JSON.stringify(users));
  saveDataToServer('users', users);
}

async function apiJson(path, method = 'GET', payload = null) {
  try {
    const options = { method, headers: {} };
    if (payload !== null) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(payload);
    }
    const response = await fetch(path, options);
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    return null;
  }
}

async function saveDataToServer(key, data) {
  await apiJson(`/api/data/${key}`, 'POST', data);
}

async function syncFromServer() {
  const syncData = await apiJson('/api/sync');
  if (!syncData) return;

  if (syncData.users) localStorage.setItem(usersKey, JSON.stringify(syncData.users));
  if (syncData.updates) localStorage.setItem(updatesKey, JSON.stringify(syncData.updates));
  if (syncData.homepage) localStorage.setItem(homepageKey, JSON.stringify(syncData.homepage));
  if (syncData.strip) localStorage.setItem(stripKey, JSON.stringify(syncData.strip));
  if (syncData.library) localStorage.setItem(libraryKey, JSON.stringify(syncData.library));
  if (syncData.stats) localStorage.setItem(statsKey, JSON.stringify(syncData.stats));
}

function secureCompare(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  let result = 0;
  for (let i = 0; i < a.length; i += 1) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

async function hashPassword(password) {
  const text = new TextEncoder().encode(password);
  if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', text);
    return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 0;
  for (let i = 0; i < password.length; i += 1) {
    hash = ((hash << 5) - hash) + password.charCodeAt(i);
    hash |= 0;
  }
  return Array.from({ length: 32 }, (_, index) => ((hash >> (index * 8)) & 0xff).toString(16).padStart(2, '0')).join('');
}

async function verifyUserCredentials(username, password) {
  const serverResponse = await apiJson('/api/login', 'POST', { username, password });
  if (serverResponse && serverResponse.username) {
    saveUsers(serverResponse.users || getUsers());
    return { username: serverResponse.username, role: serverResponse.role };
  }

  const users = getUsers();
  const hashedPassword = await hashPassword(password);
  const user = users.find((item) => item.username === username && (item.password === hashedPassword || item.password === password));
  if (user && user.password !== hashedPassword) {
    user.password = hashedPassword;
    saveUsers(users);
  }
  return user;
}

function getUpdates() {
  const saved = localStorage.getItem(updatesKey);
  return saved ? JSON.parse(saved) : [];
}

function saveUpdates(updates) {
  localStorage.setItem(updatesKey, JSON.stringify(updates));
  saveDataToServer('updates', updates);
}

function getUserCount() {
  return getUsers().length;
}

async function registerUser(username, password) {
  const serverResponse = await apiJson('/api/register', 'POST', { username, password });
  if (serverResponse && serverResponse.username) {
    saveUsers(serverResponse.users || getUsers());
    return { username: serverResponse.username, role: serverResponse.role };
  }

  const users = getUsers();
  if (users.some((item) => item.username === username)) {
    return null;
  }
  const hashedPassword = await hashPassword(password);
  users.push({ username, password: hashedPassword, role: 'user' });
  saveUsers(users);
  return { username, role: 'user' };
}

function getHomepageSettings() {
  const saved = localStorage.getItem(homepageKey);
  return saved ? JSON.parse(saved) : {
    subtitle: 'خدمات علمية وصيانة كمبيوتر',
    title: 'abu alzoom tech',
    description: 'نحن نقدم حلول تقنية وعلمية منظمة واحترافية لتلبية جميع احتياجاتك بسرعة وثقة.',
    heroImage: 'اااااااا.jfif',
    button1Text: 'عرض الخدمات',
    button1Link: 'services.html',
    button2Text: '📢 المستجدات',
    button2Link: 'updates.html',
    button3Text: 'من نحن',
    button3Link: 'about.html'
  };
}

function saveHomepageSettings(settings) {
  localStorage.setItem(homepageKey, JSON.stringify(settings));
  saveDataToServer('homepage', settings);
}

function getStripSettings() {
  const saved = localStorage.getItem(stripKey);
  return saved ? JSON.parse(saved) : {
    visibleCount: 5,
    images: [
      'abu-alzoom-logo.jfif.jfif',
      'abu-alzoom-bg.jpg.jfif',
      'اااااااا.jfif',
      'WhatsApp Image 2026-08-04 at 8.56.01 PM (1).jpeg',
      'WhatsApp Image 2026-08-04 at 8.56.01 PM (2).jpeg'
    ]
  };
}

function saveStripSettings(settings) {
  localStorage.setItem(stripKey, JSON.stringify(settings));
  saveDataToServer('strip', settings);
}

function getLibraryItems() {
  const saved = localStorage.getItem(libraryKey);
  return saved ? JSON.parse(saved) : [];
}

function saveLibraryItems(items) {
  localStorage.setItem(libraryKey, JSON.stringify(items));
  saveDataToServer('library', items);
}

function getVisitorStats() {
  const saved = localStorage.getItem(statsKey);
  return saved ? JSON.parse(saved) : {
    total: 0,
    daily: 0,
    monthly: 0,
    lastVisitDate: '',
    lastVisitMonth: ''
  };
}

function saveVisitorStats(stats) {
  localStorage.setItem(statsKey, JSON.stringify(stats));
  saveDataToServer('stats', stats);
}

function trackVisitor() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const month = now.toISOString().slice(0, 7);
  const stats = getVisitorStats();
  const isNewDay = stats.lastVisitDate !== today;
  const isNewMonth = stats.lastVisitMonth !== month;

  stats.total += 1;
  stats.daily = isNewDay ? 1 : stats.daily + 1;
  stats.monthly = isNewMonth ? 1 : stats.monthly + 1;

  stats.lastVisitDate = today;
  stats.lastVisitMonth = month;
  saveVisitorStats(stats);
  return stats;
}

function renderVisitorStats() {
  const stats = getVisitorStats();
  const daily = document.getElementById('statDaily');
  const monthly = document.getElementById('statMonthly');
  const total = document.getElementById('statTotal');
  const accounts = document.getElementById('statAccounts');
  if (daily) daily.textContent = stats.daily;
  if (monthly) monthly.textContent = stats.monthly;
  if (total) total.textContent = stats.total;
  if (accounts) accounts.textContent = getUserCount();
}

function getStripImagesInput() {
  const settings = getStripSettings();
  return settings.images.join(', ');
}

function renderStrip(settings) {
  const track = document.getElementById('stripTrack');
  if (!track) return;
  const images = Array.isArray(settings.images) && settings.images.length
    ? settings.images
    : getStripSettings().images;

  track.innerHTML = '';
  const allImages = [...images, ...images];

  allImages.forEach((src, index) => {
    const card = document.createElement('div');
    card.className = 'strip-card';
    const img = document.createElement('img');
    img.src = src;
    img.alt = `صورة شريط ${index + 1}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    card.appendChild(img);
    track.appendChild(card);
  });
  document.documentElement.style.setProperty('--visible-count', settings.visibleCount || 5);
}

function getLoginLock() {
  const saved = localStorage.getItem(loginLockKey);
  return saved ? JSON.parse(saved) : { attempts: 0, lockedUntil: 0 };
}

function saveLoginLock(lock) {
  localStorage.setItem(loginLockKey, JSON.stringify(lock));
}

function clearLoginLock() {
  localStorage.removeItem(loginLockKey);
}

function recordFailedLogin() {
  const lock = getLoginLock();
  lock.attempts += 1;
  if (lock.attempts >= maxLoginAttempts) {
    lock.lockedUntil = Date.now() + loginLockDuration;
  }
  saveLoginLock(lock);
}

function getLockStatus() {
  const lock = getLoginLock();
  if (lock.lockedUntil && Date.now() < lock.lockedUntil) {
    return lock;
  }
  if (lock.lockedUntil && Date.now() >= lock.lockedUntil) {
    clearLoginLock();
  }
  return null;
}

function randomRGBColor() {
  return `hsl(${Math.floor(Math.random() * 360)}, 95%, 60%)`;
}

function getSession() {
  const saved = localStorage.getItem(sessionKey);
  return saved ? JSON.parse(saved) : null;
}

function saveSession(user) {
  localStorage.setItem(sessionKey, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(sessionKey);
}

function requireLogin() {
  const session = getSession();
  if (!session) {
    window.location.href = 'login.html';
    return null;
  }
  return session;
}

function renderHeaderAuthState() {
  const session = getSession();
  const loginLink = document.getElementById('headerLoginLink') || document.querySelector('.header-actions a[href="login.html"]');
  const adminLink = document.getElementById('headerAdminLink');
  const badge = document.getElementById('headerUserBadge');

  if (loginLink) {
    if (session) {
      loginLink.textContent = 'خروج';
      loginLink.href = '#';
      loginLink.onclick = (event) => {
        event.preventDefault();
        clearSession();
        window.location.href = 'login.html';
      };
    } else {
      loginLink.textContent = 'تسجيل دخول';
      loginLink.href = 'login.html';
      loginLink.onclick = null;
    }
  }

  if (adminLink) {
    if (session && session.role === 'admin') {
      adminLink.style.display = 'inline-flex';
    } else {
      adminLink.style.display = 'none';
    }
  }

  if (badge) {
    if (session) {
      const page = document.body.dataset.page;
      if (session.role === 'admin') {
        badge.innerHTML = `<span class="badge-icon">🛡️</span> ${page === 'admin' ? 'أنت في لوحة الإدارة' : 'لوحة الإدارة'}`;
      } else {
        badge.innerHTML = `<span class="badge-icon">👤</span> مرحبًا ${session.username}`;
      }
    } else {
      badge.textContent = '';
    }
  }
}

function renderUsersList() {
  const users = getUsers();
  const tbody = document.getElementById('usersTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  users.forEach((user, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${user.username}</td>
      <td>${user.role}</td>
      <td>
        ${user.role !== 'admin' ? `<button class="user-action-btn" data-index="${index}" data-action="promote">ترقية</button>` : ''}
        <button class="user-action-btn" data-index="${index}" data-action="delete">طرد</button>
      </td>
    `;
    tbody.appendChild(row);
  });

  const accounts = document.getElementById('statAccounts');
  if (accounts) {
    accounts.textContent = getUserCount();
  }
}

function initLoginPage() {
  const session = getSession();
  if (session) {
    if (session.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'updates.html';
    }
    return;
  }

  const form = document.getElementById('loginForm');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;
      const user = await verifyUserCredentials(username, password);

      if (!user) {
        recordFailedLogin();
        const lock = getLockStatus();
        if (lock) {
          alert(`تم حظر المحاولات مؤقتًا. أعد المحاولة بعد ${Math.ceil((lock.lockedUntil - Date.now()) / 1000)} ثانية.`);
          return;
        }
        alert('اسم المستخدم أو كلمة المرور غير صحيحة.');
        return;
      }

      clearLoginLock();
      saveSession({ username: user.username, role: user.role });
      if (user.role === 'admin') {
        window.location.href = 'admin.html';
      } else {
        alert('هذا الحساب لا يملك صلاحية الدخول إلى لوحة الإدارة. سيتم تحويلك إلى صفحة المستجدات.');
        window.location.href = 'updates.html';
      }
    });
  }

  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const username = document.getElementById('registerUsername').value.trim();
      const password = document.getElementById('registerPassword').value;
      const confirmPassword = document.getElementById('registerConfirmPassword').value;

      if (!username || !password) {
        return alert('أدخل اسم مستخدم وكلمة مرور صحيحة.');
      }
      if (password.length < 6) {
        return alert('يجب أن تكون كلمة المرور 6 أحرف أو أكثر.');
      }
      if (password !== confirmPassword) {
        return alert('كلمتا المرور غير متطابقتين.');
      }

      const newUser = await registerUser(username, password);
      if (!newUser) {
        return alert('اسم المستخدم موجود بالفعل. حاول اسمًا آخر.');
      }

      alert('تم إنشاء الحساب بنجاح. يمكنك الآن تسجيل الدخول.');
      registerForm.reset();
    });
  }
}

function renderUpdatesPage() {
  const updates = getUpdates();
  const updatesContainer = document.getElementById('updatesContainer');
  if (!updatesContainer) return;

  if (!updates.length) {
    updatesContainer.innerHTML = '<div class="update-card empty"><p>لا توجد تحديثات حتى الآن.</p></div>';
    return;
  }

  updatesContainer.innerHTML = updates
    .map((update) => `
      <article class="update-card" style="--rgb:${update.rgb};">
        <div class="update-card-header">
          <div>
            <h3>${update.title}</h3>
          </div>
        </div>
        <p>${update.text}</p>
        ${update.imageUrl ? `<img src="${update.imageUrl}" loading="lazy" decoding="async" alt="صورة التحديث">` : ''}
      </article>
    `)
    .join('');
}

function renderAdminUpdatesList() {
  const updates = getUpdates();
  const manager = document.getElementById('updatesManager');
  if (!manager) return;

  if (!updates.length) {
    manager.innerHTML = '<p style="color:#d8e1ff;">لا توجد تحديثات منشورة بعد.</p>';
    return;
  }

  manager.innerHTML = updates
    .map((update, index) => `
      <article class="update-card admin-update-card" style="--rgb:${update.rgb || randomRGBColor()};">
        <div class="update-card-header">
          <div>
            <h4>${update.title}</h4>
          </div>
          <button class="user-action-btn delete-update-btn" data-index="${index}">حذف</button>
        </div>
        <p>${update.text}</p>
        ${update.imageUrl ? `<img src="${update.imageUrl}" alt="صورة التحديث">` : ''}
      </article>
    `)
    .join('');
}

function renderLibraryManager() {
  const items = getLibraryItems();
  const manager = document.getElementById('libraryManager');
  if (!manager) return;

  if (!items.length) {
    manager.innerHTML = '<p style="color:#d8e1ff;">لا توجد عناصر في المكتبة بعد.</p>';
    return;
  }

  manager.innerHTML = items
    .map((item, index) => `
      <article class="update-card admin-update-card" style="--rgb:${item.rgb || randomRGBColor()};">
        <div class="update-card-header">
          <div>
            <h4>${item.title}</h4>
          </div>
          <button class="user-action-btn delete-library-btn" data-index="${index}">حذف</button>
        </div>
        <p>${item.description}</p>
        ${item.imageUrl ? `<img src="${item.imageUrl}" alt="صورة المكتبة">` : ''}
      </article>
    `)
    .join('');
}

function renderLibraryPage() {
  const items = getLibraryItems();
  const container = document.getElementById('libraryContainer');
  if (!container) return;

  if (!items.length) {
    container.innerHTML = '<div class="update-card empty"><p>لا توجد أخبار أو صور في المكتبة بعد. سيتم عرض المحتوى عندما تضيفه من لوحة الإدارة.</p></div>';
    return;
  }

  container.innerHTML = items
    .map((item) => `
      <article class="update-card" style="--rgb:${item.rgb};">
        <div class="update-card-header">
          <div>
            <h3>${item.title}</h3>
          </div>
        </div>
        <p>${item.description}</p>
        ${item.imageUrl ? `<img src="${item.imageUrl}" loading="lazy" decoding="async" alt="صورة المكتبة">` : ''}
      </article>
    `)
    .join('');
}

async function initAdminPage() {
  const session = requireLogin();
  if (!session) return;

  renderHeaderAuthState();

  if (session.role !== 'admin') {
    alert('لا تمتلك صلاحية الوصول إلى هذه الصفحة.');
    clearSession();
    window.location.href = 'login.html';
    return;
  }

  await syncFromServer();
  renderUsersList();
  renderAdminUpdatesList();
  renderLibraryManager();

  const userForm = document.getElementById('userForm');
  userForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = document.getElementById('newUser').value.trim();
    const password = document.getElementById('newPassword').value;
    const role = document.getElementById('newRole').value;
    if (!username) return alert('أدخل اسم مستخدم صحيح.');
    if (!password) return alert('أدخل كلمة مرور قوية.');

    const users = getUsers();
    if (users.some((item) => item.username === username)) {
      return alert('اسم المستخدم موجود بالفعل.');
    }

    const hashedPassword = await hashPassword(password);
    users.push({ username, password: hashedPassword, role });
    saveUsers(users);
    renderUsersList();
    userForm.reset();
  });

  document.getElementById('usersTableBody').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;

    const index = Number(button.dataset.index);
    const action = button.dataset.action;
    const users = getUsers();

    if (action === 'promote') {
      users[index].role = 'admin';
      saveUsers(users);
      renderUsersList();
      return;
    }

    if (action === 'delete') {
      if (!confirm(`هل تريد طرد المستخدم ${users[index].username}؟`)) return;
      users.splice(index, 1);
      saveUsers(users);
      renderUsersList();
    }
  });

  const updatesManager = document.getElementById('updatesManager');
  if (updatesManager) {
    updatesManager.addEventListener('click', (event) => {
      const button = event.target.closest('.delete-update-btn');
      if (!button) return;
      const index = Number(button.dataset.index);
      if (Number.isNaN(index)) return;

      const updates = getUpdates();
      if (!confirm('هل تريد حذف هذا التحديث نهائياً؟')) return;
      updates.splice(index, 1);
      saveUpdates(updates);
      renderAdminUpdatesList();
    });
  }

  document.getElementById('logoutBtn').addEventListener('click', () => {
    clearSession();
    window.location.href = 'login.html';
  });

  const homepageForm = document.getElementById('homepageForm');
  const homepageData = getHomepageSettings();
  const stripData = getStripSettings();

  if (homepageForm) {
    document.getElementById('heroSubtitleInput').value = homepageData.subtitle;
    document.getElementById('heroTitleInput').value = homepageData.title;
    document.getElementById('heroDescriptionInput').value = homepageData.description;
    document.getElementById('heroImageInput').value = homepageData.heroImage;
    document.getElementById('heroBtn1Text').value = homepageData.button1Text;
    document.getElementById('heroBtn1Link').value = homepageData.button1Link;
    document.getElementById('heroBtn2Text').value = homepageData.button2Text;
    document.getElementById('heroBtn2Link').value = homepageData.button2Link;
    document.getElementById('heroBtn3Text').value = homepageData.button3Text;
    document.getElementById('heroBtn3Link').value = homepageData.button3Link;

    homepageForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const settings = {
        subtitle: document.getElementById('heroSubtitleInput').value.trim(),
        title: document.getElementById('heroTitleInput').value.trim(),
        description: document.getElementById('heroDescriptionInput').value.trim(),
        heroImage: document.getElementById('heroImageInput').value.trim() || homepageData.heroImage,
        button1Text: document.getElementById('heroBtn1Text').value.trim(),
        button1Link: document.getElementById('heroBtn1Link').value.trim(),
        button2Text: document.getElementById('heroBtn2Text').value.trim(),
        button2Link: document.getElementById('heroBtn2Link').value.trim(),
        button3Text: document.getElementById('heroBtn3Text').value.trim(),
        button3Link: document.getElementById('heroBtn3Link').value.trim()
      };
      saveHomepageSettings(settings);
      alert('تم حفظ إعدادات الصفحة الرئيسية. سيتم عرضها الآن على الصفحة الرئيسية.');
    });
  }

  const stripForm = document.getElementById('stripForm');
  if (stripForm) {
    document.getElementById('stripVisibleCount').value = stripData.visibleCount;
    document.getElementById('stripImagesInput').value = getStripImagesInput();

    stripForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const visibleCount = Number(document.getElementById('stripVisibleCount').value) || 5;
      const imagesRaw = document.getElementById('stripImagesInput').value;
      const imageEntries = imagesRaw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      if (!imageEntries.length) {
        return alert('أدخل روابط صور صحيحة لشريط الصور.');
      }

      saveStripSettings({ visibleCount, images: imageEntries });
      renderStrip({ visibleCount, images: imageEntries });
      alert('تم حفظ إعدادات شريط الصور. سيتم عرضها على الصفحة الرئيسية.');
    });
  }

  const libraryForm = document.getElementById('libraryForm');
  if (libraryForm) {
    libraryForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const title = document.getElementById('libraryTitle').value.trim();
      const description = document.getElementById('libraryDescription').value.trim();
      const imageUrl = document.getElementById('libraryImage').value.trim();

      if (!title || !description) {
        return alert('أكمل عنوان ووصف العنصر قبل الإضافة.');
      }

      const items = getLibraryItems();
      items.unshift({
        title,
        description,
        imageUrl,
        rgb: randomRGBColor()
      });
      saveLibraryItems(items);
      alert('تم إضافة المحتوى إلى مكتبة ابو الزووم تك.');
      libraryForm.reset();
      renderLibraryManager();
    });
  }

  const libraryManager = document.getElementById('libraryManager');
  if (libraryManager) {
    libraryManager.addEventListener('click', (event) => {
      const button = event.target.closest('.delete-library-btn');
      if (!button) return;
      const index = Number(button.dataset.index);
      if (Number.isNaN(index)) return;
      const items = getLibraryItems();
      if (!confirm('هل تريد حذف هذا العنصر من المكتبة؟')) return;
      items.splice(index, 1);
      saveLibraryItems(items);
      renderLibraryManager();
    });
  }

  renderVisitorStats();

  const updateForm = document.getElementById('newUpdateForm');
  updateForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = document.getElementById('updateTitle').value.trim();
    const text = document.getElementById('updateText').value.trim();
    const imageUrl = document.getElementById('updateImage').value.trim();

    if (!title || !text) {
      return alert('أكمل العنوان والنص قبل النشر.');
    }

    const updates = getUpdates();
    updates.unshift({
      title,
      text,
      imageUrl,
      rgb: randomRGBColor()
    });
    saveUpdates(updates);
    alert('تم إضافة التحديث بنجاح. يمكنك عرض القسم الآن.');
    updateForm.reset();
    renderAdminUpdatesList();
  });
}

function initIndexPage() {
  renderHeaderAuthState();
  const settings = getHomepageSettings();
  const stripSettings = getStripSettings();
  const heroSubtitle = document.getElementById('heroSubtitle');
  const heroTitle = document.getElementById('heroTitle');
  const heroDescription = document.getElementById('heroDescription');
  const heroImage = document.getElementById('heroImage');
  const heroBtn1 = document.getElementById('heroBtn1');
  const heroBtn2 = document.getElementById('heroBtn2');
  const heroBtn3 = document.getElementById('heroBtn3');

  if (heroSubtitle) heroSubtitle.textContent = settings.subtitle;
  if (heroTitle) heroTitle.textContent = settings.title;
  if (heroDescription) heroDescription.textContent = settings.description;
  if (heroImage && settings.heroImage) heroImage.src = settings.heroImage;
  if (heroBtn1) {
    heroBtn1.textContent = settings.button1Text;
    heroBtn1.href = settings.button1Link;
  }
  if (heroBtn2) {
    heroBtn2.textContent = settings.button2Text;
    heroBtn2.href = settings.button2Link;
  }
  if (heroBtn3) {
    heroBtn3.textContent = settings.button3Text;
    heroBtn3.href = settings.button3Link;
  }

  renderStrip(stripSettings);
  trackVisitor();
  renderVisitorStats();
}

function initUpdatesPage() {
  renderHeaderAuthState();
  renderUpdatesPage();
}

function initLibraryPage() {
  renderHeaderAuthState();
  renderLibraryPage();
}

(function () {
  const currentPage = document.body.dataset.page;
  switch (currentPage) {
    case 'login':
      initLoginPage();
      break;
    case 'admin':
      initAdminPage();
      break;
    case 'updates':
      initUpdatesPage();
      break;
    case 'library':
      initLibraryPage();
      break;
    case 'index':
      initIndexPage();
      break;
  }
})();
