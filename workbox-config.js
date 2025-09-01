module.exports = {
  globDirectory: './public/',
  globPatterns: [
    'index.html',
    'offline.html',
    'src/css/style.css',
    'src/css/install.css',
    'src/js/app.js',
    'src/js/install.js',
    'src/icons/icon-192x192.png',
    'src/icons/icon-512x512.png',
    'manifest.json',
    'mock-data.json'
  ],
  swDest: './public/sw.js',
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