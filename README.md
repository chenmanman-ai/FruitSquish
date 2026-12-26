# 水果捏捏 · FruitSquish

用手势或鼠标捏开橙子、西瓜和 19 颗阳光青提。西瓜会从指尖落点裂开，青提可以一颗颗按破，橙子沿着瓣缝露出果肉。

![三种水果的试玩画面](preview.jpg)

## 三种方式开始玩

### 1. 📦 下载离线版（推荐）

1. [下载 FruitSquish 离线包（ZIP）](https://github.com/chenmanman-ai/FruitSquish/archive/refs/heads/main.zip)，也可以点仓库上方的 **Code → Download ZIP**。
2. 完整解压，找到和 README.md 同一层的 **`index.html`**，用新版 Chrome 或 Edge 打开。
3. 选一种水果就能玩。下载后无需联网、注册或安装开发工具。下次直接打开这个文件即可。

如果浏览器不允许本地文件使用摄像头，可以用鼠标玩，或选择下面的在线版。

### 2. 🎮 在线直接试玩

[打开水果捏捏网页版](https://chenmanman-ai.github.io/FruitSquish/)

无需下载 ZIP 或登录 GitHub。首次打开需要加载约 32 MB 的资源，请等水果出现后再操作。想用手势时，点击「开启摄像头」并允许浏览器访问相机。

### 3. 🍴 Fork 并发布自己的版本

想改造玩法或拥有自己的试玩链接？登录 GitHub 后按以下步骤操作。喜欢这个项目的话，欢迎点一颗 ⭐！

1. [Fork FruitSquish](https://github.com/chenmanman-ai/FruitSquish/fork)，选择自己的账号，点击 **Create fork**。
2. 在**自己的仓库**中打开 **Settings → Pages**。
3. 在 **Build and deployment** 下，将 **Source** 设为 **Deploy from a branch**。
4. 在 **Branch** 选择 **`main`** 和 **`/ (root)`**，点击 **Save**。
5. 等待几分钟，回到 **Settings → Pages**，点击 **Visit site**。如果保留了仓库名，网址就是 `https://你的用户名.github.io/FruitSquish/`。

修改玩法后，按下方「改造玩法」重新生成根目录的 `index.html`，再将修改推送到自己的 `main` 分支。要获取原项目的更新，可在自己的仓库点 **Sync fork → Update branch**。

## 怎么玩

三种方式的操作相同。按住橙子约一秒再松开，西瓜和青提可以直接点。按住拖动能拉扯果肉。

每种水果独立计数。切换保留进度，满 15 次可恢复当前水果，刷新重置全部。长按或双手同时发力只计一次。

### 摄像头玩法

点击「开启摄像头」后授权，先在镜头前张手。视频只在浏览器本地处理。关闭摄像头即可继续用鼠标玩。

| 动作 | 反应 |
| --- | --- |
| 张手移动 | 对准落点，松开重新定位 |
| 弯曲食指 | 局部按压，西瓜轻裂、青提单颗破皮 |
| 拇指和任一指捏合 | 深捏，松开再捏 |
| 捏住向两侧拉 | 拉开果肉 |
| 握拳 | 加深裂口，后期揉合 |

若浏览器限制本地文件使用摄像头，可安装 Python 3 后在项目根目录运行 `python3 serve.py`（Windows 可用 `py serve.py`）。Mac 也可双击 `启动水果捏捏.command`。只监听本机，按 Ctrl+C 停止。需要支持 WebGL 2 的浏览器。

## 改造玩法

运行 `python3 serve.py` 直接预览 `web/` 源码。修改后刷新浏览器，最后运行 `python3 build.py` 重新生成根目录离线 HTML。两条命令都只用 Python 标准库。新增运行资源或修改导入方式时，同步检查 `offline.js` 的离线路径映射。

| 文件 | 可修改内容 |
| --- | --- |
| `web/index.html`、`web/catalog.js` | 页面、玩法说明、声音配置 |
| `web/app.js` | 相机、手部追踪、手势阈值、计次和切换 |
| `web/orange.js`、`web/pulp.js` | 橙瓣、果肉与揉合 |
| `web/watermelon/fractures.js` | 西瓜裂纹路径、开口及瓜皮断面 |
| `web/grape/index.js`、`layout.json` | 青提布局、触碰范围与形变 |
| `web/soft.wav`、`web/snap.wav` | 橙子按压声和破裂声，与本地定版一致。运行 `orange_audio.py` 会用合成声覆盖这两个文件 |

项目包含浏览器运行所需的模型及依赖，不包含 Blender 工程或参考视频。

## 许可

原创代码与原创资源采用 [MIT](LICENSE)。录屏提取的两段橙子音效不在 MIT 授权范围内。外部依赖和模型保留各自的许可，见 [第三方说明](THIRD_PARTY.md)。
