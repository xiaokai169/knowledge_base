# 知识库 · 个人第二大脑

一个本地优先的个人知识库桌面应用。核心目标只有一句话：**让「存进去」和「找出来」之间的路径足够短。**

流程被拆成三步——**收集 / 检索 / 复用**，界面的每一处都围绕这三步设计。

## 功能

- **收集**：`Ctrl N` 一键新建，套用固定模板，先丢进「收件箱」（待整理）。
- **检索**：
  - 全文搜索，**优先命中「一句话价值」**（标题、标签次之）。
  - 按状态（待整理 / 可用 / 已复用）、类型（概念 / 方法 / 案例 / 资源）、标签筛选。
  - `[[标题]]` 双向链接，自动计算**反向链接**。
- **复用**：
  - 在笔记里追加「复用记录」，笔记越用越准。
  - 复用记录存在时自动把状态标为「已复用」。
- **编辑**：所见即所得（Tiptap）＋ 一键切换 Markdown 源码；浅色 / 深色主题。
- **本地 Markdown**：每条笔记就是一个 `.md` 文件，严格按模板格式落盘，可用任何编辑器打开。

## 数据存放位置

笔记以纯文本存放在应用数据目录下的 `notes/` 中：

```
Windows: %APPDATA%\zhishiku\notes
```

侧边栏底部「打开数据文件夹」可直接打开该目录。每条笔记的文件名是 `标题-slug-随机后缀.md`，内容形如：

```markdown
# 标题

- 类型：方法
- 标签：#知识管理 #工作流
- 来源：原创
- 记录日期：2026-12-02
- 状态：可用

## 一句话价值

…

## 正文

…

## 关联

- [[另一条笔记]]

## 复用记录

- 2026-12-02：用于……
```

> 建议：整个 `notes` 目录可以放进自己的网盘 / Git 仓库做备份与多端同步。

## 开发

```bash
npm install
npm run dev      # 开发模式（热更新）
npm run build    # 类型检查 + 构建
npm start        # 以构建产物启动应用
npm run dist     # 打包 Windows 安装程序到 release/
```

## 快捷键

| 快捷键 | 作用 |
| --- | --- |
| `Ctrl N` | 新建笔记 |
| `Ctrl K` | 聚焦搜索框 |

## 自动更新

应用集成了 `electron-updater`：安装版启动后会自动检查 GitHub Releases 上的新版本，发现更新时在顶部横幅提示「下载更新 → 重启并安装」，侧边栏底部也有「检查更新」入口。

### 发布新版本

1. 修改 `package.json` 中的 `version`，例如 `0.1.0` → `0.1.1`。
2. 执行：

   ```bash
   npm run release
   ```

   脚本会构建、打包，并把安装包、`latest.yml`、blockmap 上传到 GitHub Releases（自动复用 `gh auth` 的登录态作为令牌）。
3. 旧版本用户下次启动时会收到更新提示。

> 发布说明：安装包等二进制文件放在 GitHub Releases，而非提交进 Git 仓库，避免仓库体积膨胀。

## AI 整理

在「新建笔记」里粘贴随手写的内容，点「用 AI 整理」，AI 会按固定模板生成标题、类型、标签、一句话价值、正文和关联，预览确认后入库。

首次使用需在侧边栏底部「AI 设置」里填写 OpenAI 兼容接口（密钥只保存在本机 `settings.json`）：

| 服务 | Base URL | 模型示例 |
| --- | --- | --- |
| DeepSeek | https://api.deepseek.com/v1 | deepseek-chat |
| Kimi | https://api.moonshot.cn/v1 | moonshot-v1-8k |
| 智谱 | https://open.bigmodel.cn/api/paas/v4 | glm-4-flash |
| OpenAI | https://api.openai.com/v1 | gpt-4o-mini |
| 本地 Ollama | http://localhost:11434/v1 | qwen2.5 |

## 分组（父级）

在「全部笔记」视图点「分组」即可新建一个分组作为父级，把笔记归入后，列表会按分组分节展示、可折叠；笔记面板里也能直接设置分组。

## 技术栈

Electron 33 · React 18 · TypeScript · Vite（electron-vite）· Tailwind CSS · Tiptap · zustand · electron-updater
