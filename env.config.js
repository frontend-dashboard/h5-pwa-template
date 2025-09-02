// 环境配置文件

// 获取环境变量
const NODE_ENV = process.env.NODE_ENV || 'development';
const API_URL = process.env.API_URL || '/';
const APP_VERSION = 'v2.2';

// 环境配置对象
const envConfig = {
  isProduction: NODE_ENV === 'production',
  version: APP_VERSION,
  apiUrl: API_URL,
  nodeEnv: NODE_ENV,
};

// 导出配置
module.exports = envConfig;

// 同时支持ES模块导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports.default = envConfig;
}
