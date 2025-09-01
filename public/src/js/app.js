// 当前缓存版本显示
const currentVersion = 'v2.1';
document.getElementById('cacheVersion').textContent = currentVersion;

// 检查浏览器是否支持Service Worker
if ('serviceWorker' in navigator) {
  // 注册Service Worker
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.min.js')
      .then(registration => {
        console.log('Service Worker 注册成功:', registration);
        
        // 检查网络状态
        checkNetworkStatus();
        
        // 监听更新事件
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // 更新可用
                console.log('发现新的应用版本，等待更新');
                document.getElementById('updatePrompt').style.display = 'block';
              } else {
                // 首次安装
                console.log('首次安装Service Worker');
                document.getElementById('statusBar').textContent = '应用已缓存，可离线使用';
              }
            }
          });
        });
      })
      .catch(error => {
        console.error('Service Worker注册失败:', error);
        document.getElementById('statusBar').textContent = '缓存功能不可用';
      });
  });

  // 监听控制变更事件
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    console.log('Service Worker已更新，刷新页面');
    window.location.reload();
  });

  // 更新按钮点击事件
  document.getElementById('updateButton').addEventListener('click', () => {
    if (navigator.serviceWorker.controller) {
      console.log('触发应用更新');
      navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
      document.getElementById('updatePrompt').innerHTML = '<p>更新中...</p>';
    }
  });

} else {
  console.warn('浏览器不支持Service Worker');
  document.getElementById('statusBar').textContent = '浏览器不支持缓存功能';
}

// 检查网络状态
function checkNetworkStatus() {
  // 初始检查
  updateNetworkStatus();
  // 监听网络状态变化
  window.addEventListener('online', updateNetworkStatus);
  window.addEventListener('offline', updateNetworkStatus);
}

// 更新网络状态显示
function updateNetworkStatus() {
  const statusBar = document.getElementById('statusBar');
  if (navigator.onLine) {
    statusBar.textContent = '在线 - 可获取最新内容';
    statusBar.className = 'status-bar online';
  } else {
    statusBar.textContent = '离线 - 使用缓存内容';
    statusBar.className = 'status-bar offline';
  }
}

// 加载示例数据
function loadData() {
  fetch('/mock-data.json')
    .then((response) => {
      if (!response.ok) {
        throw new Error('网络响应错误');
      }
      return response.json();
    })
    .then((data) => {
      const contentDiv = document.getElementById('appContent');
      contentDiv.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
    })
    .catch((error) => {
      console.error('加载数据失败:', error);
      // 使用备用数据
      const mockData = {
        "app": "PWA + Workbox 示例应用",
        "version": "v2.1",
        "status": "使用备用数据",
        "features": [
          "离线缓存",
          "自动更新",
          "后台同步",
          "安装到桌面",
          "网络状态检测"
        ],
        "lastUpdated": new Date().toISOString()
      };
      document.getElementById('appContent').innerHTML =
        `<pre>${JSON.stringify(mockData, null, 2)}</pre>`;
    });
}

// 页面加载完成后加载数据
window.addEventListener('DOMContentLoaded', loadData);
