# Point to AI V2.0

此工程以最后一版含四步引导的 `Point-to-AI-V092.html` 为只读输入。扩展、独立预览和回归测试使用同一套产品逻辑。扩展不注入预览页中的样例网页和语言条。

安装扩展请前往 [Chrome 网上应用店](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd)。以下步骤供开发者复现构建和运行测试。

## 构建

在解压后的工程根目录运行下列命令。构建只需要 Python 3.10 以上和标准库。JavaScript 检查需要 Node.js，本次使用 Node.js 24。

```sh
python3 src/v2/build.py
python3 src/v2/verify.py
node evals/check-standalone.mjs Point-to-AI-V2.0.html
```

构建输出位置如下。

- `Point-to-AI-V2.0-Chrome.zip` 是本地构建生成的商店提交文件，根目录含 Manifest V3。
- `Point-to-AI-V2.0.html` 为带样例数据的独立预览。
- `Point-to-AI-V2.0-Source.zip` 可通过 `python3 src/v2/distribute.py source` 另行生成。

Chrome 更新版本为 `2.0`，对外展示 `V2.0`。npm 使用三段版本号 `2.0.0`。保留旧存储键和内部 API 别名，以便读取已保存的本地意见和设置。不得把这些标识用作上架版本号。

## 改动入口

- `src/v2/build.py` 校验输入散列和脚本结构，读取材料后分别生成两套产物。原输入变动会触发校验失败，应核对匹配位置后再更新输入版本。
- `inject.py` 与 `bridge/` 处理用户点击后注入、当前标签页状态、存储作用域、页面滚动、框选和弹窗。权限只在源清单里维护。
- `ui.txt` 和 `compact.txt` 按简中、英语、繁中、日语、韩语、德语、法语、西语、巴西葡语排列。每行九列，竖线分隔。`store.txt` 定义各语言的扩展简介和操作标题。
- `locale.js` 处理动态数量、状态、进度和辅助标签。`suggest.js` 生成当前语言的属性建议，不改写已输入的意见。`layout.css` 定义插件内部的窄屏布局。
- `clipping.js` 按嵌套容器逐层取可见交集。`sync.js` 监听面板和框选变化，合并同一帧的更新。
- `realm.js`、`calibration.js` 和 `optics.js` 用于扩展工具栏。加载时在隔离的临时文档中执行随包提供的 React 与 WebGL2 校准，完成后移除临时文档和渲染资源。工具栏沿用 V092 的位移与高光合成方式。无 WebGL2 时使用普通表面。右侧工作区保持原版样式。
- `src/v088/components/liquid-glass/`、`calibrate.jsx` 和锁文件记录校准实现的上游来源。通常构建直接使用归档的校准脚本，不需要重新安装 React。字体、图标、JSZip 和渲染库的许可见 `src/v2/bridge` 和 `glass-notices.txt`。

## 回归

安装本机 Chrome 与测试依赖后运行。使用已装的 playwright-core 时可设置 `PTAI_PLAYWRIGHT` 为其绝对路径。Chrome 测试使用临时用户配置，不需要真实用户账号。规则样本首次运行会按 `evals/v084/fixtures.mjs` 下载并校验组件库测试文件，已有缓存可设置 `PTAI_FIXTURES` 指向其目录。正式扩展不下载这些文件。

```sh
npm install
npm run build
npm run check
npm test
```

单独运行可用 `npm run test:rules`、`npm run test:ui`、`npm run test:chrome:features`、`npm run test:chrome:performance`。也可直接运行 `node evals/v2/run.mjs languages edges` 等指定用例。压力测试单独运行，避免其他浏览器争抢资源。默认的性能阈值在 `evals/v2/performance.mjs` 末尾。

`evals/v2/results/` 写入日志、JSON、截图和输入散列。运行时不要重建输入产物。回归结果只适用于实际测试的浏览器、数据与状态。脚本不会连接商店后台或发布扩展。
