// 数据管理模块

/**
 * 加载示例数据
 * @param {string} url - 数据URL
 * @param {function(Object)} onSuccess - 成功回调
 * @param {function(Error)} onError - 失败回调
 */
export function loadData(url = '/mock-data.json', onSuccess, onError) {
  return fetchData(url)
    .then(data => {
      if (onSuccess) {
        onSuccess(data);
      }
      return data;
    })
    .catch(error => {
      console.error('加载数据失败:', error);
      
      // 使用备用数据
      const fallbackData = getFallbackData();
      
      if (onError) {
        onError(error, fallbackData);
      } else if (onSuccess) {
        onSuccess(fallbackData);
      }
      
      return fallbackData;
    });
}

/**
 * 获取数据
 * @param {string} url - 数据URL
 * @returns {Promise<Object>} 数据Promise
 */
async function fetchData(url) {
  const response = await fetch(url, {
    cache: 'no-cache',
    headers: {
      'Accept': 'application/json'
    }
  });
  
  if (!response.ok) {
    throw new Error(`网络响应错误: ${response.status}`);
  }
  
  return await response.json();
}

/**
 * 获取备用数据
 * @returns {Object} 备用数据对象
 */
function getFallbackData() {
  return {
    "app": "PWA + Workbox 示例应用",
    "version": "v2.1",
    "status": "使用备用数据",
    "features": ["离线缓存", "自动更新", "后台同步", "安装到桌面", "网络状态检测"],
    "lastUpdated": new Date().toISOString()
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