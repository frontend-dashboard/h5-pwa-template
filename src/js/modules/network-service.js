/**
 * 网络服务模块 - 封装Fetch API，提供离线支持、请求重试和错误处理功能
 */

import requestQueue from './request-queue';
import errorHandler, { ErrorType, ErrorSeverity, ErrorSource } from './error-handler';
import { requestBackgroundSync } from './service-worker';
// 导入network-status模块的函数
import { isOnline } from './network-status';

// 配置常量
const DEFAULT_TIMEOUT = 10000; // 默认请求超时时间(毫秒)
const DEFAULT_MAX_RETRIES = 3; // 默认最大重试次数
const DEFAULT_RETRY_DELAY = 1000; // 默认重试延迟(毫秒)
const CACHE_EXPIRY_TIME = 300000; // 缓存过期时间(5分钟)

// 请求缓存存储
const requestCache = new Map();

// 请求跟踪器 - 用于防抖/节流
const activeRequests = new Map();

// 可重试的HTTP状态码
const RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504];

/**
    networkType: navigator.connection?.effectiveType || 'unknown',
    lastChecked: Date.now(),
  };
}

/**
 * 生成唯一的请求ID
 * @returns {string} 唯一ID
 */
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 创建缓存键
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {string} 缓存键
 */
function createCacheKey(url, options = {}) {
  const { headers = {}, method = 'GET', body } = options;
  const keyComponents = [url, method];

  // 添加headers到缓存键
  if (headers) {
    const sortedHeaders = Object.keys(headers).sort().map(key => `${key}:${headers[key]}`);
    keyComponents.push(...sortedHeaders);
  }

  // 添加body到缓存键（如果有）
  if (body && typeof body === 'string') {
    keyComponents.push(body);
  }

  return keyComponents.join('|');
}

/**
 * 获取缓存的响应
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {any|null} 缓存的响应或null
 */
function getCachedResponse(url, options = {}) {
  const cacheKey = createCacheKey(url, options);
  const cached = requestCache.get(cacheKey);

  if (!cached) {
    return null;
  }

  const now = Date.now();
  // 检查缓存是否过期
  if (now - cached.timestamp > CACHE_EXPIRY_TIME) {
    requestCache.delete(cacheKey);
    return null;
  }

  // 增加命中次数
  cached.hitCount = (cached.hitCount || 0) + 1;

  return cached.data;
}

/**
 * 缓存响应
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @param {any} data - 响应数据
 */
function cacheResponse(url, data, options = {}) {
  const cacheKey = createCacheKey(url, options);

  requestCache.set(cacheKey, {
    url,
    data,
    timestamp: Date.now(),
    hitCount: 0,
  });
}

/**
 * 记录请求性能
 * @param {string} url - 请求URL
 * @param {number} duration - 请求持续时间（毫秒）
 * @param {number} attempt - 当前尝试次数
 * @param {boolean} success - 是否成功
 * @param {Error} error - 错误对象（如果有）
 */
function logRequestPerformance(url, duration, attempt, success, error = null) {
  // 这里可以添加性能监控代码
  // console.log(`请求: ${url}, 耗时: ${duration}ms, 尝试: ${attempt}/${DEFAULT_MAX_RETRIES}, ` +
  //   `成功: ${success}`);

  if (!success && error) {
    // 记录错误
    // console.warn(`请求失败: ${url}`, error);
  }
}

/**
 * 解析响应
 * @param {Response} response - fetch响应对象
 * @param {string} responseType - 响应类型
 * @returns {Promise<any>} 解析后的响应数据
 */
async function parseResponse(response, responseType = 'json') {
  try {
    if (responseType === 'text') {
      return response.text();
    } if (responseType === 'blob') {
      return response.blob();
    } if (responseType === 'arrayBuffer') {
      return response.arrayBuffer();
    } if (responseType === 'formData') {
      return response.formData();
    } if (responseType === 'json') {
      return response.json();
    }
    return response.text();
  } catch (error) {
    // 如果解析失败，返回响应文本
    try {
      return response.text();
    } catch (innerError) {
      // 如果都失败了，返回空对象
      return {};
    }
  }
}

/**
 * 检查API是否可用
 * @returns {Promise<boolean>} API是否可用
 */
async function isApiAvailable() {
  try {
    const response = await fetch('/api/ping', { method: 'GET', cache: 'no-cache' });
    return response.ok;
  } catch (error) {
    return false;
  }
}

