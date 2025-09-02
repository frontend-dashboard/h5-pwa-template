// 环境配置文件 - 整合版
// 此文件导入主配置文件的内容并提供简化的访问接口

// 导入主配置文件
const { config: mainConfig, allConfigs, env: NODE_ENV, version: APP_VERSION } = require('./config.js');

// 简化的环境配置对象 - 提供向后兼容性
const envConfig = {
  isProduction: NODE_ENV === 'production',
  version: APP_VERSION,
  apiUrl: mainConfig.api.baseUrl,
  nodeEnv: NODE_ENV,
  // 直接访问主配置的快捷方式
  get config() {
    return mainConfig;
  },
  get allConfigs() {
    return allConfigs;
  }
};

// 导出配置
module.exports = envConfig;

// 同时支持ES模块导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports.default = envConfig;
}
