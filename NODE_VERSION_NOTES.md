# Node.js 版本问题说明

## 问题原因

在检查您的开发环境后，发现了以下问题：

1. 项目的 `.nvmrc` 文件指定了推荐的 Node.js 版本为 `v20.19.4`
2. 系统中已经安装了此版本（通过 `nvm ls` 命令确认）
3. 但每次打开终端时，默认使用的是 Node.js `v14.17.0` 版本

这是因为在您的 `~/.zshrc` 文件中：
- 首先设置了特定版本的 Node.js 路径到 PATH 环境变量：`export PATH="/opt/homebrew/opt/node@14/bin:$PATH"`
- 然后才加载 nvm：`[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"`

这种顺序导致系统优先使用 Homebrew 安装的 Node.js 14，而不是 nvm 管理的版本。

## 解决方案

### 方法 1：使用项目提供的辅助脚本（推荐）

我已经在 `package.json` 中添加了几个辅助脚本，帮助您自动使用正确的 Node.js 版本：

```bash
# 检查当前 Node.js 版本
npm run check-node-version

# 自动切换到项目推荐的 Node.js 版本
npm run use-correct-node

# 在启动开发服务器前自动切换 Node.js 版本
npm run dev-with-node

# 在构建项目前自动切换 Node.js 版本
npm run build-with-node
```

### 方法 2：手动修改 shell 配置文件（需要更多权限）

如果您有修改 `~/.zshrc` 文件的权限，可以按照以下方式调整：

1. 打开 `~/.zshrc` 文件
2. 将 nvm 的加载命令移到所有 PATH 设置之前
3. 注释或删除直接指向特定 Node.js 版本的 PATH 设置

```bash
# 先加载 nvm
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"

# 然后再设置其他 PATH
export PATH="/usr/local/bin:$PATH"
# export PATH="/opt/homebrew/opt/node@14/bin:$PATH"  # 注释掉这行
```

### 方法 3：每次手动切换 Node.js 版本

如果以上方法都不适用，您可以在每次打开终端后手动切换到正确的 Node.js 版本：

```bash
nvm use
```

这个命令会自动读取 `.nvmrc` 文件并切换到指定的 Node.js 版本。

## 验证解决方案

运行以下命令来验证您是否使用了正确的 Node.js 版本：

```bash
npm run check-node-version
```

如果显示的是 `v20.19.4`，则表示您已成功切换到项目推荐的 Node.js 版本。