/**
 * 错误处理模块 - 统一管理应用中的错误处理、日志记录和用户反馈
 */

import { updateStatus } from './service-worker';
import logger from './utils/logger';

/**
 * 错误处理模块 - 统一管理应用中的错误处理、日志记录和用户反馈
 */

/**
 * 错误类型枚举
 */
export const ErrorType = {
  NETWORK: 'network', // 网络相关错误
  API: 'api', // API接口错误
  STORAGE: 'storage', // 存储相关错误
  AUTH: 'auth', // 身份验证错误
  CLIENT: 'client', // 客户端JavaScript错误
  SERVICE_WORKER: 'serviceWorker', // ServiceWorker错误
  VALIDATION: 'validation', // 数据验证错误
  PERFORMANCE: 'performance', // 性能相关错误
  UNKNOWN: 'unknown', // 未知错误
};

/**
 * 错误级别枚举
 */
export const ErrorSeverity = {
  DEBUG: 'debug', // 调试信息
  INFO: 'info', // 一般信息
  WARNING: 'warning', // 警告信息
  ERROR: 'error', // 错误信息
  CRITICAL: 'critical', // 严重错误
};

/**
 * 错误来源枚举
 */
export const ErrorSource = {
  APP: 'app', // 应用代码
  THIRD_PARTY: 'thirdParty', // 第三方库
  BROWSER: 'browser', // 浏览器兼容性
  NETWORK: 'network', // 网络请求
  USER_ACTION: 'userAction', // 用户操作
};

/**
 * 错误处理类 - 负责全局错误捕获、分类、记录和用户通知
 */
class ErrorHandler {
  constructor() {
    this.isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    this.enableLogging = true;
    this.unhandledErrors = new Set(); // 用于去重
    this.maxErrorNotifications = 5; // 限制错误通知的数量
    this.notificationCount = 0;
    this.errorHistory = [];
    this.maxHistorySize = 100; // 限制历史记录大小
    this.isInitialized = false;
    this.eventListeners = [];
    this.errorReportingEndpoint = '/api/error-reports';
  }

  /**
   * 初始化全局错误处理
   * @param {boolean} forceDevelopment - 强制设置为开发环境
   */
  initGlobalErrorHandling(forceDevelopment = null) {
    if (this.isInitialized) {
      logger.warn('错误处理已初始化，避免重复初始化');
      return;
    }

    // 允许强制设置开发环境
    if (forceDevelopment !== null) {
      this.isDevelopment = forceDevelopment;
    }

    // 处理未捕获的异常
    const handleGlobalError = event => {
      this.handleError(event.error || new Error('未捕获异常'), ErrorType.CLIENT, ErrorSeverity.CRITICAL, {
        source: ErrorSource.APP,
        context: 'Global',
      });
    };
    window.addEventListener('error', handleGlobalError);
    this.eventListeners.push({ target: window, type: 'error', listener: handleGlobalError });

    // 处理未捕获的Promise拒绝
    const handlePromiseRejection = event => {
      this.handleError(event.reason || new Error('未捕获的Promise拒绝'), ErrorType.CLIENT, ErrorSeverity.ERROR, {
        source: ErrorSource.APP,
        context: 'Promise',
      });
    };
    window.addEventListener('unhandledrejection', handlePromiseRejection);
    this.eventListeners.push({ target: window, type: 'unhandledrejection', listener: handlePromiseRejection });

    // 捕获Service Worker错误
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      const handleSWMessage = event => {
        if (event.data && event.data.type === 'ERROR') {
          this.handleError(
            new Error(event.data.message),
            ErrorType.SERVICE_WORKER,
            ErrorSeverity.ERROR,
            {
              source: ErrorSource.APP,
              context: 'ServiceWorker',
            },
          );
        }
      };
      navigator.serviceWorker.addEventListener('message', handleSWMessage);
      this.eventListeners.push({ target: navigator.serviceWorker, type: 'message', listener: handleSWMessage });
    }

    // 监听页面卸载事件，清理资源
    const handleUnload = () => {
      this.cleanup();
    };
    window.addEventListener('beforeunload', handleUnload);
    this.eventListeners.push({ target: window, type: 'beforeunload', listener: handleUnload });

