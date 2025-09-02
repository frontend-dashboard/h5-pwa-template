// Service Worker 管理模块
import { appConfig } from './app-main.js';

/**
 * 注册Service Worker
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    console.warn('浏览器不支持Service Worker');
    return Promise.reject(new Error('浏览器不支持Service Worker'));
  }

  return navigator.serviceWorker.register('/sw.js')
    .then(registration => {
      console.log('Service Worker 注册成功:', registration);
      setupUpdateCheck(registration);
      setupUpdateButton();
      return registration;
    })
    .catch(error => {
      console.error('Service Worker注册失败:', error);
      throw error;
    });
}

/**
 * 设置更新检查
 */
function setupUpdateCheck(registration) {
  // 添加同步结果处理
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data && event.data.type === 'SYNC_RESULTS') {
      handleSyncResults(event.data.data);
    }
  });
  registration.addEventListener('updatefound', () => {
    const newWorker = registration.installing;

    newWorker.addEventListener('statechange', () => {
      if (newWorker.state === 'installed') {
        if (navigator.serviceWorker.controller) {
          console.log('发现新的应用版本，等待更新');
          document.getElementById('updatePrompt').style.display = 'block';
        } else {
          console.log('首次安装Service Worker');
          updateStatus('应用已缓存，可离线使用');
        }
      }
    });
  });

  // 仅在生产环境下自动刷新页面，避免开发环境中的刷新循环
  if (!appConfig.isDevelopment) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      console.log('Service Worker已更新，刷新页面');
      window.location.reload();
    });
  }
}

/**
 * 设置更新按钮
 */
function setupUpdateButton() {
  document.getElementById('updateButton').addEventListener('click', () => {
    if (navigator.serviceWorker.controller) {
      console.log('触发应用更新');
      navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
      document.getElementById('updatePrompt').innerHTML = '<p>更新中...</p>';
    }
  });
}

/**
 * 清除所有缓存
 */
export function clearAllCaches() {
  if (!('caches' in window)) {
    console.warn('浏览器不支持Cache API');
    return Promise.resolve();
  }

  return caches.keys()
    .then(cacheKeys => Promise.all(cacheKeys.map(key => caches.delete(key))))
    .then(() => {
      console.log('缓存已清除');
      updateStatus('缓存已清除，刷新页面...');
      setTimeout(() => window.location.reload(), 1000);
    })
    .catch(error => {
      console.error('清除缓存失败:', error);
    });
}

/**
 * 注销所有Service Worker
 */
export function unregisterAllServiceWorkers() {
  if (!('serviceWorker' in navigator)) {
    return Promise.resolve();
  }

  return navigator.serviceWorker.getRegistrations()
    .then(registrations => Promise.all(registrations.map(registration => registration.unregister())))
    .then(() => {
      console.log('已注销所有Service Worker');
    })
    .catch(error => {
      console.error('注销Service Worker失败:', error);
    });
}

/**
 * 请求后台同步
 */
export function requestBackgroundSync(tag = 'apiQueue') {
  if (!('serviceWorker' in navigator && 'SyncManager' in window)) {
    console.warn('浏览器不支持后台同步功能');
    return Promise.reject(new Error('浏览器不支持后台同步功能'));
  }

  return navigator.serviceWorker.ready
    .then(registration => {
      return registration.sync.register(tag);
    })
    .then(() => {
      console.log(`后台同步请求已注册: ${tag}`);
      updateStatus(`后台同步请求已注册，网络恢复时将自动同步`);
    })
    .catch(error => {
      console.error('注册后台同步请求失败:', error);
      throw error;
    });
}

/**
 * 处理同步结果
 */
function handleSyncResults(results) {
  console.log('收到同步结果:', results);
  
  if (results.type === 'dataSync') {
    if (results.success) {
      updateStatus(results.message || '数据同步成功');
    } else {
      updateStatus('数据同步失败');
    }
    return;
  }
  
  // 处理API请求同步结果
  if (results.successful !== undefined || results.failed !== undefined) {
    let message = '';
    
    if (results.successful > 0 && results.failed === 0) {
      message = `所有 ${results.successful} 个请求同步成功`;
    } else if (results.successful > 0 && results.failed > 0) {
      message = `${results.successful} 个请求同步成功，${results.failed} 个请求同步失败`;
    } else if (results.failed > 0) {
      message = `所有 ${results.failed} 个请求同步失败，请稍后重试`;
    } else {
      message = '没有需要同步的请求';
    }
    
    updateStatus(message);
  }
}

/**
 * 更新状态显示
 */
export function updateStatus(message) {
  const statusBar = document.getElementById('statusBar');
  if (statusBar) {
    statusBar.textContent = message;
  }
}
