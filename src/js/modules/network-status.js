// 网络状态管理模块

/**
 * 初始化网络状态检测
 */
export function initNetworkStatus() {
  // 初始检查
  updateNetworkStatus();
  
  // 监听网络状态变化事件
  window.addEventListener('online', updateNetworkStatus);
  window.addEventListener('offline', updateNetworkStatus);
}

/**
 * 更新网络状态显示
 */
export function updateNetworkStatus() {
  const statusBar = document.getElementById('statusBar');
  if (!statusBar) return;
  
  if (navigator.onLine) {
    statusBar.textContent = '在线 - 可获取最新内容';
    statusBar.className = 'status-bar online';
  } else {
    statusBar.textContent = '离线 - 使用缓存内容';
    statusBar.className = 'status-bar offline';
  }
}

/**
 * 检查网络连接状态
 * @returns {boolean} 当前是否在线
 */
export function isOnline() {
  return navigator.onLine;
}

/**
 * 检查网络连接状态
 * @returns {Promise<boolean>} 网络是否连接
 */
export function checkNetworkStatus() {
  // 使用navigator.onLine API检查基本网络连接状态
  // 这是一个更轻量级的方法，不需要发送实际的HTTP请求
  return Promise.resolve(navigator.onLine);
}

/**
 * 定期检查网络连接状态
 * @param {number} interval - 检查间隔（毫秒）
 * @param {function(boolean)} callback - 状态变化回调函数
 * @returns {number} 定时器ID，用于清除
 */
export function setupPeriodicNetworkCheck(interval = 5000, callback) {
  let lastStatus = null;
  
  function performCheck() {
    checkNetworkStatus().then(isConnected => {
      // 只有状态变化时才调用回调
      if (lastStatus !== isConnected && callback) {
        callback(isConnected);
        lastStatus = isConnected;
      }
    });
  }
  
  // 立即执行一次检查
  performCheck();
  
  // 设置定期检查
  return setInterval(performCheck, interval);
}

// 保持向后兼容性
export function setupPeriodicServerCheck(interval = 5000, callback) {
  console.warn('setupPeriodicServerCheck is deprecated. Use setupPeriodicNetworkCheck instead.');
  return setupPeriodicNetworkCheck(interval, callback);
}