    this.isInitialized = true;
    logger.info('全局错误处理已初始化');
  }

  /**
   * 清理资源
   */
  cleanup() {
    // 移除所有事件监听器
    this.eventListeners.forEach(({ target, type, listener }) => {
      try {
        target.removeEventListener(type, listener);
      } catch (error) {
        logger.warn('移除事件监听器时出错:', error);
      }
    });
    this.eventListeners = [];
    this.isInitialized = false;
  }

  /**
   * 统一错误处理方法
   * @param {Error|string|Object} error - 错误对象、错误信息或对象
   * @param {string} type - 错误类型
   * @param {string} severity - 错误级别
   * @param {Object} context - 错误上下文信息
   * @returns {Object} 标准化的错误信息
   */
  handleError(error, type = ErrorType.UNKNOWN, severity = ErrorSeverity.ERROR, context = {}) {
    try {
      // 标准化错误
      const normalizedError = this.normalizeError(error);

      // 创建错误信息
      const errorInfo = this.createErrorInfo(normalizedError, type, severity, context);

      // 记录错误日志
      this.logError(errorInfo);

      // 根据错误级别和类型进行处理
      this.processError(errorInfo);

      // 返回标准化的错误信息，便于调用者使用
      return errorInfo;
    } catch (handlingError) {
      logger.error('处理错误时发生错误:', handlingError);
      // 在错误处理失败的情况下，返回一个简单的错误信息
      return {
        id: 'error-handler-failure',
        message: '处理错误时发生内部错误',
        type: ErrorType.CLIENT,
        severity: ErrorSeverity.CRITICAL,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * 标准化错误对象
   * @param {Error|string|Object} error - 错误对象或消息
   * @returns {Error} 标准化的错误对象
   */
  normalizeError(error) {
    if (!error) {
      return new Error('未知错误');
    }

    if (typeof error === 'string') {
      return new Error(error);
    }

    if (error instanceof Error) {
      return error;
    }

    // 处理Fetch API的Response错误
    if (error.status && error.statusText) {
      const httpError = new Error(`HTTP错误: ${error.status} ${error.statusText}`);
      httpError.status = error.status;
      httpError.statusText = error.statusText;
      httpError.originalError = error;
      return httpError;
    }

    // 处理其他类型的对象
    const objError = new Error(error.message || JSON.stringify(error));
    objError.originalError = error;
    return objError;
  }

  /**
   * 创建标准化的错误信息对象
   */
  createErrorInfo(error, type, severity, context) {
    // 增强上下文信息
    const enhancedContext = {
      url: window.location.href,
      userAgent: navigator.userAgent,
      screenSize: `${window.screen.width}x${window.screen.height}`,
      viewportSize: `${window.innerWidth}x${window.innerHeight}`,
      isOnline: navigator.onLine,
      ...context,
    };

    // 如果是网络错误，添加网络信息
    if (type === ErrorType.NETWORK && 'connection' in navigator) {
      const { effectiveType, rtt, downlink } = navigator.connection;
      enhancedContext.networkInfo = {
        effectiveType,
        rtt,
        downlink,
      };
    }

    return {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
      message: error.message || '未知错误',
      stack: error.stack || null,
      type,
      severity,
      timestamp: new Date().toISOString(),
      context: enhancedContext,
      originalError: error.originalError || null,
    };
  }

  /**
   * 记录错误日志
   */
  logError(errorInfo) {
    if (!this.enableLogging) return;

    const {
      severity, message, type, stack, context,
    } = errorInfo;

    // 添加到错误历史
    this.addToErrorHistory(errorInfo);

    // 根据错误级别使用不同的日志方法
    switch (severity) {
      case ErrorSeverity.DEBUG:
        if (this.isDevelopment) {
          logger.debug(`[DEBUG] [${type}] ${message}`);
          if (context) logger.debug('上下文:', context);
        }
        break;
      case ErrorSeverity.INFO:
        if (this.isDevelopment) {
          logger.info(`[INFO] [${type}] ${message}`);
          if (context) logger.info('上下文:', context);
        }
        break;
      case ErrorSeverity.WARNING:
        logger.warn(`[WARNING] [${type}] ${message}`);
        if (context) logger.warn('上下文:', context);
        break;
      case ErrorSeverity.ERROR:
        logger.error(`[ERROR] [${type}] ${message}`);
        if (context) logger.error('上下文:', context);
        if (stack) logger.error(stack);
        break;
      case ErrorSeverity.CRITICAL:
        logger.error(`[CRITICAL] [${type}] ${message}`);
        if (context) logger.error('上下文:', context);
        if (stack) logger.error(stack);
        // 对于严重错误，发送到服务器
        this.sendErrorToServer(errorInfo);
        break;
      default:
        // 处理未知的错误级别
        logger.error(`[UNKNOWN_SEVERITY] [${type}] ${message}`);
        if (context) logger.error('上下文:', context);
        if (stack) logger.error(stack);
        break;
    }
  }

  /**
   * 添加错误到历史记录
   * @param {Object} errorInfo - 错误信息
   */
  addToErrorHistory(errorInfo) {
    this.errorHistory.push(errorInfo);
    // 保持历史记录大小
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory.shift();
    }
  }

  /**
   * 获取错误历史记录
   * @param {Object} filters - 过滤条件
   * @returns {Array} 错误历史记录
   */
  getErrorHistory(filters = {}) {
    if (!filters) return this.errorHistory;

    return this.errorHistory.filter(error => {
      let matches = true;

      if (filters.type && error.type !== filters.type) {
        matches = false;
      }

      if (filters.severity && error.severity !== filters.severity) {
        matches = false;
      }

      if (filters.startTime && new Date(error.timestamp) < new Date(filters.startTime)) {
        matches = false;
      }

      if (filters.endTime && new Date(error.timestamp) > new Date(filters.endTime)) {
        matches = false;
      }

      return matches;
    });
  }

  /**
   * 根据错误类型和级别进行处理
   */
  processError(errorInfo) {
    const {
      severity, type, message,
    } = errorInfo;

    // 生成错误标识，用于去重
    const errorKey = `${type}-${message.substring(0, 50)}`;

    // 检查是否已经显示过相同的错误通知
    if (this.unhandledErrors.has(errorKey)) {
      return;
    }

    this.unhandledErrors.add(errorKey);

    // 更新Service Worker状态
    if (severity >= ErrorSeverity.ERROR) {
      try {
        updateStatus(`${this.getErrorSeverityLabel(severity)}: ${message}`);
      } catch (err) {
        // 忽略更新状态时的错误
      }
    }

    // 在开发环境也显示关键错误的通知
    if (severity >= ErrorSeverity.ERROR) {
      // 根据错误类型和严重程度显示不同的用户提示
      const userMessage = this.getUserFriendlyMessage(type, severity, message);
      if (userMessage) {
        this.showUserNotification(userMessage, type, severity);
      }
    }
  }

  /**
   * 获取用户友好的错误消息
   * @param {string} type - 错误类型
   * @param {string} severity - 错误级别
   * @param {string} originalMessage - 原始错误消息
   * @returns {string} 用户友好的消息
   */
  getUserFriendlyMessage(type, severity, originalMessage) {
    // 在开发环境显示更详细的信息
    if (this.isDevelopment && severity >= ErrorSeverity.ERROR) {
      return `${this.getErrorTypeLabel(type)}: ${originalMessage}`;
    }

    // 生产环境显示通用的友好消息
    switch (type) {
      case ErrorType.NETWORK:
        return '网络连接出现问题，请检查您的网络设置。';
      case ErrorType.API:
        return '服务器暂时无法响应，请稍后再试。';
      case ErrorType.STORAGE:
        return '本地存储出现问题，部分功能可能无法使用。';
      case ErrorType.AUTH:
        return '请重新登录以继续使用。';
      case ErrorType.SERVICE_WORKER:
        return '应用更新服务出现问题，可能需要刷新页面。';
      case ErrorType.VALIDATION:
        return '请检查您输入的数据是否正确。';
      default:
        if (severity >= ErrorSeverity.CRITICAL) {
          return '应用遇到了问题，我们正在努力修复。';
        }
        return null;
    }
  }

  /**
   * 获取错误类型的可读标签
   * @param {string} type - 错误类型
   * @returns {string} 可读标签
   */
  getErrorTypeLabel(type) {
    const labels = {
      [ErrorType.NETWORK]: '网络错误',
      [ErrorType.API]: '服务错误',
      [ErrorType.STORAGE]: '存储错误',
      [ErrorType.AUTH]: '认证错误',
      [ErrorType.CLIENT]: '客户端错误',
      [ErrorType.SERVICE_WORKER]: '服务工作线程错误',
      [ErrorType.VALIDATION]: '验证错误',
      [ErrorType.PERFORMANCE]: '性能问题',
      [ErrorType.UNKNOWN]: '未知错误',
    };
    return labels[type] || type;
  }

  /**
   * 获取错误级别的可读标签
   * @param {string} severity - 错误级别
   * @returns {string} 可读标签
   */
  getErrorSeverityLabel(severity) {
    const labels = {
      [ErrorSeverity.DEBUG]: '调试',
      [ErrorSeverity.INFO]: '信息',
      [ErrorSeverity.WARNING]: '警告',
      [ErrorSeverity.ERROR]: '错误',
      [ErrorSeverity.CRITICAL]: '严重错误',
    };
    return labels[severity] || severity;
  }

  /**
   * 显示用户通知
   * @param {string} message - 通知消息
   * @param {string} type - 错误类型
   * @param {string} severity - 错误级别
   */
  showUserNotification(message, type = ErrorType.UNKNOWN, severity = ErrorSeverity.ERROR) {
    // 限制通知数量
    if (this.notificationCount >= this.maxErrorNotifications) {
      logger.warn('已达到最大错误通知数量');
      return;
    }

    // 创建新的通知元素（而非复用）
    const notificationElement = document.createElement('div');
    notificationElement.className = `error-notification notification-${type} notification-${severity}`;

    // 生成唯一ID
    const notificationId = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    notificationElement.id = notificationId;

    // 根据错误类型和严重性设置不同的样式
    let icon = '⚠️';
    let bgColor = '#f44336';
    let borderColor = '#d32f2f';
    const textColor = 'white';

    switch (severity) {
      case ErrorSeverity.CRITICAL:
        icon = '💥';
        bgColor = '#d32f2f';
        borderColor = '#b71c1c';
        break;
      case ErrorSeverity.ERROR:
        icon = '🔴';
        bgColor = '#f44336';
        borderColor = '#d32f2f';
        break;
      case ErrorSeverity.WARNING:
        icon = '⚠️';
        bgColor = '#ff9800';
        borderColor = '#f57c00';
        break;
      case ErrorSeverity.INFO:
        icon = 'ℹ️';
        bgColor = '#2196f3';
        borderColor = '#1976d2';
        break;
      default:
        icon = '❓';
        bgColor = '#757575';
        borderColor = '#616161';
    }

    // 设置通知内容
    notificationElement.innerHTML = `
      <div class="notification-icon">${icon}</div>
      <div class="notification-content">
        <div class="notification-message">${message}</div>
        <div class="notification-type">${this.getErrorTypeLabel(type)}</div>
      </div>
      <button class="notification-close">✕</button>
    `;

    // 添加内联样式
    notificationElement.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      max-width: 400px;
      min-width: 250px;
      padding: 12px 16px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      background-color: ${bgColor};
      color: ${textColor};
      border: 1px solid ${borderColor};
      display: flex;
      align-items: flex-start;
      gap: 12px;
      z-index: 9999;
      opacity: 0;
      transform: translateX(100%);
      transition: opacity 0.3s ease, transform 0.3s ease;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    `;

    // 设置子元素样式
    const iconElement = notificationElement.querySelector('.notification-icon');
    iconElement.style.cssText = 'font-size: 20px; flex-shrink: 0; margin-top: 2px;';

    const contentElement = notificationElement.querySelector('.notification-content');
    contentElement.style.cssText = 'flex-grow: 1; overflow: hidden;';

    const messageElement = notificationElement.querySelector('.notification-message');
    messageElement.style.cssText = 'font-size: 14px; font-weight: 500; margin-bottom: 4px; line-height: 1.4;';

    const typeElement = notificationElement.querySelector('.notification-type');
    typeElement.style.cssText = 'font-size: 12px; opacity: 0.85;';

    const closeButton = notificationElement.querySelector('.notification-close');
    closeButton.style.cssText = `
      background: none;
      border: none;
      font-size: 16px;
      cursor: pointer;
      color: ${textColor};
      opacity: 0.7;
      transition: opacity 0.2s;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    `;

    // 添加关闭按钮事件
    closeButton.addEventListener('mouseenter', () => {
      closeButton.style.opacity = '1';
    });

    closeButton.addEventListener('mouseleave', () => {
      closeButton.style.opacity = '0.7';
    });

    closeButton.addEventListener('click', () => {
      this.removeNotification(notificationElement);
    });

    // 添加点击事件，点击通知本身也可以关闭
    notificationElement.addEventListener('click', event => {
      if (event.target !== closeButton && !closeButton.contains(event.target)) {
        this.removeNotification(notificationElement);
      }
    });

    // 添加到页面
    document.body.appendChild(notificationElement);
    this.notificationCount++;

    // 显示通知动画
    setTimeout(() => {
      notificationElement.style.opacity = '1';
      notificationElement.style.transform = 'translateX(0)';
    }, 10);

    // 自动移除通知（严重错误保持时间更长）
    const duration = severity === ErrorSeverity.CRITICAL ? 10000 : 5000;
    setTimeout(() => {
      this.removeNotification(notificationElement);
    }, duration);
  }

  /**
   * 移除通知元素
   * @param {HTMLElement} notificationElement - 通知元素
   */
  removeNotification(notificationElement) {
    if (!notificationElement) return;

    // 动画移除
    const element = notificationElement;
    element.style.opacity = '0';
    element.style.transform = 'translateX(100%)';

    setTimeout(() => {
      if (notificationElement.parentNode) {
        notificationElement.parentNode.removeChild(notificationElement);
      }
      this.notificationCount = Math.max(0, this.notificationCount - 1);
    }, 300);
  }

  /**
   * 发送错误到服务器
   */
  async sendErrorToServer(errorInfo) {
    // 在开发环境下不发送错误报告
    if (this.isDevelopment) {
      logger.info('开发环境下不发送错误报告:', errorInfo);
      return;
    }

    try {
      // 准备要发送的数据
      const reportData = {
        ...errorInfo,
        // 添加用户信息（注意隐私保护）
        userId: localStorage.getItem('userId') || 'anonymous',
        sessionId: localStorage.getItem('sessionId') || this.generateSessionId(),
        // 移除可能包含敏感信息的原始错误
        originalError: null,
      };

      // 使用navigator.sendBeacon优先，因为它更可靠，尤其是在页面卸载时
      if ('sendBeacon' in navigator) {
        const blob = new Blob([JSON.stringify(reportData)], { type: 'application/json' });
        const success = navigator.sendBeacon(this.errorReportingEndpoint, blob);
        if (success) {
          logger.info('错误报告已通过sendBeacon发送');
          return;
        }
        logger.warn('sendBeacon发送失败，将尝试使用fetch');
      }

      // 如果sendBeacon不可用或失败，回退到fetch
      await fetch(this.errorReportingEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData),
        keepalive: true, // 允许请求在页面卸载后继续
      });

      logger.info('错误报告已通过fetch发送');
    } catch (error) {
      logger.error('发送错误报告失败:', error);
      // 发送失败时，可以尝试存储到本地，等待网络恢复后重试
      this.storeFailedReportLocally(errorInfo);
    }
  }

  /**
   * 生成会话ID
   * @returns {string} 会话ID
   */
  generateSessionId() {
    const sessionId = Date.now().toString(36) + Math.random().toString(36).substr(2);
    try {
      localStorage.setItem('sessionId', sessionId);
    } catch (e) {
      // 如果localStorage不可用，忽略错误
    }
    return sessionId;
  }

  /**
   * 将失败的报告存储到本地
   * @param {Object} errorInfo - 错误信息
   */
  storeFailedReportLocally(errorInfo) {
    try {
      // 尝试使用localStorage存储
      const failedReports = JSON.parse(localStorage.getItem('failedErrorReports') || '[]');
      failedReports.push(errorInfo);
      // 限制存储的报告数量
      if (failedReports.length > 20) {
        failedReports.splice(0, failedReports.length - 20);
      }
      localStorage.setItem('failedErrorReports', JSON.stringify(failedReports));
    } catch (e) {
      logger.error('存储失败的错误报告时出错:', e);
    }
  }

  /**
   * 尝试发送本地存储的失败报告
   */
  async sendStoredReports() {
    try {
      const failedReports = JSON.parse(localStorage.getItem('failedErrorReports') || '[]');
      if (failedReports.length === 0) return;

      // 顺序发送所有报告，避免循环中使用await
      let index = 0;
      const sendNextReport = async () => {
        if (index >= failedReports.length) {
          // 所有报告发送成功，清空存储
          localStorage.removeItem('failedErrorReports');
          return;
        }

        try {
          await fetch(this.errorReportingEndpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(failedReports[index]),
          });
          index++;
          // 递归调用发送下一个报告
          await sendNextReport();
        } catch (e) {
          logger.error('发送存储的错误报告失败:', e);
          // 如果某个报告发送失败，保留其余报告
          const remainingReports = failedReports.slice(index + 1);
          localStorage.setItem('failedErrorReports', JSON.stringify(remainingReports));
        }
      };

      // 开始发送过程
      await sendNextReport();
    } catch (e) {
      logger.error('发送存储的错误报告时出错:', e);
    }
  }
}

// 创建单例实例
const errorHandler = new ErrorHandler();

export default errorHandler;
export { ErrorHandler };
