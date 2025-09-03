// 网络状态管理模块

/**
 * 网络状态监控模块 - 提供网络连接状态检测、监控和用户通知
 */

// 导入logger模块用于环境感知的日志记录
import logger from './utils/logger';

// 存储当前网络状态
const currentStatus = {
  isOnline: navigator.onLine,
  lastChanged: Date.now(),
  isStable: true,
  changeCount: 0,
  lastCheckTime: null,
  effectiveType: null,
  rtt: null,
  downlink: null,
};

// 存储状态变更的回调函数
// 这个变量目前没有被使用，但保留以备将来扩展
// const statusChangeCallbacks = new Set();

/**
 * 初始化网络状态监控
 * @param {Object} options - 配置选项
 * @param {boolean} options.enablePeriodicCheck - 是否启用定期检查
 * @param {number} options.checkInterval - 定期检查间隔(毫秒)
 * @returns {boolean} 初始化是否成功
 */
export function initNetworkStatus(options = {}) {
  const { enablePeriodicCheck = true, checkInterval = 30000 } = options;

  if (!('onLine' in navigator)) {
    logger.warn('浏览器不支持网络状态检测');
    return false;
  }

  // 初始状态更新
  updateNetworkStatus(true);

  // 监听在线/离线事件
  window.addEventListener('online', () => updateNetworkStatus());
  window.addEventListener('offline', () => updateNetworkStatus());

  // 监听网络连接信息变化
  if ('connection' in navigator) {
    navigator.connection.addEventListener('change', updateNetworkConnectionInfo);
    updateNetworkConnectionInfo(); // 初始获取连接信息
  }

  // 设置定期网络检查
  if (enablePeriodicCheck) {
    setupPeriodicNetworkCheck(checkInterval);
  }

  logger.info('网络状态监控已初始化');
  return true;
}

/**
 * 更新网络状态
 * @param {boolean} _isInitial - 是否为初始更新（前缀下划线表示当前未使用，但保留以备将来使用）
 */
export function updateNetworkStatus(_isInitial = false) {
  const previousStatus = currentStatus.isOnline;
  const newStatus = navigator.onLine;
  const now = Date.now();

  // 如果状态发生变化
  if (previousStatus !== newStatus) {
    currentStatus.isOnline = newStatus;
    currentStatus.lastChanged = now;
    currentStatus.changeCount++;

    // 检查稳定性（短时间内频繁变化表示不稳定）
    if (currentStatus.changeCount > 3 && now - currentStatus.lastChanged < 30000) {
      currentStatus.isStable = false;
    } else {
      currentStatus.isStable = true;
    }

    // 更新DOM状态显示
    updateNetworkStatusUI(newStatus);

    // 触发所有回调 - 暂时注释，因为函数未定义
    // notifyStatusChange();

    // 显示用户通知 - 暂时注释，因为函数未定义
    // if (!_isInitial) {
    //   showNetworkStatusNotification(newStatus);
    // }

    // 记录日志
    logger.info(`网络状态: ${newStatus ? '在线' : '离线'}`);
  }
}

/**
 * 更新网络连接信息
 */
export function updateNetworkConnectionInfo() {
  if (!('connection' in navigator)) return;

  const { connection } = navigator;
  currentStatus.effectiveType = connection.effectiveType;
  currentStatus.rtt = connection.rtt;
  currentStatus.downlink = connection.downlink;

  logger.info(
    `网络连接信息: ${connection.effectiveType}, `
    + `RTT: ${connection.rtt}ms, 下行速度: ${connection.downlink}Mbps`,
  );
}

/**
 * 更新网络状态UI显示
 * @param {boolean} onlineStatus - 是否在线（重命名避免与isOnline函数冲突）
 */
