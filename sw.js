// 1. 定义缓存版本号 - 每次更新缓存必须修改此版本号
const CACHE_VERSION = "v2.1";

// 2. 定义不同类型资源的缓存名称
const CACHE_NAMES = {
  core: `core-assets-${CACHE_VERSION}`, // 核心静态资源缓存
  dynamic: `dynamic-content-${CACHE_VERSION}`, // 动态内容缓存
  api: `api-data-${CACHE_VERSION}`, // API数据缓存
};

// 3. 定义需要预缓存的核心资源列表
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/css/style.css",
  "/js/app.js",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/offline.html", // 离线备用页面
];

// 4. 安装阶段：缓存核心资源
self.addEventListener("install", (event) => {
  // 确保Service Worker在缓存完成后再安装完成
  event.waitUntil(
    // 打开核心资源缓存
    caches
      .open(CACHE_NAMES.core)
      .then((cache) => {
        console.log("缓存核心资源:", CORE_ASSETS);
        // 缓存所有核心资源
        return cache.addAll(CORE_ASSETS);
      })
      .then(() => {
        console.log("核心资源缓存完成");
        // 强制跳过等待状态，新SW安装后立即激活
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error("核心资源缓存失败:", error);
      })
  );
});

// 5. 激活阶段：清理旧版本缓存
self.addEventListener("activate", (event) => {
  event.waitUntil(
    // 获取所有缓存名称
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // 如果缓存名称不在当前版本列表中，则删除
            if (!Object.values(CACHE_NAMES).includes(cacheName)) {
              console.log("清理旧缓存:", cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log("旧缓存清理完成");
        // 接管所有打开的页面，使新SW立即生效
        return self.clients.claim();
      })
  );
});

// 6. 监听来自页面的消息
self.addEventListener("message", (event) => {
  // 如果收到更新指令，则跳过等待状态
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// 7. 拦截网络请求，实现缓存策略
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // 7.1 处理HTML页面请求
  if (request.headers.get("Accept").includes("text/html")) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // 网络请求成功，更新动态内容缓存
          caches.open(CACHE_NAMES.dynamic).then((cache) => {
            cache.put(request, networkResponse.clone());
          });
          return networkResponse;
        })
        .catch(() => {
          // 网络失败，尝试从缓存获取，否则返回离线页面
          return caches.match(request).then((cacheResponse) => {
            return cacheResponse || caches.match("/offline.html");
          });
        })
    );
  }

  // 7.2 处理API数据请求
  else if (request.url.includes("/api/")) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // 网络成功，更新API缓存
          caches.open(CACHE_NAMES.api).then((cache) => {
            // 克隆响应，因为响应只能被读取一次
            cache.put(request, networkResponse.clone());
          });
          return networkResponse;
        })
        .catch(() => {
          // 网络失败，返回缓存数据
          return caches.match(request).then((cacheResponse) => {
            return (
              cacheResponse ||
              new Response(
                JSON.stringify({
                  error: "离线状态，无法获取最新数据",
                }),
                {
                  headers: { "Content-Type": "application/json" },
                }
              )
            );
          });
        })
    );
  }

  // 7.3 处理静态资源请求(CSS/JS/图片等)
  else {
    event.respondWith(
      caches.match(request).then((cacheResponse) => {
        // 先返回缓存内容(如果有)
        // 同时后台发起网络请求更新缓存
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            caches.open(CACHE_NAMES.core).then((cache) => {
              cache.put(request, networkResponse.clone());
            });
            return networkResponse;
          })
          .catch((error) => {
            console.log("静态资源网络请求失败:", error);
          });

        // 如果有缓存则返回缓存，否则等待网络请求
        return cacheResponse || fetchPromise;
      })
    );
  }
});
