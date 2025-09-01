// 使用Workbox Window库
import { Workbox } from 'https://storage.googleapis.com/workbox-cdn/releases/7.3.0/workbox-window.prod.mjs';

// 当前缓存版本显示
const currentVersion = 'v2.1';
document.getElementById('cacheVersion').textContent = currentVersion;

// 初始化Workbox
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // 注册Service Worker
      const wb = new Workbox('/sw.js');
      
      // 监听安装事件
      wb.addEventListener('installed', (event) => {
        console.log('Service Worker已安装', event);
        
        // 如果是首次安装
        if (!event.isUpdate) {
          console.log('首次安装Service Worker');
          document.getElementById('statusBar').textContent = '应用已缓存，可离线使用';
        }
      });
      
      // 监听更新可用事件
      wb.addEventListener('waiting', () => {
        console.log('发现新的应用版本，等待更新');
        // 显示更新提示
        document.getElementById('updatePrompt').style.display = 'block';
      });
      
      // 监听控制器变化(新SW激活)
      wb.addEventListener('controlling', () => {
        console.log('Service Worker已更新，刷新页面');
        window.location.reload();
      });
      
      // 绑定更新按钮点击事件
      document.getElementById('updateButton').addEventListener('click', () => {
        console.log('触发应用更新');
        // 通知Service Worker跳过等待状态
        wb.messageSkipWaiting();
        // 显示更新中提示
        document.getElementById('updatePrompt').innerHTML = '<p>更新中...</p>';
      });
      
      // 注册Service Worker
      await wb.register();
      console.log('Service Worker注册成功');
      
      // 检查网络状态
      checkNetworkStatus();
      
    } catch (error) {
      console.error('Service Worker注册失败:', error);
      document.getElementById('statusBar').textContent = '缓存功能不可用';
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
