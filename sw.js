// 简化版Service Worker，不依赖Workbox CLI构建

const CACHE_NAME = 'static-cache-v1';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/offline.html',
  '/src/css/style.css',
  '/src/css/install.css',
  '/src/js/app.js',
  '/src/js/install.js',
  '/src/icons/icon-192x192.png',
  '/src/icons/icon-512x512.png',
  '/manifest.json',
  '/mock-data.json'
];

// 安装阶段：预缓存核心资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('预缓存核心资源');
        return cache.addAll(PRECACHE_URLS);
      })
      .then(() => self.skipWaiting())
  );
});

// 激活阶段：清理旧缓存
self.addEventListener('activate', event => {
  const currentCaches = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return cacheNames.filter(cacheName => !currentCaches.includes(cacheName));
    }).then(cachesToDelete => {
      return Promise.all(cachesToDelete.map(cacheToDelete => {
        return caches.delete(cacheToDelete);
      }));
    }).then(() => self.clients.claim())
  );
});

// 拦截请求并提供缓存响应
self.addEventListener('fetch', event => {
  // 对于API请求，优先使用网络
  if (event.request.url.match(/\/api\//)) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match('/offline.html');
      })
    );
    return;
  }

  // 对于HTML页面，优先使用网络
  if (event.request.headers.get('accept').includes('text/html')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match('/offline.html');
      })
    );
    return;
  }

  // 对于静态资源，优先使用缓存
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      return cachedResponse || fetch(event.request);
    }).catch(() => {
      // 如果请求的是图片，返回占位符或离线页面
      if (event.request.headers.get('accept').includes('image/')) {
        return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><text x="200" y="150" font-family="Arial" font-size="20" text-anchor="middle">图片不可用</text></svg>', {
          headers: { 'Content-Type': 'image/svg+xml' }
        });
      }
      return caches.match('/offline.html');
    })
  );
});

// 监听消息事件，用于客户端和Service Worker通信
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});

// 注册后台同步（简化版）
self.addEventListener('sync', event => {
  if (event.tag === 'apiQueue') {
    event.waitUntil(
      // 这里可以实现后台同步逻辑
      console.log('后台同步任务执行中')
    );
  }
});
