// Workbox配置 - 与webpack.config.js中的InjectManifest模式配合使用
// 注意：此配置文件主要用于参考，实际的Service Worker配置已移至public/sw.js
module.exports = {
  // 由于使用InjectManifest模式，这里只保留基本配置作为参考
  swSrc: 'public/sw.js',
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 5000000,
  // 预缓存配置已移至sw.js和webpack.config.js中
  // 运行时缓存策略也已在sw.js中定义
  // 如需调整缓存策略，请修改public/sw.js文件
  mode: 'production',
  // 注意：此配置文件主要用于CLI工具参考，实际构建流程使用webpack.config.js中的InjectManifest配置
};