export function updateNetworkStatusUI(onlineStatus) {
  const statusBar = document.getElementById('statusBar');
  if (!statusBar) return;

  if (onlineStatus) {
    statusBar.textContent = '在线 - 可获取最新内容';
    statusBar.className = 'status-bar online';
    // 添加在线动画效果
    statusBar.style.transition = 'all 0.3s ease';
    statusBar.style.backgroundColor = '#4CAF50';
  } else {
    statusBar.textContent = '离线 - 使用缓存内容';
    statusBar.className = 'status-bar offline';
    // 添加离线动画效果
    statusBar.style.transition = 'all 0.3s ease';
    statusBar.style.backgroundColor = '#f44336';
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
 * 检查服务器连接
 * @param {string} url - 检查URL
 * @param {number} timeout - 超时时间(毫秒)
 * @returns {Promise<boolean>} 是否连接成功
 */
export async function checkServerConnection(url = '/ping', timeout = 5000) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-cache',
      credentials: 'omit',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    logger.error('服务器连接检查错误:', error);
    return false;
  }
}

/**
 * 定期检查网络连接状态
 * @param {number} interval - 检查间隔（毫秒）
 * @param {function(boolean)} callback - 状态变化回调函数
 * @param {Object} options - 配置选项
 * @returns {number} 定时器ID，用于清除
 */
