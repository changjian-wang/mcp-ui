# 受支持的宿主

`@mcp-ui/*` 系列包同时适用于 MCP Apps 宿主和传统 MCP-UI 宿主。

::: tip 关于本页
本页是英文原版 [原文](/guide/supported-hosts) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

## MCP Apps 宿主

这些宿主实现了 [MCP Apps SEP 协议](https://github.com/modelcontextprotocol/ext-apps)，并支持带 `_meta.ui.resourceUri` 的工具：

| 宿主 | 支持情况 | 备注 |
| :--- | :-------: | :---- |
| [Claude](https://www.claude.ai/) | ✅ | ✅ |
| [VSCode](https://github.com/microsoft/vscode/issues/260218) | ✅ | |
| [Postman](https://www.postman.com/) | ✅ | |
| [Goose](https://block.github.io/goose/) | ✅ | |
| [MCPJam](https://www.mcpjam.com/) | ✅ | |
| [LibreChat](https://www.librechat.ai/) | ✅ | |
| [mcp-use](https://mcp-use.com/) | ✅ | |
| [Smithery](https://smithery.ai/playground) | ✅ | |

对于 MCP Apps 宿主，在客户端使用 `AppRenderer`：

```tsx
import { AppRenderer } from '@mcp-ui/client';

<AppRenderer
  client={client}
  toolName={toolName}
  sandbox={{ url: sandboxUrl }}
  toolInput={toolInput}
  toolResult={toolResult}
/>
```

## 其他宿主

| 宿主 | 渲染 | UI 操作 | 备注 |
| :--- | :-------: | :--------: | :---- |
| [ChatGPT](https://chatgpt.com/) | ✅ | ⚠️ | [Apps SDK 指南](/zh/guide/apps-sdk) |
| [Nanobot](https://www.nanobot.ai/) | ✅ | ✅ |
| [fast-agent](https://fast-agent.ai/mcp/mcp-ui/) | ✅ | ❌ | |

## 图例

- ✅：完全支持
- ⚠️：部分支持
- ❌：尚不支持
