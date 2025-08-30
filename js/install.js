// 存储安装事件
let deferredPrompt;
const installButton = document.getElementById("installButton");
const instructions = document.getElementById("instructions");

// 监听安装提示事件
window.addEventListener("beforeinstallprompt", (e) => {
  // 阻止浏览器默认的安装提示
  e.preventDefault();
  // 存储事件以备后用
  deferredPrompt = e;
  // 显示安装按钮
  installButton.disabled = false;
  // 隐藏手动安装说明
  instructions.style.display = "none";
});

// 点击安装按钮时触发安装
installButton.addEventListener("click", async () => {
  if (deferredPrompt) {
    // 显示安装提示
    deferredPrompt.prompt();
    // 等待用户选择
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`用户选择: ${outcome}`);
    // 重置安装事件
    deferredPrompt = null;
    // 禁用按钮
    installButton.disabled = true;
    installButton.textContent = "已添加到桌面";
    // 显示感谢信息
    setTimeout(() => {
      instructions.style.display = "block";
      instructions.innerHTML = "<p>感谢您的安装！</p>";
    }, 1000);
  }
});

// 监听应用是否已安装
window.addEventListener("appinstalled", () => {
  console.log("应用已安装到桌面");
  installButton.disabled = true;
  installButton.textContent = "已安装";
});

// 检测是否是从桌面启动
if (window.matchMedia("(display-mode: standalone)").matches) {
  console.log("应用从桌面启动");
  installButton.style.display = "none";
  instructions.innerHTML = "<p>应用已从桌面启动</p>";
}
