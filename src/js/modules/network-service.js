/**
 * 网络服务模块 - 封装Fetch API，提供离线支持和请求重试功能
 */

import requestQueue from './request-queue.js';
import { requestBackgroundSync } from './service-worker.js';

/**
 * 检查网络连接状态
 * @returns {boolean} 当前网络连接状态
 */
export function isOnline() {
  return navigator.onLine;
}

/**
 * 为Fetch API添加超时处理
 * @param {Promise} fetchPromise - fetch请求的Promise
 * @param {number} timeoutMs - 超时时间（毫秒）
 * @returns {Promise} 带超时的fetch请求
 */
function fetchWithTimeout(fetchPromise, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`请求超时: ${timeoutMs}ms`));
    }, timeoutMs);

    fetchPromise
      .then(response => {
        clearTimeout(timeoutId);
        resolve(response);
      })
      .catch(error => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
}

/**
 * 检查响应是否成功
 * @param {Response} response - fetch API的响应对象
 * @returns {Response} 如果成功则返回响应，否则抛出错误
 */
function checkResponseStatus(response) {
  if (!response.ok) {
    throw new Error(`HTTP错误! 状态码: ${response.status}`);
  }
  return response;
}

/**
 * 处理JSON响应
 * @param {Response} response - fetch API的响应对象
 * @returns {Promise<Object>} 解析后的JSON数据
 */
async function parseJsonResponse(response) {
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (error) {
      console.error('解析JSON响应失败:', error);
      throw new Error('无效的JSON响应');
    }
  }
  return null;
}

/**
 * 处理请求重试逻辑
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @param {number} retryCount - 当前重试次数
 * @param {number} maxRetries - 最大重试次数
 * @param {number} retryDelay - 重试延迟（毫秒）
 * @returns {Promise} 请求结果
 */
async function retryRequest(url, options = {}, retryCount = 0, maxRetries = 3, retryDelay = 1000) {
  try {
    const response = await fetchWithTimeout(fetch(url, options));
    checkResponseStatus(response);
    return await parseJsonResponse(response);
  } catch (error) {
    // 如果不是网络错误或达到最大重试次数，则抛出错误
    if (error.message === 'Failed to fetch' || error.name === 'TypeError') {
      // 网络错误，尝试将请求加入队列
      console.warn('网络请求失败，尝试将请求加入队列:', error);
      await enqueueRequest(url, options);
      return {
        _queued: true,
        message: '请求已加入队列，网络恢复时将自动发送'
      };
    }

    // 如果是超时错误，增加重试次数
    if (error.message.includes('请求超时') && retryCount < maxRetries) {
      retryCount++;
      console.warn(`请求超时，${retryDelay}ms后进行第${retryCount}次重试...`);
      
      // 指数退避策略
      const nextDelay = retryDelay * Math.pow(2, retryCount - 1);
      
      await new Promise(resolve => setTimeout(resolve, nextDelay));
      return retryRequest(url, options, retryCount, maxRetries, nextDelay);
    }

    throw error;
  }
}

/**
 * 将请求加入队列并请求后台同步
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise<string>} 请求ID
 */
async function enqueueRequest(url, options = {}) {
  try {
    const requestId = await requestQueue.addToQueue(url, options);
    
    // 请求后台同步
    try {
      await requestBackgroundSync('apiQueue');
    } catch (syncError) {
      console.warn('请求后台同步失败，但请求已加入队列:', syncError);
    }
    
    return requestId;
  } catch (error) {
    console.error('将请求加入队列失败:', error);
    throw error;
  }
}

/**
 * 包装后的GET请求
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise} 请求结果
 */
export async function get(url, options = {}) {
  const fetchOptions = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: options.credentials || 'same-origin',
    ...options
  };

  return retryRequest(url, fetchOptions);
}

/**
 * 包装后的POST请求
 * @param {string} url - 请求URL
 * @param {Object} data - 请求数据
 * @param {Object} options - 请求选项
 * @returns {Promise} 请求结果
 */
export async function post(url, data = null, options = {}) {
  const fetchOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: options.credentials || 'same-origin',
    body: data ? JSON.stringify(data) : null,
    ...options
  };

  return retryRequest(url, fetchOptions);
}

/**
 * 包装后的PUT请求
 * @param {string} url - 请求URL
 * @param {Object} data - 请求数据
 * @param {Object} options - 请求选项
 * @returns {Promise} 请求结果
 */
export async function put(url, data = null, options = {}) {
  const fetchOptions = {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: options.credentials || 'same-origin',
    body: data ? JSON.stringify(data) : null,
    ...options
  };

  return retryRequest(url, fetchOptions);
}

/**
 * 包装后的DELETE请求
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise} 请求结果
 */
export async function del(url, options = {}) {
  const fetchOptions = {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: options.credentials || 'same-origin',
    ...options
  };

  return retryRequest(url, fetchOptions);
}

/**
 * 通用的网络请求方法
 * @param {string} url - 请求URL
 * @param {Object} options - 请求选项
 * @returns {Promise} 请求结果
 */
export async function request(url, options = {}) {
  // 设置默认请求选项
  const fetchOptions = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    credentials: options.credentials || 'same-origin',
    ...options
  };

  // 如果请求方法不是GET且有数据，则序列化数据
  if (fetchOptions.method !== 'GET' && options.body && typeof options.body === 'object') {
    fetchOptions.body = JSON.stringify(options.body);
  }

  return retryRequest(url, fetchOptions);
}

/**
 * 获取请求队列状态
 * @returns {Promise<Object>} 队列状态信息
 */
export async function getQueueStatus() {
  try {
    const queue = await requestQueue.getQueue();
    const pendingRequests = queue.filter(req => req.status === 'pending');
    const failedRequests = queue.filter(req => req.status === 'failed');
    const completedRequests = queue.filter(req => req.status === 'completed');

    return {
      total: queue.length,
      pending: pendingRequests.length,
      failed: failedRequests.length,
      completed: completedRequests.length
    };
  } catch (error) {
    console.error('获取请求队列状态失败:', error);
    return {
      error: error.message
    };
  }
}

/**
 * 清除请求队列
 * @returns {Promise<void>}
 */
export async function clearRequestQueue() {
  try {
    await requestQueue.clearQueue();
  } catch (error) {
    console.error('清除请求队列失败:', error);
    throw error;
  }
}

// 导出默认对象
const networkService = {
  isOnline,
  get,
  post,
  put,
  del,
  request,
  getQueueStatus,
  clearRequestQueue
};

export default networkService;