/**
 * 添加请求到队列
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @param {Object} queueOptions - 队列选项
 * @returns {Promise<any>} 请求结果
 */
async function enqueueRequest(url, options = {}, queueOptions = {}) {
  try {
    const requestInfo = {
      url,
      options,
      timestamp: Date.now(),
      requestId: queueOptions.requestId || generateRequestId(),
      priority: options.priority || 'normal',
      retryAttempts: 0,
    };

    // 将请求加入队列
    await requestQueue.addRequest(requestInfo);

    // 如果启用了后台同步，请求同步
    if (navigator.serviceWorker && options.backgroundSync !== false) {
      requestBackgroundSync(requestInfo.requestId);
    }

    // 返回队列确认
    return {
      success: true,
      isQueued: true,
      queueId: requestInfo.requestId,
      message: '请求已加入队列，将在网络恢复后发送',
    };
  } catch (error) {
    // 处理队列错误
    errorHandler.handleError(
      error,
      ErrorType.NETWORK,
      ErrorSeverity.WARNING,
      { context: 'enqueueRequest', url, options },
      ErrorSource.NETWORK_SERVICE,
    );

    throw error;
  }
}

/**
 * 获取队列状态
 * @returns {Promise<Object>} 队列状态信息
 */
async function getQueueStatus() {
  try {
    const status = await requestQueue.getQueueStatus();
    return status;
  } catch (error) {
    return {
      total: 0,
      byStatus: {},
      isSupported: false,
    };
  }
}

/**
 * 清除请求队列
 * @param {Object} options - 清除选项
 * @returns {Promise<Object>} 清除结果
 */
