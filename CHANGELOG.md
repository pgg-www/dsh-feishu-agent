# Changelog

## 0.2.0

适配 DSH 0.4.0-rc.1：

- `engines.dsh` 声明为 `^0.4.0-rc.1`，`dsh.compatibility.dshReleases` 更新为 `0.4.0-rc.1`，peer 依赖范围同步到 `>=0.4.0-rc.1 <0.5.0-0`；
- 宿主入口从 CommonJS 对象改为 ESM（`export function apply` + `export const name/inject`），符合 0.4 的 Host 插件导出形式；
- 移除无意义的 `effect` 服务注入，生命周期只依赖 `ctx.effect` 清理；
- 客户端清单补 `immediately: true`，确保侧边栏入口首屏加载；
- 新增兼容性回归测试（`engines.dsh`、ESM 导出、客户端立即加载）。

## 0.1.0

首个可安装版本：

- 宿主负责复制运行时、启动与守护 Python 服务，禁用时停止；
- 侧边栏面板：概览 / 待审核 / 会话 / 设置；
- 延迟交付、群历史、来源块、排队与插话、跟随回复、群聊 @、文件回传；
- 细粒度授权（MCP / 技能 / 插件 / 执行代理，按人）；
- 主动投递 API 与 CLI；
- 网页 → 飞书消息镜像；
- 自动清理与知识自更新。
