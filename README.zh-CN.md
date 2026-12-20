# Point to AI

## 别再花 Token 跟 AI 解释「我说的是另一个按钮」。

Point to AI 是一款 Chrome 浏览器扩展。直接在网页上点选要改的地方，把多处修改一次说清。你可以把指令交给 AI，把带标注的页面发给同事，交付前再一键审查界面细节。

**[前往 Chrome 网上应用店安装](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd)** · [在线体验 V2.0](https://okkwang-crypto.github.io/point-to-ai/) · [English](README.md)

本仓库和在线演示展示 V2.0，商店可安装的版本以商品页为准。

## 01　少几轮来回，省下返工消耗的 Token

页面上有三个按钮。你想把中间的「定时任务」改成「定时」，却先得解释它在哪一排、挨着谁、哪些地方别动。

**点中按钮，直接写下你想改的内容。**

> 改成「定时」。保留按钮样式和点击行为，旁边两个按钮不动。

[![在 V2.0 英文演示中选中三个按钮中间的 Scheduled tasks，右侧意见要求将其改名为 Schedule 并保持样式](docs/assets/annotation-en.png)](https://okkwang-crypto.github.io/point-to-ai/)

继续点选其他要改的地方，分别写下意见。打开「修改意见」→「复制指令」，把整份清单粘贴给编程助手。点选元素时，插件会把它的定位信息和你的意见放在一起。经你确认的样式调整还会写明属性、原值和目标值。

**省在哪里？** 当 AI 能据此找对对象、理解修改范围，就有机会省掉追问、改错再重写的轮次。本地设计审查不消耗模型词元（Token）。编程助手读指令和改代码仍有消耗，整项任务能省多少取决于减少的返工量。[如何验证](docs/tests.md)

## 02　把修改意见留在网页上，让同事一点就能定位

具体到一个控件，就点选它并「添加意见」。整页都要遵守的要求，用「添加全局修改」写一次。下面用同一个任务列表举例。

| 谁在提意见 | 在哪里标注 | 可以这样写 |
| --- | --- | --- |
| 产品经理确认需求 | 点选「批量删除」 | 没有选中任务时禁用。选中后，确认弹窗要显示将删除的任务数。 |
| 设计师走查界面 | 点选首行的状态标签，附上参考图 | 图标和文字间距改为 4 像素。只调整这个标签，保留行高。 |
| 测试工程师报告问题 | 点选分页器，附上复现截图 | 在第 3 页切换到「已完成」，列表为空。手动回到第 1 页才有结果。切换筛选时应回到第 1 页。 |
| 运营审核文案 | 用「添加全局修改」说明范围 | 本页所有「立即执行」改成「运行一次」。定时任务里的「执行频率」保留。 |

**交给同事** · 导出带标注的网页副本（HTML），对方打开后可以点击意见定位到原来的控件。需要附在工单里，就导出文本清单（Markdown）。

**交给 AI** · 把手写意见和确认过的审查建议一起复制。编程助手负责改源码，你可以对照原来的标注逐项验收。[查看复制、导出和定位测试](docs/evidence/journey-excerpt.json)

## 03　一键审查，去掉藏在细节里的「AI 味」

一排卡片用了三种圆角，两个同尺寸的按钮却看着一高一低。打开「设计审查」检查整页，或框选一组组件。相似的间距、字号、圆角和对齐问题会归在一起，方便你集中处理。

**试试看，下面 7 个按钮一样高，哪两个按钮的文字偏上了？**

[![7 个按钮高度都是 38 像素，其中两个按钮的文字偏上 4 像素。动图根据 V2.0 测试样例绘制。](docs/assets/four-pixels.gif)](https://okkwang-crypto.github.io/point-to-ai/4px.html#zh)

[亲手找出这 4 像素](https://okkwang-crypto.github.io/point-to-ai/4px.html#zh) · [在示例工作台试用设计审查](https://okkwang-crypto.github.io/point-to-ai/)

在这组测试里，第 4、5 个按钮上内边距为 4 像素，下内边距为 12 像素。把上下都调成 8 像素，文字就居中了。按钮仍然高 38 像素，另外 5 个没有出现在修改清单中。[查看实际导出结果](docs/evidence/extension-excerpt.json)

点击「采用推荐值」批量选中可用建议，预览后保留有意设计的差异，再点「添加到修改意见」。你决定哪些细节值得统一，不用再一个个量、一个个改。

<details>
<summary>查看四张卡片一起试改高度的截图</summary>

![示例工作台中的四张卡片，最小高度从 118 像素预览为 120 像素](docs/assets/review-zh.png)

</details>

## 第一次使用

在电脑上从 [Chrome 网上应用店](https://chromewebstore.google.com/detail/point-to-ai/hgohppepleoiifodcdpohemobijkjfgd) 添加扩展。打开普通网页，在浏览器「扩展程序」菜单中启用 Point to AI。先点一个元素，写下意见并保存，再到「修改意见」复制指令。

也可以打开 [V2.0 在线演示](https://okkwang-crypto.github.io/point-to-ai/)，无需安装或配置模型密钥。

## 数据与边界

审查在浏览器本地运行。插件不会主动把审查意见发给外部模型。复制和导出前，请检查网址、页面文字、表单和附件。导出的网页副本打开时可能请求外部资源。浏览器保护页无法启用扩展，本地页面需要允许访问文件网址。[权限与限制](docs/privacy.md)

## 从源码构建

需要 Python 3.10 或更高版本，脚本语法检查使用 Node.js 24。浏览器回归还需安装 Chrome 与测试依赖。

```sh
python3 src/v2/build.py
python3 src/v2/verify.py
node evals/check-standalone.mjs Point-to-AI-V2.0.html
```

构建完成后，在本地打开 `Point-to-AI-V2.0.html` 查看效果。[测试证据](docs/tests.md) · [工程说明](src/v2/README.md) · [许可说明](NOTICE.md)

[提交脱敏样例](https://github.com/OkkWang-crypto/point-to-ai/issues/new/choose) · 如果它帮你少解释了一轮，欢迎给仓库点颗星。
