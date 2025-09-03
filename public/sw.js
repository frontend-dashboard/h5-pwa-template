// Service Worker - 使用Workbox进行PWA功能实现
// 此文件将通过webpack的WorkboxPlugin.InjectManifest插件处理

// 预缓存清单 - 将由WorkboxPlugin.InjectManifest自动替换
// 这个注释和变量声明必须保留，以便Workbox可以插入预缓存文件列表
self.__WB_MANIFEST;

// 导入Workbox核心库
importScripts('https://storage.googleapis.com/workbox-cdn/releases/7.0.0/workbox-sw.js');

// 确保Workbox加载成功
if (workbox) {
  console.log('Workbox loaded successfully! 🎉');

  // 配置Workbox调试模式（仅在开发环境下启用）
  workbox.setConfig({
    debug: false, // 生产环境下关闭调试日志
  });

  // 运行时缓存策略 - 图片资源
  workbox.routing.registerRoute(
    /\.(?:png|gif|jpg|jpeg|svg)$/,
    new workbox.strategies.CacheFirst({
      cacheName: 'images-cache',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 60,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30天
        }),
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
      ],
    }),
  );

  // 运行时缓存策略 - API请求
  workbox.routing.registerRoute(
    /api\/.*$/,
    new workbox.strategies.NetworkFirst({
      cacheName: 'api-cache',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 1 * 60 * 60, // 1小时
        }),
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
      ],
    }),
  );

  // 运行时缓存策略 - 字体文件
  workbox.routing.registerRoute(
    /\.(?:woff|woff2|eot|ttf|otf)$/,
    new workbox.strategies.CacheFirst({
      cacheName: 'fonts-cache',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 20,
          maxAgeSeconds: 365 * 24 * 60 * 60, // 1年
        }),
      ],
    }),
  );

  // 运行时缓存策略 - 其他静态资源
  workbox.routing.registerRoute(
    /^https?:\/\/.+\/static\/.+$/,
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: 'static-resources',
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
      ],
    }),
  );

  // 导航路由 - 处理SPA应用的路由
  workbox.routing.registerNavigationRoute('/index.html', {
    denylist: [
      /^\/api\//,
      /^\/icons\//,
      /^\/images\//,
      /^\/fonts\//,
      /\.json$/,
      /\.css$/,
      /\.js$/,
    ],
  });

  // 提供离线页面支持
  workbox.routing.setCatchHandler(async ({ event }) => {
    // 处理导航请求
    if (event.request.mode === 'navigate') {
      return caches.match('/offline.html');
    }

    // 处理其他请求
    return Response.error();
  });

  // 监听install事件
  self.addEventListener('install', event => {
    console.log('Service Worker installing...');
    // 跳过等待，立即激活新版本
    self.skipWaiting();
  });

  // 监听activate事件
  self.addEventListener('activate', event => {
    console.log('Service Worker activated!');
    // 立即获取控制权
    event.waitUntil(self.clients.claim());

    // 清理旧缓存
    event.waitUntil(
      caches.keys().then(cacheNames => Promise.all(
        cacheNames.map(cacheName => {
          if (!cacheName.startsWith('workbox-') && !cacheName.endsWith('-cache')) {
            return caches.delete(cacheName);
          }
        }),
      )),
    );
  });

  // 监听message事件 - 支持客户端向Service Worker发送消息
  self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  // 监听sync事件 - 处理后台同步
  self.addEventListener('sync', event => {
    if (event.tag === 'apiQueue') {
      event.waitUntil(handleApiQueueSync());
    }
  });

  // 处理API队列同步
  async function handleApiQueueSync() {
    console.log('开始处理API队列同步...');

    try {
      // 这里应该实现从IndexedDB或其他存储中获取队列请求并处理
      // 简化版本：模拟处理结果
      const results = {
        type: 'apiQueue',
        successful: 0,
        failed: 0,
      };

      // 发送同步结果到客户端
      const clients = await self.clients.matchAll();
      clients.forEach(client => {
        client.postMessage({ type: 'SYNC_RESULTS', data: results });
      });

      console.log('API队列同步完成');
    } catch (error) {
      console.error('API队列同步失败:', error);

      // 发送失败通知
      const clients = await self.clients.matchAll();
      clients.forEach(client => {
        client.postMessage({
          type: 'SYNC_RESULTS',
          data: {
            type: 'apiQueue',
            successful: 0,
            failed: 1,
            error: error.message,
          },
        });
      });
    }
  }
} else {
  console.log('Workbox could not be loaded. 😬');
}
