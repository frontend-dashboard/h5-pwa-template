// 导入样式文件
import '../css/install.css';

// 导入安装管理模块
import { initAppInstallation } from './modules/install-manager';

// 初始化应用安装功能
window.addEventListener('DOMContentLoaded', () => {
  initAppInstallation();
});
