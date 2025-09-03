/* eslint-disable no-console */
// 日志工具模块
// 根据环境配置决定是否输出控制台日志

// 导入环境配置
// @ts-ignore
const envConfig = require('../../../../env.config');

/**
 * 日志工具类
 * 在生产环境下自动禁用或降级控制台输出
 */
class Logger {
  constructor() {
    // 获取环境配置
    this.isProduction = envConfig.isProduction;
    this.isDevelopment = envConfig.isDevelopment;
  }

  /**
   * 基础日志方法
   * @param {string} level - 日志级别
   * @param {*} args - 日志参数
   */
  // eslint-disable-next-line no-console
  log(level, ...args) {
    // 在生产环境下，只输出error和warn级别的日志
    if (this.isProduction && ['error', 'warn'].indexOf(level) === -1) {
      return;
    }

    // 确保console对象存在
    if (typeof console !== 'undefined' && console[level]) {
      console[level](...args);
    }
  }

  /**
   * 调试日志
   * @param {...*} args - 日志参数
   */
  debug(...args) {
    this.log('debug', ...args);
  }

  /**
   * 信息日志
   * @param {...*} args - 日志参数
   */
  info(...args) {
    this.log('log', ...args);
  }

  /**
   * 警告日志
   * @param {...*} args - 日志参数
   */
  warn(...args) {
    this.log('warn', ...args);
  }

  /**
   * 错误日志
   * @param {...*} args - 日志参数
   */
  error(...args) {
    this.log('error', ...args);
  }

  /**
   * 分组日志（开发环境专用）
   * @param {string} label - 分组标签
   * @param {...*} args - 日志参数
   */
  group(label, ...args) {
    if (!this.isProduction && console.group) {
      // eslint-disable-next-line no-console
      console.group(label, ...args);
    }
  }

  /**
   * 结束分组（开发环境专用）
   */
  groupEnd() {
    if (!this.isProduction && console.groupEnd) {
      // eslint-disable-next-line no-console
      console.groupEnd();
    }
  }
}

// 创建单例实例
const logger = new Logger();

// 导出日志工具
export default logger;

export { Logger };
