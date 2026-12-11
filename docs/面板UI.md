# 控制看板 UI 重做（0.16.0）

## 设计取向

- 单列信息流 + 统一 12px 圆角卡片，去掉堆叠边框和深浅不一的底色；
- 字号分四级：标题 16.5 / 正文 12.5 / 辅助 11.5 / 徽标 11，字重只保留 500 / 600 / 650；
- 颜色全部走 `--dsw-alias-*` 与 `color-mix`，状态色只用三档：成功绿、提醒橙、失败红；
- 交互态统一：hover 提亮、按下缩放 0.975、键盘焦点 2px 主色环、禁用降到 45% 不透明。

## 结构

```
┌ 机器人图标  名称 / 私人执行助手        在线 · ↻
├ 概览 | 待审核 | 会话 | 设置        ← 分段控件
├ 四张统计卡：已回复 / 待审核 / 失败 / 待补发
├ 徽标行：模型 · 并发 · 本地代理 · 约束数
├ 最近任务（按聊天分组，每组 5 条）        查看全部 ›
```

- **待审核**：卡片式，原文可滚动，主操作「确认执行并回复」，次操作「忽略」。
- **会话**：每个聊天一张卡，开关从复选框换成 iOS 风拨动开关，右上角状态徽标。
- **设置**：分卡片组织——助手名称、默认模型、执行（超时/回执表情/并发模式）、来源块、行为约束、命令、服务。

## 细节改进

| 位置 | 改动 |
|---|---|
| 任务行 | 左侧状态圆点 + 单行摘要 + 状态徽标，取代原先的纯文字列表 |
| 统计卡 | 数值 19px 负字距，异常值自动染红/橙 |
| 状态徽标 | 统一 `Badge` 组件，四档色调 |
| 空状态 | 居中提示文案，不再是裸露一行字 |
| 弹窗 | 16px 圆角 + 遮罩模糊，Esc 关闭 |
| 滚动条 | 收窄到 8px 并半透明 |
| 徽标行 | 把模型/并发/代理/约束数压成一行，减少纵向噪音 |

## 验证

- `node --check` 通过；
- 客户端护栏 4/4（清单、inject、补丁行、注册与渲染）；
- 插件 `@local/dsh-blake-control` **0.16.0**，`application: applied`。

刷新 DSH 页面即可看到新面板。

## 深色模式修正（0.16.1）

第一版用了不存在的 token（`--dsw-alias-on-surface` / `--dsw-alias-surface` / `--dsw-alias-primary`），亮色下靠继承勉强正常，深色下分段控件的选中胶囊回退成白底，而文字继承为浅色 → 看不见文案。

现在全部换成 DSH 真实 token（来自 `dsh-client-ui-theme/design-platform.css`）：

| 用途 | token |
|---|---|
| 正文 / 次要文字 | `--dsw-alias-label-primary` / `label-tertiary` |
| 卡片底色 | `--dsw-alias-card-fill` |
| 分段槽 / 选中胶囊 | `--dsw-alias-bg-layer-2` / `bg-layer-3` |
| 弹窗底色 | `--dsw-alias-bg-overlay` → `bg-layer-1` → `Canvas` |
| 边框 | `--dsw-alias-border-l2` |
| 主色 | `--dsw-alias-brand-primary` |
| 状态色 | `--dsw-alias-state-success/warn/error-primary` |
| 开关滑块 | `--dsw-alias-switch-thumb` |
| 滚动条 | `--dsw-alias-scrollbar-bg-l2` |

另外给根节点加了 `color-scheme: light dark`，弹窗底色兜底用系统色 `Canvas`，任何主题下都不会再出现白底浅字。

## 按钮与开关对比度（0.16.2）

深色下按钮文案发虚，是因为主按钮底色用了会随主题变浅的 `brand-primary`，白字压在上面。

改成：

| 元素 | 样式 |
|---|---|
| 主按钮 | 底色 `--dsw-alias-button-primary-fill`（兜底 #2563eb），文字 `--dsw-alias-label-primary-inverted`（兜底 #fff） |
| 次级按钮 | 1px `border-l2` 描边 + `label-primary` 文字，禁用降到 50% |
| 「查看全部」 | 主色 14% 底的胶囊，主色文字 |
| 刷新 ↻ | 24×24 圆角方块，`bg-layer-2` 底 |
| 删除约束 × | 改用 `state-error-primary` 红色 |
| 开关 | **开启=绿**（`state-success-primary`，兜底 #34c759），**关闭=红**（`state-error-primary`，兜底 #e5484d），滑块 `switch-thumb` |
| 分段选中 | 底色 `button-ghost-active-fill` / `bg-layer-3`，加内描边提升边界感，字重 650 |

## 来源块说明与开关配色（0.16.3）

- 来源块四个字段各带 `title` 提示与一行图例：
  - `senderName` 谁说的，避免张冠李戴；
  - `conversationTitle` 在哪说，给模型场景感；
  - `chatId` 会话标识，供历史查询定位；
  - `threadId` 同群多话题时区分上下文。
- 字段下方补一句「只输出消息里真实存在的值」，减少误配期待。
- 开关尺寸 32×19 缩小一档；绿色改为与底层图层混合的 64% 柔和绿，红色 62%，不再刺眼但红绿语义保留。

## 执行中任务的手动终止（0.17.0）

- 概览顶部新增「正在执行」卡片：列出每个运行中的聊天、开始时间（HH:MM:SS）和「终止」按钮；
- 最近任务列表里 `running` 状态的行也带红色「终止」按钮；
- 终止动作调用 `POST /stop {chat_id}`：结束该任务的 headless 进程、清空排队与补充指令、任务状态记为 `cancelled / USER_STOPPED`，并在聊天里回一句「已按你的要求终止当前任务」。

实测（同进程）：

```text
running: True | key: om_stop2_… | started: 2026-12-09T12:56:27Z
payload.running: [{chat_id, chat_name, key, started_at}]
stop -> {stopped: True, key: om_stop2_…}
task: cancelled | error: USER_STOPPED | running after: False
```

## 最近任务显示发送方与原文（0.18.1）

之前任务行显示的是拼好的 `prompt`，里面混着来源块和 chat_id 提示，看不出是谁在问什么。

现在：

- 服务端在派发时记录 `user_text`（原始消息，最多 1200 字）与 `sender_name`；
- `/status` 的 tasks 额外返回 `user_text`、`sender_name`、`chat_type`、`result_text`；
- 面板任务行渲染为「状态点 · 发送方 · 原文摘要 · 状态徽标」，悬停显示完整原文；
- 历史任务没有 `user_text` 时，前端会剥掉 `<blake_source>`、引导语与「当前聊天 chat_id」行再取首行；
- 旧记录里存的是 `ou_...` 的发送者，会用聊天成员列表在返回前解析成姓名（解析不到的留空，不显示裸 ID）。

实测：13 条历史任务的 `ou_546a…` 全部解析为「范钰镇」，新任务直接写入姓名与原文。

## 群聊 @ 提问者开关（0.20.1）

设置 → 跟随回复卡片底部新增「群聊回复时 @ 提问者」开关，对应 `POST /mention {group_mention_asker}`。