export function setupPeriodicNetworkCheck(interval = 30000, callback, options = {}) {
  const { enableStabilityCheck = false } = options;
  let lastStatus = null;

  function performCheck() {
    let checkPromise = Promise.resolve(navigator.onLine);

    // 仅在启用稳定性检查时执行网络稳定性请求
    if (enableStabilityCheck) {
      checkPromise = networkStatusMonitor
        .checkNetworkStability()
        .then(isStable => isStable && navigator.onLine);
    }

    checkPromise.then(isConnected => {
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
  const timerId = setInterval(performCheck, interval);

  logger.info(
    `已设置定期网络检查，间隔 ${interval}ms`
    + `${enableStabilityCheck ? ' (包含稳定性检查)' : ''}`,
  );
  return timerId;
}

// 保持向后兼容性
export function setupPeriodicServerCheck(interval = 5000, callback) {
  logger.warn('setupPeriodicServerCheck is deprecated. Use setupPeriodicNetworkCheck instead.');
  return setupPeriodicNetworkCheck(interval, callback);
}

/**
 * 网络状态监控类 - 提供高级网络状态监控功能
 */
export class NetworkStatusMonitor {
  constructor() {
    this.isOnline = navigator.onLine;
    this.listeners = new Map();
    this.eventHandlers = new Map(); // 存储事件处理函数引用，便于移除
    this.notificationOptions = {
      online: {
        title: '已连接到网络',
        body: '应用现在可以正常访问网络资源',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-192x192.png',
        tag: 'network-status',
        vibrate: [100, 50, 100],
      },
      offline: {
        title: '网络连接已断开',
        body: '应用已切换到离线模式，部分功能可能受限',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-192x192.png',
        tag: 'network-status',
        vibrate: [300, 200, 300],
      },
    };
    this.isNotificationEnabled = false;
    this.isMonitoring = false;
    this.stabilityHistory = []; // 存储稳定性检查历史
    this.maxStabilityHistory = 5; // 最大历史记录数
  }

  /**
   * 初始化网络状态监控
   * @param {Object} options - 配置选项
   * @param {boolean} options.enableConnectionInfo - 是否启用连接信息监控
   * @param {boolean} options.autoInitNotifications - 是否自动初始化通知
   */
  init(options = {}) {
    if (this.isMonitoring) {
      logger.warn('网络监控已初始化');
      return;
    }

    const { enableConnectionInfo = true, autoInitNotifications = true } = options;

    this.setupEventListeners(enableConnectionInfo);

    if (autoInitNotifications) {
      this.checkNotificationPermission();
    }

    this.isMonitoring = true;
    logger.info('网络状态监控已启动');
  }

  /**
   * 设置事件监听器
   * @param {boolean} enableConnectionInfo - 是否启用连接信息监控
   */
  setupEventListeners(enableConnectionInfo = true) {
    // 存储绑定后的事件处理函数，以便正确移除
    const onlineHandler = this.handleOnline.bind(this);
    const offlineHandler = this.handleOffline.bind(this);

    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);

    this.eventHandlers.set('online', onlineHandler);
    this.eventHandlers.set('offline', offlineHandler);

    // 监听网络连接信息变化
    if (enableConnectionInfo && 'connection' in navigator) {
      const connectionHandler = this.handleConnectionChange.bind(this);
      navigator.connection.addEventListener('change', connectionHandler);
      this.eventHandlers.set('connection', connectionHandler);
    }
  }

  /**
   * 处理网络连接恢复事件
   */
  handleOnline() {
    this.isOnline = true;
    logger.info('网络已连接');
    this.notifyStatusChange('online');
    this.triggerCallbacks('online');
  }

  /**
   * 处理网络连接断开事件
   */
  handleOffline() {
    this.isOnline = false;
    logger.info('网络已断开');
    this.notifyStatusChange('offline');
    this.triggerCallbacks('offline');
  }

  /**
   * 处理连接信息变化事件
   */
  handleConnectionChange() {
    logger.info('网络连接信息已变化');
    // 触发连接信息变化的回调
    this.triggerCallbacks('connection-change', this.getConnectionInfo());
  }

  /**
   * 检查通知权限
   * @returns {Promise<boolean>} 是否获得通知权限
   */
  async checkNotificationPermission() {
    if (!('Notification' in window)) {
      logger.warn('浏览器不支持桌面通知');
      return false;
    }

    if (Notification.permission === 'granted') {
      this.isNotificationEnabled = true;
    } else if (Notification.permission !== 'denied') {
      try {
        const permission = await Notification.requestPermission();
        this.isNotificationEnabled = permission === 'granted';
      } catch (error) {
        logger.error('请求通知权限失败:', error);
        this.isNotificationEnabled = false;
      }
    }

    return this.isNotificationEnabled;
  }

  /**
   * 发送网络状态变化通知
   * @param {string} status - 网络状态
   */
  notifyStatusChange(status) {
    if (!this.isNotificationEnabled || !('Notification' in window)) {
      return;
    }

    try {
      const notification = new Notification(
        this.notificationOptions[status].title,
        this.notificationOptions[status],
      );

      // 3秒后自动关闭通知
      setTimeout(() => notification.close(), 3000);
    } catch (error) {
      logger.error('发送网络状态通知失败:', error);
    }
  }

  /**
   * 添加状态变化监听器
   * @param {Function} callback - 回调函数
   * @param {string} id - 监听器ID（可选）
   * @returns {string} 监听器ID
   */
  addListener(callback, id = Math.random().toString(36).substr(2, 9)) {
    if (typeof callback !== 'function') {
      logger.error('回调必须是一个函数');
      throw new Error('回调必须是一个函数');
    }

    this.listeners.set(id, callback);

    // 立即使用当前状态调用回调
    try {
      callback(this.isOnline ? 'online' : 'offline', this.getConnectionInfo());
    } catch (error) {
      logger.error('执行初始回调时出错:', error);
    }

    return id;
  }

  /**
   * 移除状态变化监听器
   * @param {string} id - 监听器ID
   * @returns {boolean} 是否移除成功
   */
  removeListener(id) {
    const removed = this.listeners.delete(id);
    if (removed) {
      logger.info(`已移除监听器: ${id}`);
    }
    return removed;
  }

  /**
   * 触发所有回调函数
   * @param {string} eventType - 事件类型
   * @param {*} additionalData - 附加数据
   */
  triggerCallbacks(eventType, additionalData = null) {
    this.listeners.forEach((callback, id) => {
      try {
        callback(eventType, additionalData);
      } catch (error) {
        logger.error(`执行网络状态回调(ID: ${id})时出错:`, error);
        // 可以选择移除有问题的回调
        // this.removeListener(id);
      }
    });
  }

  /**
   * 获取当前网络状态
   * @returns {string} 网络状态
   */
  getStatus() {
    return this.isOnline ? 'online' : 'offline';
  }

  /**
   * 检查网络连接是否稳定
   * @returns {Promise<boolean>} 网络是否稳定
   */
  async checkNetworkStability() {
    try {
      // 使用fetch请求一个小的资源来测试网络稳定性
      const response = await fetch('/favicon.ico', {
        method: 'HEAD',
        cache: 'no-cache',
        signal: AbortSignal.timeout(5000), // 5秒超时
      });

      const isStable = response.ok;

      // 更新稳定性历史
      this.updateStabilityHistory(isStable);

      return isStable;
    } catch (error) {
      logger.warn('网络稳定性测试失败:', error);

      // 更新稳定性历史
      this.updateStabilityHistory(false);

      return false;
    }
  }

  /**
   * 更新稳定性历史记录
   * @param {boolean} isStable - 是否稳定
   */
  updateStabilityHistory(isStable) {
    this.stabilityHistory.push({
      timestamp: Date.now(),
      isStable,
    });

    // 保持历史记录数量在限制内
    if (this.stabilityHistory.length > this.maxStabilityHistory) {
      this.stabilityHistory.shift();
    }
  }

  /**
   * 获取稳定性历史记录
   * @returns {Array} 稳定性历史数组
   */
  getStabilityHistory() {
    return [...this.stabilityHistory]; // 返回副本避免外部修改
  }

  /**
   * 获取详细的网络信息
   * @returns {Promise<Object>} 网络信息对象
   */
  async getNetworkInfo() {
    const info = {
      isOnline: this.isOnline,
      timestamp: new Date().toISOString(),
      supported: true,
      connectionInfo: this.getConnectionInfo(),
      stabilityCheck: null,
    };

    // 添加网络稳定性检查结果
    try {
      info.stabilityCheck = {
        isStable: await this.checkNetworkStability(),
        history: this.getStabilityHistory(),
      };
    } catch (error) {
      logger.error('获取网络稳定性信息失败:', error);
      info.stabilityCheck = {
        isStable: false,
        error: error.message,
        history: [],
      };
    }

    return info;
  }

  /**
   * 获取连接信息（同步版本）
   * @returns {Object|null} 连接信息对象，如果不支持则返回null
   */
  getConnectionInfo() {
    if (!('connection' in navigator)) {
      return null;
    }

    try {
      const connection = navigator.connection
        || navigator.mozConnection
        || navigator.webkitConnection;

      return {
        type: connection.type || 'unknown',
        effectiveType: connection.effectiveType || 'unknown',
        downlink: connection.downlink || null, // Mbps
        rtt: connection.rtt || null, // ms
        saveData: connection.saveData || false,
        downlinkMax: connection.downlinkMax || null,
      };
    } catch (error) {
      logger.error('获取连接信息失败:', error);
      return null;
    }
  }

  /**
   * 请求显示网络状态通知的权限
   * @returns {Promise<boolean>} 是否获得权限
   */
  async requestNotificationPermission() {
    if (!('Notification' in window)) {
      logger.error('浏览器不支持桌面通知');
      throw new Error('浏览器不支持桌面通知');
    }

    try {
      const permission = await Notification.requestPermission();
      this.isNotificationEnabled = permission === 'granted';
      return this.isNotificationEnabled;
    } catch (error) {
      logger.error('请求通知权限失败:', error);
      throw error;
    }
  }

  /**
   * 清理资源
   */
  cleanup() {
    // 移除所有事件监听器
    this.eventHandlers.forEach((handler, eventName) => {
      if (eventName === 'connection' && 'connection' in navigator) {
        navigator.connection.removeEventListener('change', handler);
      } else {
        window.removeEventListener(eventName, handler);
      }
    });

    // 清空监听器和事件处理器
    this.listeners.clear();
    this.eventHandlers.clear();
    this.stabilityHistory = [];

    this.isMonitoring = false;
    logger.info('网络状态监控已停止');
  }

  /**
   * 检查是否支持特定的网络API
   * @param {string} apiName - API名称
   * @returns {boolean} 是否支持
   */
  static isApiSupported(apiName) {
    const apiChecks = {
      'navigator.onLine': 'onLine' in navigator,
      'navigator.connection': 'connection' in navigator,
      Notification: 'Notification' in window,
      fetch: 'fetch' in window,
    };

    return apiChecks[apiName] !== undefined ? apiChecks[apiName] : false;
  }

  /**
   * 创建简化的状态报告
   * @returns {Object} 状态报告对象
   */
  createStatusReport() {
    return {
      isOnline: this.isOnline,
      lastChecked: new Date().toISOString(),
      notificationEnabled: this.isNotificationEnabled,
      listenerCount: this.listeners.size,
      monitoringEnabled: this.isMonitoring,
    };
  }
}

// 创建单例实例
export const networkStatusMonitor = new NetworkStatusMonitor();
