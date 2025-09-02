// Service Worker 管理模块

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

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    console.log('Service Worker已更新，刷新页面');
    window.location.reload();
  });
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
    .then(cacheKeys => {
      return Promise.all(cacheKeys.map(key => caches.delete(key)));
    })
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
    .then(registrations => {
      return Promise.all(registrations.map(registration => registration.unregister()));
    })
    .then(() => {
      console.log('已注销所有Service Worker');
    })
    .catch(error => {
      console.error('注销Service Worker失败:', error);
    });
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