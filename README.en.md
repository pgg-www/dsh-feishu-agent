# Feishu Agent

Bring DeepSeek Harness into Feishu (Lark): mention the bot in a group or DM it directly, and it answers in-thread.

## Features

- **Answer on mention** in groups, with chat context and quoted replies; auto-mentions the person it is replying to.
- **Follow-up window**: keeps answering the next N messages even without an @ (separate counts for DMs and groups).
- **Human review** for commitments, pricing and metric definitions — those never auto-send.
- **Deferred delivery**: a slow task keeps running and posts its result later; ambiguous sends are never retried.
- **Group history**: 14-day rolling local store, queryable from chat.
- **Files and images** in and out, with size limits and image downscaling.
- **Data access** through Holo (read-only SQL) and Jinguo BI MCP servers.
- **Per-person grants** for MCP servers, skills, plugins and local agents, enforced per run.
- **Web ↔ Feishu mirror** (opt-in) and **self-updating knowledge** digest.
- **Sidebar panel** with overview, review queue, chats and settings.

## Compatibility

| DSH | Plugin | Notes |
|---|---|---|
| 0.4.0-rc.1 | 0.2.0 | ESM host entry, `engines.dsh: ^0.4.0-rc.1`, client loads with `immediately: true` |
| 0.2.2-rc.5 | 0.1.0 | Legacy manifest |

## Install

```sh
dsh plugin add dsh-feishu-agent
```

The host copies the Python runtime to `~/.dsh/feishu-agent/blake-supervisor`, supervises it while the plugin is enabled, and stops it on disable/uninstall.

## Requirements

- `lark-cli` signed in as the bot
- Python 3.9+
- Chrome with a HoloWeb session (only for Holo SQL)

## Configuration

Edit `~/.dsh/feishu-agent/blake-supervisor/config.json` or use the panel. See `blake-supervisor/config.example.json`.

## License

MIT
