/**
 * 请求队列管理器 - 用于在离线时存储API请求并在网络恢复时发送
 */

// 导入logger模块用于环境感知的日志记录
import logger from './utils/logger';

/**
 * 请求队列类 - 用于在离线时存储API请求并在网络恢复时发送
 * 使用IndexedDB作为持久化存储
 */
class RequestQueue {
  constructor() {
    this.queueName = 'apiRequestQueue';
    this.dbName = 'pwaAppDB';
    this.dbVersion = 1;
    this.db = null;
    this.isSupported = 'indexedDB' in window;
    this.initPromise = null;
  }

  /**
   * 初始化IndexedDB
   * 使用单例Promise模式避免多次初始化
   * @returns {Promise<IDBDatabase>} 数据库实例
   */
  async initDB() {
    if (this.db) {
      return this.db;
    }

    if (!this.isSupported) {
      throw new Error('浏览器不支持IndexedDB');
    }

    // 使用单例Promise模式避免多次初始化
    if (!this.initPromise) {
      this.initPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(this.dbName, this.dbVersion);

        request.onupgradeneeded = event => {
          const db = event.target.result;

          // 创建对象存储空间来存储请求
          if (!db.objectStoreNames.contains(this.queueName)) {
            const store = db.createObjectStore(this.queueName, {
              keyPath: 'id',
              autoIncrement: true,
            });

            // 创建索引以提高查询性能
            store.createIndex('status', 'status', { unique: false });
            store.createIndex('timestamp', 'timestamp', { unique: false });
          }
        };

        request.onsuccess = event => {
          this.db = event.target.result;

          // 监听数据库连接关闭事件
          this.db.onclose = () => {
            logger.warn('IndexedDB连接已关闭');
            this.db = null;
            this.initPromise = null;
          };

          resolve(this.db);
        };

        request.onerror = event => {
          logger.error('IndexedDB初始化失败:', event.target.error);
          reject(event.target.error);
          this.initPromise = null;
        };
      });
    }

    return this.initPromise;
  }

  /**
   * 将请求添加到队列
   * @param {string} url - 请求URL
   * @param {Object} options - 请求选项
   * @returns {Promise<string>} 请求ID
   */
  async addToQueue(url, options = {}) {
    if (!this.isSupported) {
      logger.warn('浏览器不支持IndexedDB，无法添加请求到队列');
      return Promise.reject(new Error('浏览器不支持IndexedDB'));
    }

    try {
      const db = await this.initDB();

      // 规范化请求数据
      const requestData = {
        url,
        options: {
          ...options,
          headers: { ...options.headers },
          // 确保请求体是可序列化的
          body: options.body ? JSON.stringify(options.body) : null,
        },
        status: 'pending',
        timestamp: new Date().toISOString(),
        retryCount: 0,
      };

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.queueName], 'readwrite');
        const store = transaction.objectStore(this.queueName);
        const addRequest = store.add(requestData);

        addRequest.onsuccess = event => {
          const requestId = event.target.result;
          logger.info(`请求已添加到队列: ID=${requestId}`);
          resolve(requestId.toString());
        };

        addRequest.onerror = event => {
          logger.error('添加请求到队列失败:', event.target.error);
          reject(event.target.error);
        };
      });
    } catch (error) {
      logger.error('添加请求到队列时出错:', error);
      throw error;
    }
  }

  /**
   * 获取队列中的所有请求
   * @param {Object} filters - 过滤条件
   * @param {string} filters.status - 过滤特定状态的请求
   * @returns {Promise<Array>} 请求列表
   */
  async getQueue(filters = {}) {
    if (!this.isSupported) {
      return Promise.resolve([]);
    }

    try {
      const db = await this.initDB();

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.queueName], 'readonly');
        const store = transaction.objectStore(this.queueName);
        const results = [];

        // 如果有状态过滤，则使用索引
        if (filters.status) {
          const statusIndex = store.index('status');
          const range = IDBKeyRange.only(filters.status);
          const request = statusIndex.openCursor(range);

          request.onsuccess = event => {
            const cursor = event.target.result;
            if (cursor) {
              results.push(cursor.value);
              cursor.continue();
            } else {
              resolve(results);
            }
          };

          request.onerror = event => {
            logger.error('使用索引获取请求队列失败:', event.target.error);
            reject(event.target.error);
          };
        } else {
          // 否则获取所有请求
          const getAllRequest = store.getAll();

          getAllRequest.onsuccess = event => {
            resolve(event.target.result);
          };

          getAllRequest.onerror = event => {
            logger.error('获取请求队列失败:', event.target.error);
            reject(event.target.error);
          };
        }
      });
    } catch (error) {
      logger.error('获取请求队列时出错:', error);
      throw error;
    }
  }

  /**
   * 从队列中移除请求
   * @param {string} requestId - 请求ID
   * @returns {Promise<void>}
   */
  async removeFromQueue(requestId) {
    try {
      const db = await this.initDB();

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.queueName], 'readwrite');
        const store = transaction.objectStore(this.queueName);
        const deleteRequest = store.delete(Number(requestId));

        deleteRequest.onsuccess = () => {
          logger.info(`请求已从队列中移除: ID=${requestId}`);
          resolve();
        };

        deleteRequest.onerror = event => {
          logger.error('从队列中移除请求失败:', event.target.error);
          reject(event.target.error);
        };
      });
    } catch (error) {
      logger.error('从队列中移除请求时出错:', error);
      throw error;
    }
  }

  /**
   * 更新请求状态
   * @param {string} requestId - 请求ID
   * @param {string} status - 新状态
   * @param {Object} data - 附加数据（如响应结果或错误信息）
   * @returns {Promise<void>}
   */
  async updateRequestStatus(requestId, status, data = null) {
    if (!this.isSupported) {
      logger.warn('浏览器不支持IndexedDB，无法更新请求状态');
      return Promise.reject(new Error('浏览器不支持IndexedDB'));
    }

    try {
      const db = await this.initDB();
      const numericId = Number(requestId);

      // 验证ID格式
      if (Number.isNaN(numericId)) {
        throw new Error(`无效的请求ID: ${requestId}`);
      }

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.queueName], 'readwrite');
        const store = transaction.objectStore(this.queueName);
        const getRequest = store.get(numericId);

        getRequest.onsuccess = event => {
          const requestData = event.target.result;
          if (requestData) {
            requestData.status = status;
            requestData.updatedAt = new Date().toISOString();

            // 如果提供了数据，则更新
            if (data) {
              requestData.result = data;
              // 如果是失败状态，增加重试计数
              if (status === 'failed' && requestData.retryCount !== undefined) {
                requestData.retryCount += 1;
              }
            }

            const updateRequest = store.put(requestData);

            updateRequest.onsuccess = () => {
              logger.info(`请求状态已更新: ID=${requestId}, 状态=${status}`);
              resolve();
            };

            updateRequest.onerror = e => {
              logger.error('更新请求状态失败:', e.target.error);
              reject(e.target.error);
            };
          } else {
            logger.warn(`未找到ID为 ${requestId} 的请求`);
            reject(new Error(`未找到ID为 ${requestId} 的请求`));
          }
        };

        getRequest.onerror = event => {
          logger.error('获取请求数据失败:', event.target.error);
          reject(event.target.error);
        };
      });
    } catch (error) {
      logger.error('更新请求状态时出错:', error);
      throw error;
    }
  }

  /**
   * 清除队列中的所有请求
   * @returns {Promise<void>}
   */
  async clearQueue() {
    try {
      const db = await this.initDB();

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.queueName], 'readwrite');
        const store = transaction.objectStore(this.queueName);
        const clearRequest = store.clear();

        clearRequest.onsuccess = () => {
          logger.info('请求队列已清空');
          resolve();
        };

        clearRequest.onerror = event => {
          logger.error('清空请求队列失败:', event.target.error);
          reject(event.target.error);
        };
      });
    } catch (error) {
      logger.error('清空请求队列时出错:', error);
      throw error;
    }
  }
}

// 创建单例实例
const requestQueue = new RequestQueue();

export default requestQueue;

export {
  RequestQueue,
};
