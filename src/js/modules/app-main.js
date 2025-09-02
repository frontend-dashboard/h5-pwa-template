// 应用主模块
import { registerServiceWorker, clearAllCaches, unregisterAllServiceWorkers, updateStatus } from './service-worker.js';
import { initNetworkStatus, setupPeriodicServerCheck } from './network-status.js';
import { loadData, displayData } from './data-manager.js';

/**
 * 应用配置
 */
const appConfig = {
  isDevelopment: location.hostname === 'localhost' || location.hostname === '127.0.0.1'
};

/**
 * 初始化应用
 */
export function initApp() {
  console.log(`应用初始化，环境: ${appConfig.isDevelopment ? '开发' : '生产'}`);
  
  // 初始化网络状态检测
  initNetworkStatus();
  
  if (appConfig.isDevelopment) {
    initDevelopmentMode();
  } else {
    initProductionMode();
  }
  
  // 设置清除缓存按钮
  setupClearCacheButton();
  
  // 加载初始数据
  loadInitialData();
}

/**
 * 初始化开发模式
 */
function initDevelopmentMode() {
  console.log('开发环境：Service Worker 已禁用，避免缓存问题');
  updateStatus('开发环境 - 实时加载最新内容');
  
  // 清除现有的Service Worker和缓存
  Promise.all([
    unregisterAllServiceWorkers(),
    clearAllCaches()
  ]).then(() => {
    // 设置开发环境的服务器状态检查
    setupPeriodicServerCheck(5000, (isAvailable) => {
      if (!isAvailable) {
        updateStatus('开发服务器已关闭，请重启');
      }
    });
  });
}

/**
 * 初始化生产模式
 */
function initProductionMode() {
  // 注册Service Worker
  window.addEventListener('load', () => {
    registerServiceWorker()
      .then(() => {
        // Service Worker注册成功
      })
      .catch(error => {
        updateStatus('缓存功能不可用');
      });
  });
}

/**
 * 设置清除缓存按钮
 */
function setupClearCacheButton() {
  const clearCacheButton = document.getElementById('clearCacheButton');
  if (clearCacheButton) {
    clearCacheButton.addEventListener('click', clearAllCaches);
  }
}

/**
 * 加载初始数据
 */
function loadInitialData() {
  window.addEventListener('DOMContentLoaded', () => {
    loadData('/mock-data.json', 
      (data) => displayData(data),
      (error, fallbackData) => {
        displayData(fallbackData);
        // 可以在这里添加错误通知
      }
    );
  });
}

/**
 * 导出应用配置
 */
export { appConfig };