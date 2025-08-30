// 存储Service Worker注册对象
let swRegistration;
// 当前缓存版本显示
document.getElementById("cacheVersion").textContent = "v2.1";

// 1. 注册Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      // 注册Service Worker
      swRegistration = await navigator.serviceWorker.register("/sw.js");
      console.log("Service Worker注册成功");

      // 检查是否已有控制页面的Service Worker
      if (navigator.serviceWorker.controller) {
        console.log("页面已被Service Worker控制");
      }

      // 2. 监听Service Worker更新事件
      setupUpdateListener();

      // 3. 检查网络状态
      checkNetworkStatus();
    } catch (error) {
      console.error("Service Worker注册失败:", error);
      document.getElementById("statusBar").textContent = "缓存功能不可用";
    }
  });
} else {
  console.warn("浏览器不支持Service Worker");
  document.getElementById("statusBar").textContent = "浏览器不支持缓存功能";
}

// 设置更新监听器
function setupUpdateListener() {
  // 监听新的Service Worker安装事件
  swRegistration.addEventListener("updatefound", () => {
    const newWorker = swRegistration.installing;
    if (newWorker) {
      // 监听新Worker的状态变化
      newWorker.addEventListener("statechange", () => {
        console.log("新Service Worker状态:", newWorker.state);

        // 当新Worker安装完成且有旧Worker在运行时
        if (
          newWorker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          console.log("发现新的应用版本，等待更新");
          // 显示更新提示
          document.getElementById("updatePrompt").style.display = "block";
        }
      });
    }
  });

  // 监听控制器变化(新SW激活)
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    console.log("Service Worker已更新，刷新页面");
    window.location.reload();
  });

  // 绑定更新按钮点击事件
  document
    .getElementById("updateButton")
    .addEventListener("click", triggerUpdate);
}

// 触发更新函数
function triggerUpdate() {
  if (swRegistration.waiting) {
    console.log("触发应用更新");
    // 通知Service Worker跳过等待状态
    swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
    // 显示更新中提示
    document.getElementById("updatePrompt").innerHTML = "<p>更新中...</p>";
  }
}

// 检查网络状态
function checkNetworkStatus() {
  // 初始检查
  updateNetworkStatus();
  // 监听网络状态变化
  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
}

// 更新网络状态显示
function updateNetworkStatus() {
  const statusBar = document.getElementById("statusBar");
  if (navigator.onLine) {
    statusBar.textContent = "在线 - 可获取最新内容";
    statusBar.className = "status-bar online";
  } else {
    statusBar.textContent = "离线 - 使用缓存内容";
    statusBar.className = "status-bar offline";
  }
}

// 加载示例数据
function loadData() {
  fetch("/api/data")
    .then((response) => response.json())
    .then((data) => {
      const contentDiv = document.getElementById("appContent");
      contentDiv.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
    })
    .catch((error) => {
      console.error("加载数据失败:", error);
      document.getElementById("appContent").innerHTML =
        "<p>无法加载数据，请检查网络连接</p>";
    });
}

// 页面加载完成后加载数据
window.addEventListener("DOMContentLoaded", loadData);
