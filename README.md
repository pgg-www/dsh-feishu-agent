# 飞书智能体助手

把 DeepSeek Harness 接进飞书：私聊和群里 @ 它就能干活，结果回在原消息下，决策类内容先送人工确认。

## 功能

- **群里 @ 即答**：读取群上下文，回复时引用原消息；点名或回复某人时自动 `@` 对方。
- **发言后跟随**：Blake 发言后仍关注接下来 N 条回复，别人不 @ 也会继续作答（私聊/群聊条数可分别设置）。
- **人工审核**：承诺、报价、指标口径、上线状态等决策类消息只入草稿，面板确认后才发送。
- **延迟交付**：任务超时不再丢结果，继续跟踪并在完成后补发到原会话；发送结果不确定时不重试，避免重复消息。
- **群消息落盘**：保存最近 14 天的聊天记录，@ 时可回溯查询、列文件。
- **文件与图片**：附件自动下载，图片超限先压缩；回复可回传文件/图片。
- **数据取数**：内置 Holo（只读 SQL）与金果 BI 的 MCP 接入，按「Holo → BI」顺序取数。
- **细粒度授权**：按人限制 MCP、技能、插件、执行代理，逐项开关，授权在三层生效（运行补丁、技能目录、执行代理白名单）。
- **网页 ↔ 飞书同步**：可选把 DSH Web 里该会话的新消息转发到飞书。
- **知识自更新**：定期把聊天与回答提炼成长期知识，写入 `~/.dsh/feishu-agent/runtime/blake-knowledge/latest.md`。
- **可视化面板**：侧边栏入口，概览 / 待审核 / 会话 / 设置，可终止运行中的任务。

## 兼容性

| DSH | 插件版本 | 说明 |
|---|---|---|
| 0.4.0-rc.1 | 0.2.0 | 宿主入口改为 ESM，`engines.dsh: ^0.4.0-rc.1`，客户端 `immediately: true` |
| 0.2.2-rc.5 | 0.1.0 | 旧版清单 |

升级到新版 DSH 后，插件管理器会用 `engines.dsh` 判定兼容；低于 0.4.0-rc.1 的 DSH 会拒绝加载 0.2.0。

## 安装

```sh
dsh plugin add dsh-feishu-agent
```

或从本地目录安装：

```sh
dsh plugin add /path/to/feishu-agent
```

安装后插件会自动：

1. 把 Python 运行时复制到 `~/.dsh/feishu-agent/blake-supervisor`；
2. 启动常驻服务（面板 API `127.0.0.1:8791`）；
3. 在侧边栏出现「飞书助手」入口。

禁用或卸载插件时服务随之停止，不留后台进程。

## 前置条件

| 依赖 | 说明 |
|---|---|
| `lark-cli` | 飞书 CLI，已用机器人身份登录：`lark-cli auth login --as bot` |
| 面板端口 | 默认 8791，可在 `cordis.patch.yml` 的 `config.port` 改 |
| Python 3.9+ | 用于运行时（无第三方依赖） |
| Chrome（可选） | 需要 Holo SQL 取数时，保持 HoloWeb 登录；插件会自动拉起并守护 |

## 配置

首次安装会生成 `~/.dsh/feishu-agent/blake-supervisor/config.json`（从 `config.example.json` 复制）。关键字段：

```json
{
  "agent_name": "Blake",
  "owner_open_id": "ou_xxx",
  "bot_open_id": "ou_yyy",
  "default_model": {"provider": "deepseek-account", "model": "deepseek-flash"},
  "task_timeout": 1200,
  "busy_mode": "queue",
  "followup": {"enabled": true, "p2p": 2, "group": 3, "window_minutes": 10},
  "grants": {
    "owner": {"mcp": "*", "skills": "*", "plugins": "*", "agents": "*"},
    "others": {"mcp": ["holo-sql"], "skills": [], "plugins": [], "agents": []}
  }
}
```

面板「设置」里可以改名字、模型、超时、跟随条数、授权、清理与知识更新等，不必手改 JSON。

## 面板 API

| 接口 | 用途 |
|---|---|
| `GET /status` | 面板数据（任务、聊天、授权、延迟交付） |
| `POST /confirm` `/drop` | 审核草稿 |
| `POST /stop` | 终止运行中的任务 |
| `POST /send` | 主动投递：`{target, text}` |
| `POST /grants` | 细粒度授权 |
| `POST /context` | 来源块配置 |
| `POST /retention` `/knowledge` | 清理与知识更新 |

写操作需要请求头 `X-Blake-Panel: 1`。

## 安全边界

- 决策类消息永不自动外发；
- 本地执行代理只允许所有者触发；
- 授权按运行生成补丁：未授权的 MCP 直接 `disabled`，技能只挂授权目录；
- 不保存任何飞书应用密钥，凭据沿用 `lark-cli` 的登录态。

## 目录

```
index.js                宿主：复制运行时、守护服务生命周期
client.js               侧边栏面板
cordis.patch.yml        bundle 补丁
blake-supervisor/       Python 运行时（监听、审核、延迟交付、历史、授权）
assets/icon-180.png     市场图标
docs/                   各功能说明
```

## 开发

```sh
npm test          # 客户端注入与注册护栏
dsh plugin add .  # 本地安装
```

## 许可

MIT
