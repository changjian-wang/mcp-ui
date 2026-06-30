# 介绍

欢迎阅读 MCP Apps SDK 文档！

`@mcp-ui/*` 系列包提供了用于构建 [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) 的工具——为模型上下文协议（Model Context Protocol，MCP）工具打造交互式 UI 组件。本 SDK 实现了 MCP Apps 标准，让 AI 应用内能够呈现丰富的 HTML 界面。

你可以使用 [GitMCP](https://gitmcp.io/idosal/mcp-ui) 让你的 IDE 访问 `mcp-ui` 的最新文档！
<a href="https://gitmcp.io/idosal/mcp-ui"><img src="https://img.shields.io/endpoint?url=https://gitmcp.io/badge/idosal/mcp-ui" alt="MCP Documentation"></a>

::: tip 关于本页
本页是英文原版 [Introduction](/guide/introduction) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。文中的架构示意图保留了英文术语。
:::

## 背景

MCP-UI 率先提出了「在模型上下文协议之上构建交互式 UI」这一理念。在 MCP Apps 成为标准之前，本项目就演示了 MCP 工具如何返回丰富、可交互的 HTML 界面，而不仅仅是纯文本，从而在 AI 应用中实现 UI 组件。

MCP-UI 中探索出的模式与思路，直接影响了 [MCP Apps 规范](https://github.com/modelcontextprotocol/ext-apps) 的制定——该规范将「通过 MCP 交付 UI」标准化。如今，`@mcp-ui/*` 系列包在实现这一标准的同时，依然延续着项目最初的愿景：让构建美观、可交互的 AI 工具体验变得简单。

## 什么是 MCP Apps？

MCP Apps 是一套将交互式 UI 附加到 MCP 工具上的标准。当某个工具关联了 UI 时，宿主（host）可以将该 UI 与工具的执行结果一并渲染，从而实现表单、图表、交互式小部件等丰富的用户体验。

### 核心模式

MCP Apps 模式包含三个关键概念：

1. **带 `_meta.ui.resourceUri` 的工具** —— 将工具与其 UI 资源关联起来
2. **资源处理器（Resource Handler）** —— 在宿主请求时提供 UI 内容
3. **AppRenderer** —— 负责获取并渲染 UI 的客户端组件

```typescript
// 1. 创建 UI 内容
const widgetUI = await createUIResource({
  uri: 'ui://my-server/widget',
  content: { type: 'rawHtml', htmlString: '<h1>Widget</h1>' },
  encoding: 'text',
});

// 2. 注册资源处理器
registerAppResource(server, 'widget_ui', widgetUI.resource.uri, {}, async () => ({
  contents: [widgetUI.resource]
}));

// 3. 注册工具，并通过 _meta 进行关联
registerAppTool(server, 'show_widget', {
  description: 'Show interactive widget',
  inputSchema: { query: z.string() },
  _meta: { ui: { resourceUri: widgetUI.resource.uri } }  // 这里把 工具 → UI 关联起来
}, async ({ query }) => {
  return { content: [{ type: 'text', text: `Result: ${query}` }] };
});
```

当宿主调用 `show_widget` 时，它会看到 `_meta.ui.resourceUri`，并从该资源 URI 获取 UI，与工具结果一起渲染。

## SDK 包

`@mcp-ui/*` 系列包提供了构建与渲染 MCP Apps 所需的一切：

### 服务端 SDK（`@mcp-ui/server`）
- **`createUIResource`**：创建 UI 资源对象，内容可以是 HTML，也可以是抓取的外部 URL
- 与 `@modelcontextprotocol/ext-apps/server` 中的 `registerAppTool`、`registerAppResource` 配合使用

### 客户端 SDK（`@mcp-ui/client`）
- **`AppRenderer`**：用于渲染工具 UI 的高层组件（负责获取资源、处理生命周期）
- **`AppFrame`**：当你已经预先获取了 HTML 时使用的较低层组件

### 其他语言 SDK
- **`mcp_ui_server`**（Ruby）：用于创建 UI 资源的辅助方法
- **`mcp-ui-server`**（Python）：用于创建 UI 资源的辅助方法

## 工作原理

```
┌─────────────────────────────────────────────────────────────────┐
│                          MCP Host                                │
│  1. Calls tool                                                  │
│  2. Sees _meta.ui.resourceUri in tool definition               │
│  3. Fetches resource via resources/read                        │
│  4. Renders UI in sandboxed iframe (AppRenderer)               │
└─────────────────────────────────────────────────────────────────┘
         │                                    ▲
         ▼                                    │
┌─────────────────────────────────────────────────────────────────┐
│                         MCP Server                               │
│  - registerAppTool with _meta.ui.resourceUri                    │
│  - registerAppResource to serve UI content                      │
│  - createUIResource to build UI payloads                        │
└─────────────────────────────────────────────────────────────────┘
```

> 上图流程：宿主调用工具 → 在工具定义中看到 `_meta.ui.resourceUri` → 通过 `resources/read` 获取资源 → 在沙箱 iframe 中用 `AppRenderer` 渲染 UI；服务端则用 `registerAppTool` 关联 UI、用 `registerAppResource` 提供 UI 内容、用 `createUIResource` 构建 UI 负载。

### 示例流程

**服务端（MCP 工具）：**
::: code-group

```typescript [TypeScript]
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { createUIResource } from '@mcp-ui/server';
import { z } from 'zod';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });

const dashboardUI = await createUIResource({
  uri: 'ui://my-tool/dashboard',
  content: { type: 'rawHtml', htmlString: '<h1>Dashboard</h1>' },
  encoding: 'text'
});

registerAppResource(server, 'dashboard_ui', dashboardUI.resource.uri, {}, async () => ({
  contents: [dashboardUI.resource]
}));

registerAppTool(server, 'show_dashboard', {
  description: 'Show dashboard',
  inputSchema: {},
  _meta: { ui: { resourceUri: dashboardUI.resource.uri } }
}, async () => {
  return { content: [{ type: 'text', text: 'Dashboard loaded' }] };
});
```

```ruby [Ruby]
require 'mcp_ui_server'

resource = McpUiServer.create_ui_resource(
  uri: 'ui://my-tool/dashboard',
  content: { type: :raw_html, htmlString: '<h1>Dashboard</h1>' },
  encoding: :text
)

# 在 MCP 响应中返回
{ content: [resource] }
```

:::

**客户端（前端应用）：**
```tsx
import { AppRenderer } from '@mcp-ui/client';

function ToolUI({ client, toolName, toolInput, toolResult }) {
  return (
    <AppRenderer
      client={client}
      toolName={toolName}
      sandbox={{ url: new URL('http://localhost:8765/sandbox_proxy.html') }}
      toolInput={toolInput}
      toolResult={toolResult}
      onOpenLink={async ({ url }) => {
        if (url.startsWith('https://') || url.startsWith('http://')) {
          window.open(url);
        }
      }}
      onMessage={async (params) => {
        console.log('Message from UI:', params);
        return { isError: false };
      }}
    />
  );
}
```

## 主要优势

- **标准化**：实现 MCP Apps 规范，在不同宿主间保持一致的行为
- **安全**：沙箱化的 iframe 执行，防止恶意代码影响宿主
- **可交互**：UI 与宿主之间通过 JSON-RPC 双向通信
- **灵活**：支持采用 MCP Apps 标准 MIME 类型的 HTML 内容

## 传输格式：UIResource

UI 内容底层的数据格式是 `UIResource` 对象：

```typescript
interface UIResource {
  type: 'resource';
  resource: {
    uri: string;       // ui://component/id
    mimeType: 'text/html;profile=mcp-app';  // MCP Apps 标准
    text?: string;      // 内联 HTML 内容
    blob?: string;      // Base64 编码的内容
  };
}
```

MIME 类型 `text/html;profile=mcp-app` 是 MCP Apps 为 UI 资源约定的标准。

### 关键字段说明：

- **`uri`**：使用 `ui://` 方案的唯一标识符（例如 `ui://my-tool/widget-01`）
- **`mimeType`**：`text/html;profile=mcp-app` —— 符合 MCP Apps 规范的 HTML
- **`text` 或 `blob`**：实际内容，可以是纯文本，也可以是 Base64 编码

## 下一步

> 以下链接当前指向英文文档（这些页面的中文翻译尚在进行中）。

- [快速开始](/guide/getting-started) - 搭建你的开发环境
- [服务端教程](/guide/server/typescript/walkthrough) - 分步指南
- [客户端 SDK](/guide/client/overview) - 学习用 AppRenderer 渲染工具 UI
- [TypeScript 服务端 SDK](/guide/server/typescript/overview) - 创建带 UI 的工具
- [Ruby 服务端 SDK](/guide/server/ruby/overview) - Ruby 实现
- [协议细节](/guide/protocol-details) - 理解底层协议