async function clearRequestQueue(options = {}) {
  try {
    // 获取清理前的队列状态
    const beforeStats = await getQueueStatus();

    // 清理整个队列
    await requestQueue.clearQueue();

    // 记录清理后的队列状态
    const afterStats = await getQueueStatus();

    // 计算清理数量
    const cleanedCount = beforeStats.total - afterStats.total;

    // 记录清理事件
    const cleanupInfo = {
      cleanedCount,
      before: {
        total: beforeStats.total,
        byStatus: beforeStats.byStatus,
      },
      after: {
        total: afterStats.total,
        byStatus: afterStats.byStatus,
      },
      options,
      timestamp: new Date().toISOString(),
    };

    // console.log(`请求队列清理完成: 共清理${cleanedCount}个请求`, cleanupInfo);

    // 使用错误处理器记录信息
    errorHandler.logInfo(
      '请求队列清理完成',
      cleanupInfo,
    );

    return {
      success: true,
      isSupported: true,
      cleanedCount,
      beforeStats,
      afterStats,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    // console.error('清除请求队列失败:', error);

    // 使用错误处理器记录错误
    errorHandler.handleError(
      error,
      ErrorType.DATABASE,
      ErrorSeverity.WARNING,
      { context: '清除请求队列' },
      ErrorSource.NETWORK_SERVICE,
    );

    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * 带超时的fetch请求
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @param {number} timeout - 超时时间（毫秒）
 * @returns {Promise<any>} 请求响应
 */
export function fetchWithTimeout(url, options = {}, timeout = DEFAULT_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    const { signal } = controller;
    const timeoutId = setTimeout(() => {
      controller.abort();
      const timeoutError = new Error(`请求超时: ${url}`);
      timeoutError.name = 'RequestTimeoutError';
      timeoutError.url = url;
      reject(timeoutError);
    }, timeout);

    fetch(url, { ...options, signal })
      .then(response => {
        clearTimeout(timeoutId);
        if (!response.ok) {
          const error = new Error(`HTTP错误: ${response.status}`);
          error.name = 'HttpError';
          error.statusCode = response.status;
          error.url = url;
          error.response = response;
          throw error;
        }
        return parseResponse(response, options.responseType);
      })
      .then(resolve)
      .catch(error => {
        clearTimeout(timeoutId);
        // 增强错误对象 - 创建新的错误对象而不是修改参数
        const enhancedError = new Error(error.message);
        Object.assign(enhancedError, error);
        if (!enhancedError.url) {
          enhancedError.url = url;
        }
        reject(enhancedError);
      });
  });
}

// 先声明函数变量，解决循环依赖问题
let refreshCachedRequest;

/**
  * 带重试的请求
  * @param {string} url - 请求URL
  * @param {Object} options - 请求选项
  * @returns {Promise<any>}
  */
export const retryRequest = async function retryRequest(url, options = {}) {
  const { retryOptions = {} } = options;
  const maxRetries = retryOptions.maxRetries || DEFAULT_MAX_RETRIES;
  const retryDelay = retryOptions.retryDelay || DEFAULT_RETRY_DELAY;
  const exponentialBackoff = retryOptions.exponentialBackoff || true; // 默认启用指数退避
  const retryableStatusCodes = retryOptions.retryableStatusCodes || RETRYABLE_STATUS_CODES;

  // 请求ID用于跟踪
  const requestId = `${url}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // 如果启用了请求缓存且请求是GET，检查缓存
  if (options.method === 'GET' && options.useCache !== false) {
    const cachedResponse = getCachedResponse(url, options);
    if (cachedResponse) {
      // console.log(`返回缓存响应: ${url}`);
      // 异步刷新缓存
      if (options.backgroundRefresh !== false) {
        refreshCachedRequest(url, options).catch(() => {
          // 静默失败
        });
      }
      return cachedResponse;
    }
  }

  // 添加请求到活动请求跟踪器
  activeRequests.set(requestId, { url, options, startTime: Date.now() });

  /**
   * 递归实现请求重试逻辑
   * @param {number} attempt - 当前重试次数
   * @returns {Promise<Response>} 请求响应
   */
  async function retryWithBackoff(attempt) {
    try {
      // 创建一个新的AbortController实例用于每个请求
      const controller = new AbortController();
      const { signal } = controller;

      // 设置超时
      const timeoutId = options.timeout !== undefined
        ? setTimeout(() => controller.abort(), options.timeout)
        : null;

      // 合并请求选项
      const requestOptions = {
        ...options,
        signal,
        headers: {
          ...options.headers,
          'X-Retry-Attempt': attempt,
          'X-Max-Retries': maxRetries,
        },
      };

      // 检查网络连接
      if (!navigator.onLine && options.offlineQueue !== false) {
        // 将请求加入离线队列
        const queuedResult = await enqueueRequest(url, requestOptions);
        // 从活动请求跟踪器中移除
        activeRequests.delete(requestId);
        return queuedResult;
      }

      // 执行请求
      try {
        const startTime = Date.now();
        const response = await fetch(url, requestOptions);
        const endTime = Date.now();

        // 清除超时定时器
        if (timeoutId) clearTimeout(timeoutId);

        // 记录性能
        logRequestPerformance(url, endTime - startTime, attempt + 1, true);

        // 检查响应状态
        if (!response.ok) {
          const error = new Error(`请求失败: ${response.status} ${response.statusText}`);
          error.statusCode = response.status;
          error.response = response;
          throw error;
        }

        // 解析响应
        const data = await parseResponse(response, options);

        // 从活动请求跟踪器中移除
        activeRequests.delete(requestId);

        return data;
      } catch (error) {
        const startTime = Date.now();
        const endTime = Date.now();
        logRequestPerformance(url, endTime - startTime, attempt + 1, false, error);

        // 判断错误是否可以重试
        const isTimeoutError = error.name === 'AbortError'
          || error.name === 'RequestTimeoutError';
        const isRetryableStatusCode = error.statusCode
          && retryableStatusCodes.includes(error.statusCode);
        const canRetry = isTimeoutError || isRetryableStatusCode;

        // 如果是最后一次尝试，或者错误不可重试，抛出错误
        if (attempt === maxRetries || (!canRetry && error.statusCode)) {
          // 从活动请求跟踪器中移除
          activeRequests.delete(requestId);
          throw error;
        }

        // 否则，等待后重试
        // 计算延迟时间，如果启用了指数退避，则延迟时间呈指数增长
        const currentDelay = exponentialBackoff
          ? Math.min(retryDelay * 2 ** attempt, 30000) // 最大延迟30秒
          : retryDelay;

        // 等待延迟时间
        await new Promise(resolve => {
          setTimeout(resolve, currentDelay);
        });

        // 递归重试
        return retryWithBackoff(attempt + 1);
      }
    } catch (error) {
      // 从活动请求跟踪器中移除
      activeRequests.delete(requestId);
      throw error;
    }
  }

  // 开始重试逻辑，初始尝试次数为0
  return retryWithBackoff(0);
};

/**
  * 刷新缓存的请求
  * @param {string} url - 请求URL
  * @param {Object} options - 请求选项
  * @returns {Promise<void>}
  */
// eslint-disable-next-line func-names
refreshCachedRequest = function (url, options) {
  // 返回一个Promise，而不是使用async函数
  return new Promise(resolve => {
    try {
      // 创建新的请求选项，不使用缓存，不添加到队列
      const refreshOptions = {
        ...options,
        useCache: false,
        skipQueue: true,
        backgroundRefresh: false, // 避免递归
      };

      // 延迟执行以确保retryRequest已定义
      setTimeout(async () => {
        try {
          // 使用retryRequest函数刷新缓存
          const freshResponse = await retryRequest(url, refreshOptions);
          cacheResponse(url, freshResponse, options);
          resolve();
        } catch (error) {
          // console.warn(`刷新缓存失败: ${url}`, error);
          resolve(); // 静默失败，不影响主流程
        }
      }, 0);
    } catch (error) {
      // 捕获同步错误
      resolve();
    }
  });
};

/**
 * 通用请求函数
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise<any>} 请求响应
 */
async function request(url, options = {}) {
  const defaultOptions = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // 包含cookie
    retryOptions: {},
    useCache: true,
    backgroundRefresh: true,
    offlineQueue: true,
  };

  // 合并选项
  const mergedOptions = { ...defaultOptions, ...options };

  try {
    // 检查API可用性
    const apiAvailable = await isApiAvailable();
    if (!apiAvailable && options.skipApiCheck !== true) {
      // 如果API不可用，将请求加入队列
      return enqueueRequest(url, mergedOptions);
    }

    // 执行请求并处理重试
    const response = await retryRequest(url, mergedOptions);
    return response;
  } catch (error) {
    // 增强错误对象
    const enhancedError = new Error(error.message || '网络请求失败');
    Object.assign(enhancedError, error);
    enhancedError.url = url;
    enhancedError.options = mergedOptions;

    // 处理错误
    errorHandler.handleError(
      enhancedError,
      ErrorType.NETWORK,
      ErrorSeverity.ERROR,
      { context: 'request', url, options: mergedOptions },
      ErrorSource.NETWORK_SERVICE,
    );

    throw enhancedError;
  }
}

/**
 * GET请求
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise<any>} 请求响应
 */
export async function get(url, options = {}) {
  return request(url, { ...options, method: 'GET' });
}

/**
 * POST请求
 * @param {string} url - 请求URL
 * @param {any} data - 请求数据
 * @param {Object} options - 请求选项
 * @returns {Promise<any>} 请求响应
 */
export async function post(url, data, options = {}) {
  return request(url, {
    ...options,
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * PUT请求
 * @param {string} url - 请求URL
 * @param {any} data - 请求数据
 * @param {Object} options - 请求选项
 * @returns {Promise<any>} 请求响应
 */
export async function put(url, data, options = {}) {
  return request(url, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * DELETE请求
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise<any>} 请求响应
 */
export async function del(url, options = {}) {
  return request(url, { ...options, method: 'DELETE' });
}

// 重新导出isOnline函数，保持向后兼容性
export { isOnline };

/**
 * 导出的网络服务对象
 */
const networkService = {
  // 网络状态检测
  isOnline,
  isApiAvailable,

  // HTTP方法封装
  get,
  post,
  put,
  del,
  request,

  // 队列管理
  getQueueStatus,
  clearRequestQueue,
  enqueueRequest,

  // 高级功能
  retryRequest,
  fetchWithTimeout,

  // 缓存管理
  invalidateCache() {
    requestCache.clear();
    // console.log('请求缓存已清空');
    return { success: true, clearedCount: requestCache.size };
  },

  // 获取活动请求数
  getActiveRequestsCount() {
    return activeRequests.size;
  },

  // 获取缓存统计
  getCacheStats() {
    const now = Date.now();
    const stats = {
      count: requestCache.size,
      hits: 0,
      items: [],
    };

    requestCache.forEach(value => {
      stats.items.push({
        url: value.url,
        age: now - value.timestamp,
        hits: value.hitCount || 0,
      });
      stats.hits += value.hitCount || 0;
    });

    return stats;
  },
};

export default networkService;
