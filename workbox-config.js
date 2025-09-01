module.exports = {
  globDirectory: './',
  globPatterns: [
    'index.html',
    'offline.html',
    'css/style.css',
    'css/install.css',
    'js/app.js',
    'js/install.js',
    'icons/icon-192x192.png',
    'icons/icon-512x512.png',
    'manifest.json'
  ],
  swDest: './sw.js',
  clientsClaim: true,
  skipWaiting: true,
  runtimeCaching: [
    {
      urlPattern: /\/api\//,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-data',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24 // 24小时
        },
        backgroundSync: {
          name: 'apiQueue',
          options: {
            maxRetentionTime: 24 * 60 // 24小时
          }
        }
      }
    },
    {
      urlPattern: /\.(html)$/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'html-content',
        expiration: {
          maxEntries: 10
        }
      }
    },
    {
      urlPattern: /\.(?:js|css|png|jpg|jpeg|svg|gif)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-resources',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 60 * 60 * 24 * 7 // 7天
        }
      }
    }
  ]
};