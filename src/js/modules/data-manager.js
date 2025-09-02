// 数据管理模块

import networkService from './network-service.js';
import errorHandler, { ErrorType, ErrorSeverity } from './error-handler.js';

/**
 * 加载示例数据
 * @param {string} url - 数据URL
 * @param {function(Object)} onSuccess - 成功回调
 * @param {function(Error)} onError - 失败回调
 */
export async function loadData(url = '/mock-data.json', onSuccess, onError) {
  try {
    const options = {
      headers: {
        Accept: 'application/json',
      },
      retryOptions: {
        maxRetries: 3,
        retryDelay: 1000,
        exponentialBackoff: true, // 添加指数退避重试
        retryableStatusCodes: [408, 429, 500, 502, 503, 504] // 仅重试特定状态码
      },
      timeout: 10000 // 设置10秒超时
    };
    
    // 使用network-service的get方法，它会自动处理重试和离线情况
    const data = await networkService.get(url, options);
    
    // 检查是否是排队的请求
    if (data && data._queued) {
      console.log('请求已加入队列，网络恢复时将自动同步:', data.message);
      if (onError) {
        onError(new Error('请求已排队'), getFallbackData());
      } else if (onSuccess) {
        onSuccess(getFallbackData());
      }
      return getFallbackData();
    }
    
    if (onSuccess) {
      onSuccess(data);
    }
    return data;
  } catch (error) {
    // 使用统一的错误处理模块记录和处理错误
    const errorInfo = errorHandler.handleError(
      error,
      ErrorType.NETWORK,
      ErrorSeverity.WARNING,
      { context: '数据加载', url }
    );

    // 使用备用数据
    const fallbackData = getFallbackData();

    if (onError) {
      onError(errorInfo, fallbackData);
    } else if (onSuccess) {
      onSuccess(fallbackData);
    }

    return fallbackData;
  }
}

/**
 * 获取备用数据
 * @returns {Object} 备用数据对象
 */
function getFallbackData() {
  return {
    app: 'PWA + Workbox 示例应用',
    version: 'v2.1',
    status: '使用备用数据',
    features: ['离线缓存', '自动更新', '后台同步', '安装到桌面', '网络状态检测'],
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * 显示数据到UI
 * @param {Object} data - 要显示的数据
 * @param {string} containerId - 容器元素ID
 */
export function displayData(data, containerId = 'appContent') {
  const container = document.getElementById(containerId);
  if (!container) return;

  // 格式化数据显示
  const formattedData = JSON.stringify(data, null, 2);
  container.innerHTML = `<pre>${formattedData}</pre>`;
}
