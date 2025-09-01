module.exports = {
  globDirectory: '.',
  globPatterns: [
    'public/index.html',
    'public/offline.html',
    'public/manifest.json',
    'public/mock-data.json',
    'src/css/style.css',
    'src/css/install.css',
    'src/js/app.js',
    'src/js/install.js',
    'src/icons/icon-192x192.png',
    'src/icons/icon-512x512.png'
  ],
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 5000000,
  mode: 'production',
  // generateSW模式配置
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: [
    {
      urlPattern: /\/api\//,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        networkTimeoutSeconds: 5,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24
        }
      }
    },
    {
      urlPattern: /\.(?:css|js)$/,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'static-resources'
      }
    },
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'images',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24 * 7
        }
      }
    }
  ],
  offlineGoogleAnalytics: false,
  navigateFallback: 'offline.html',
  navigateFallbackDenylist: [
    /^\/api\//
  ]
};