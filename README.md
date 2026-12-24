# Vision’s Last Exam · 任务评审

内部评审版。仓库为私有，未启用 GitHub Pages。仅向获授权的评审成员开放。

## 打开题库

1. 在本仓库的 **Code → Download ZIP** 下载后解压，或用 Git 克隆。
2. 双击 `docs/index.html`。保留整个 docs 文件夹，无需安装 Node 或 Python。
3. 也可以在仓库根目录执行 `python -m http.server 8080 --bind 127.0.0.1 --directory docs`，在本机访问 http://127.0.0.1:8080/ 。

访问原仓库和提交反馈需要网络及相应 GitHub 权限。本仓库包含 122 题、缩略图、题面、答案与判分依据。完整输入约 1.66 GB，克隆版按需从指定版本的公开原仓库读取。离线构建的本地副本优先读取 docs/media 中的输入，缺失时会回退至原仓库。

![视觉题库首页](preview.png)

## 浏览、核对与反馈

- 首页三排题卡按随机顺序滚动。点击任意题卡打开详情，关闭后回到原处。点击「重新随机」同时打乱三排顺序。下方的线稿示例也能点击打开原题。
- 鼠标悬停会暂停当前排，可在触屏上横向滑动，也可用 Tab 聚焦后通过左右方向键浏览。题卡区右上角可暂停或继续全部滚动。开启系统减少动态效果后，题卡默认静止。
- 点击 **Tasks** 或直接打开 `docs/index.html#tasks` 进入完整题库。
- 完整题库每次显示 9 道题，点击「重新抽取」换一组。同一筛选范围内优先抽完剩余任务，再从新一轮补齐。匹配结果不足 9 道时仅显示实际数量。支持按领域、模态、能力和浏览进度筛选。按 / 搜索，Esc 关闭弹窗。
- 封面用于导航。点开题目后，只有“模型输入”区域和原题面属于模型可见信息。对照“答案与依据”核验原始标注、评分条件及来源。中文题名用于索引，保留模型实际看到的原文。多文件题可以切换文件。JSON 试答只检查与参考解是否一致，接受区域、数值容差、部分分数或多个可行解请以原评分器为准。
- 收藏和已查看状态仅保存在浏览器中，试答内容只留在当前页面内存。
- 修改建议和新题建议使用不同的 Issue 标题。页面会先提示保留格式，再预填标题、来源 ID、原题链接和正文结构。GitHub 上由提交者确认发送。
- 题目右下角的“受到启发提交新任务的PR”提供完整示例 ZIP、文件树、构造说明、验证命令、文件夹上传和 PR 入口。请将解压后的完整任务文件夹放进 `tasks/` 的新分支。私有评审阶段，反馈与投稿均发往此仓库。
- 评测结果采用项目 README 公布的 10 个模型汇总通过率，未据此推断任何逐题成绩。

## 维护

- **微信群二维码** 直接把 `docs/wechat.png` 替换为二维码 PNG，保留文件名。大于 1 像素的图片加载后会自动显示扫码说明。
- **模型结果** TODO 等项目提供逐题记录后，在 `docs/results.js` 中按任务 ID 填入记录。每项为 `{model, passed, note}`，其中 passed 为布尔值。不要把未测视为失败。
- **隐私与发布** 当前配置 `docs/config.js` 中的 privateReview 控制标识和投稿去向，不能作为访问控制。个人账号不提供私密 Pages 站点。请在审核通过及素材许可核对完成后，另行准备干净的发布副本，避免公开私有评审历史、Issue 或投稿。发布目录为 docs，资源使用相对路径。未配置定时发布或自动变更可见性。参见 [GitHub Pages 访问控制](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)。
- **刷新数据** 需要 Python 3.11+，并在本地准备原项目完整检出目录。运行下列命令会重建静态索引和完整投稿示例。工具读取任务文件，不运行任务脚本。

```sh
python tools/build.py vision /path/to/vision-last-exam --offline
# 省略 --offline 可仅建立指向原项目的输入链接。
python tools/check.py --offline
```

中文展示标题保存在 `tools/vision-titles.json`。本地大文件目录 `docs/media/` 已排除出 Git。仓库版检查使用 `python tools/check.py`。

## 页面布局

首页、投稿说明和题库布局参考 [PLE](https://ple-bench.com/)。示例使用本项目题目和自绘的 SVG 线稿。原题与可核验的材料在题目详情中查看。导航与浏览器图标沿用 [Vision’s Last Exam 的 GitHub 头像](https://avatars.githubusercontent.com/u/371169715?v=4)。

## 来源

题库快照取自 [vision-last-exam/vision-last-exam @ 00bc321](https://github.com/vision-last-exam/vision-last-exam/tree/00bc321b1c624994c178263dd4ec124e94739eb0)。缩略图来自 [VLE 项目页](https://vision-last-exam.github.io/tasks/)，项目许可保留在 [VLE-LICENSE.txt](docs/VLE-LICENSE.txt)。素材权利归原作者，具体来源及授权见原项目。界面使用 Google Sans Flex、Lucide、Simple Icons、Marked 和 DOMPurify，相关许可在 `docs/vendor/`。
