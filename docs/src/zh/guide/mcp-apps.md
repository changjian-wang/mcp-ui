# 旧版 MCP-UI 适配器

::: tip 关于本页
本页是英文原版 [原文](/guide/mcp-apps) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

::: tip 面向新应用
**正在构建一个全新的应用？** 请直接采用 MCP Apps 的模式——参见 [快速开始](/zh/guide/getting-started)，了解使用 `registerAppTool`、`_meta.ui.resourceUri` 和 `AppRenderer` 的推荐做法。

本页面向的是**将现有 MCP-UI 部件迁移**到 MCP Apps 宿主中运行。
:::

`@mcp-ui/server` 中的 MCP Apps 适配器让**现有的 MCP-UI HTML 部件**能够在兼容 MCP Apps 的宿主中运行。它是一个向后兼容层，服务于那些使用旧版 MCP-UI `postMessage` 协议构建的应用。

## 何时使用本适配器

- **现有的 MCP-UI 部件**：你有使用 `ui-lifecycle-*` 消息格式的 HTML 部件
- **渐进式迁移**：你希望现有部件既能在旧版 MCP-UI 宿主中运行，也能在新的 MCP Apps 宿主中运行
- **协议转换**：你的部件使用了需要转换为 JSON-RPC 的 `postMessage` 调用

## 概览

适配器会在 MCP-UI 的 `postMessage` 协议与 MCP Apps 的 JSON-RPC 之间自动转换，让你现有的部件无需改动代码即可在 MCP Apps 宿主中运行。

## 工作原理

```
┌─────────────────────────────────────────────────────────────────┐
│                        MCP Apps Host                            │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                     Sandbox Iframe                        │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │                  Tool UI Iframe                     │  │  │
│  │  │  ┌───────────────┐    ┌──────────────────────────┐  │  │  │
│  │  │  │  MCP-UI       │───▶│  MCP Apps Adapter        │  │  │  │
│  │  │  │  Widget       │◀───│  (injected script)       │  │  │  │
│  │  │  └───────────────┘    └──────────────────────────┘  │  │  │
│  │  │         │                        │                  │  │  │
│  │  │         │ MCP-UI Protocol        │ JSON-RPC         │  │  │
│  │  │         ▼                        ▼                  │  │  │
│  │  │   postMessage              postMessage              │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              │                                   │
│                              ▼                                   │
│                    MCP Apps SEP Protocol                         │
└─────────────────────────────────────────────────────────────────┘
```

上图展示了适配器在多层 iframe 沙箱中的位置：MCP-UI 部件（MCP-UI Widget）通过注入的「MCP Apps Adapter」脚本，把 MCP-UI 协议消息与 JSON-RPC 互相转换，再经 postMessage 与宿主侧的 MCP Apps SEP 协议通信。

该适配器：
1. 拦截来自你的部件的 MCP-UI 消息
2. 将它们转换为 MCP Apps SEP 的 JSON-RPC 格式
3. 通过 postMessage 发送给宿主
4. 接收宿主的响应，并将其转换回 MCP-UI 格式

## 快速开始

### 1. 使用 MCP Apps 适配器创建 UI 资源

```typescript
import { createUIResource } from '@mcp-ui/server';

const widgetUI = await createUIResource({
  uri: 'ui://my-server/widget',
  encoding: 'text',
  content: {
    type: 'rawHtml',
    htmlString: `
      <html>
        <body>
          <div id="app">Loading...</div>
          <script>
            // Listen for render data from the adapter
            window.addEventListener('message', (event) => {
              if (event.data.type === 'ui-lifecycle-iframe-render-data') {
                const { toolInput, toolOutput } = event.data.payload.renderData;
                document.getElementById('app').textContent =
                  JSON.stringify({ toolInput, toolOutput }, null, 2);
              }
            });

            // Signal that the widget is ready
            window.parent.postMessage({ type: 'ui-lifecycle-iframe-ready' }, '*');
          </script>
        </body>
      </html>
    `,
  },
});
```

### 2. 注册资源与工具

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createUIResource } from '@mcp-ui/server';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });

// 创建 UI 资源（来自步骤 1）
const widgetUI = await createUIResource({
  uri: 'ui://my-server/widget',
  // ...（同上）
});

// 注册资源，供宿主获取
registerAppResource(
  server,
  'widget_ui',           // 资源名称
  widgetUI.resource.uri, // 资源 URI
  {},                    // 资源元数据
  async () => ({
    contents: [widgetUI.resource]
  })
);

// 注册工具，通过 _meta 关联到 UI 资源
registerAppTool(
  server,
  'my_widget',
  {
    description: 'An interactive widget',
    inputSchema: {
      query: z.string().describe('User query'),
    },
    // 这会告诉 MCP Apps 宿主去哪里找到 UI
    _meta: {
      ui: {
        resourceUri: widgetUI.resource.uri
      }
    }
  },
  async ({ query }) => {
    return {
      content: [{ type: 'text', text: `Processing: ${query}` }],
    };
  }
);
```

对 MCP Apps 宿主而言，关键要求是工具的 `_meta.ui.resourceUri` 指向 UI 资源的 URI。这会告诉宿主去哪里获取部件的 HTML。

### 3. 在工具响应中加入 MCP-UI 内嵌资源

为了支持 **MCP-UI 宿主**（它们期望工具响应中包含内嵌资源），还需要一并返回 `createUIResource` 的结果：

```typescript
registerAppTool(
  server,
  'my_widget',
  {
    description: 'An interactive widget',
    inputSchema: {
      query: z.string().describe('User query'),
    },
    // 面向 MCP Apps 宿主——指向已注册的资源
    _meta: {
      ui: {
        resourceUri: widgetUI.resource.uri
      }
    }
  },
  async ({ query }) => {
    // 为 MCP-UI 宿主创建一个内嵌 UI 资源
    const embeddedResource = await createUIResource({
      uri: `ui://my-server/widget/${query}`,
      encoding: 'text',
      content: {
        type: 'rawHtml',
        htmlString: renderWidget(query),  // 你的部件 HTML
      },
    });

    return {
      content: [
        { type: 'text', text: `Processing: ${query}` },
        embeddedResource  // 供 MCP-UI 宿主使用
      ],
    };
  }
);
```

> **重要：** 这个内嵌的 MCP-UI 资源**不应**启用 MCP Apps 适配器。它面向的是那些期望工具响应中包含内嵌资源的宿主。MCP Apps 宿主会忽略内嵌资源，转而从 `_meta` 中已注册的资源 URI 获取 UI。

## 协议转换对照

### 部件 → 宿主（出站）

| MCP-UI 动作 | MCP Apps 方法 | 说明 |
|--------------|-----------------|-------------|
| `tool` | `tools/call` | 调用另一个工具 |
| `prompt` | `ui/message` | 向对话发送一条后续消息 |
| `link` | `ui/open-link` | 在新标签页打开一个 URL |
| `notify` | `notifications/message` | 向宿主记录一条消息 |
| `intent` | `ui/message` | 发送一个 intent（会被转换为 message） |
| `ui-size-change` | `ui/notifications/size-changed` | 请求调整部件尺寸 |

### 宿主 → 部件（入站）

| MCP Apps 通知 | MCP-UI 消息 | 说明 |
|----------------------|----------------|-------------|
| `ui/notifications/tool-input` | `ui-lifecycle-iframe-render-data` | 完整的工具参数 |
| `ui/notifications/tool-input-partial` | `ui-lifecycle-iframe-render-data` | 流式传输的部分参数 |
| `ui/notifications/tool-result` | `ui-lifecycle-iframe-render-data` | 工具执行结果 |
| `ui/notifications/host-context-changed` | `ui-lifecycle-iframe-render-data` | 主题、语言区域、视口的变化 |
| `ui/notifications/size-changed` | `ui-lifecycle-iframe-render-data` | 宿主告知尺寸约束 |
| `ui/notifications/tool-cancelled` | `ui-lifecycle-tool-cancelled` | 工具执行已被取消 |
| `ui/resource-teardown` | `ui-lifecycle-teardown` | 宿主在拆除前通知 UI |

## 配置项

```typescript
createUIResource({
  // ...
  adapters: {
    mcpApps: {
      enabled: true,
      config: {
        // 异步操作的超时时间（默认：30000ms）
        timeout: 60000,
      },
    },
  },
});
```

## MIME 类型

启用 MCP Apps 适配器后，资源的 MIME 类型会被自动设置为 `text/html;profile=mcp-app`，它是 MCP Apps 中等价于 `text/html` 的类型。

## 在部件中接收数据

适配器会通过标准的 MCP-UI `ui-lifecycle-iframe-render-data` 消息把数据发送给你的部件：

```typescript
window.addEventListener('message', (event) => {
  if (event.data.type === 'ui-lifecycle-iframe-render-data') {
    const { renderData } = event.data.payload;
    
    // 工具输入参数
    const toolInput = renderData.toolInput;
    
    // 工具执行结果（如果有）
    const toolOutput = renderData.toolOutput;
    
    // 部件状态（如果宿主支持）
    const widgetState = renderData.widgetState;
    
    // 宿主上下文
    const theme = renderData.theme;      // 'light' | 'dark' | 'system'
    const locale = renderData.locale;    // 例如 'en-US'
    const displayMode = renderData.displayMode; // 'inline' | 'fullscreen' | 'pip'
    const maxHeight = renderData.maxHeight;
    
    // 用这些数据更新你的 UI
    updateWidget(renderData);
  }
});
```

## 从部件发送动作

使用标准的 MCP-UI postMessage 调用——适配器会自动转换它们：

```typescript
// 向对话发送一个 prompt
window.parent.postMessage({
  type: 'prompt',
  payload: { prompt: 'What is the weather like today?' }
}, '*');

// 打开一个链接
window.parent.postMessage({
  type: 'link',
  payload: { url: 'https://example.com' }
}, '*');

// 调用另一个工具
window.parent.postMessage({
  type: 'tool',
  payload: { 
    toolName: 'get_weather',
    params: { city: 'San Francisco' }
  }
}, '*');

// 发送一条通知
window.parent.postMessage({
  type: 'notify',
  payload: { message: 'Widget loaded successfully' }
}, '*');

// 请求调整尺寸
window.parent.postMessage({
  type: 'ui-size-change',
  payload: { width: 500, height: 400 }
}, '*');
```

## 与 Apps SDK 适配器互斥

同一时间只能启用一个适配器。TypeScript 类型会强制保证这一点：

```typescript
// ✅ 有效：仅启用 MCP Apps 适配器
adapters: { mcpApps: { enabled: true } }

// ✅ 有效：仅启用 Apps SDK 适配器（用于 ChatGPT）
adapters: { appsSdk: { enabled: true } }

// ❌ TypeScript 报错：不能同时启用两者
adapters: { mcpApps: { enabled: true }, appsSdk: { enabled: true } }
```

如果你需要同时支持 MCP Apps 宿主和 ChatGPT，请创建相互独立的资源：

```typescript
// 面向 MCP Apps 宿主
const mcpAppsResource = await createUIResource({
  uri: 'ui://my-server/widget-mcp-apps',
  content: { type: 'rawHtml', htmlString: widgetHtml },
});

// 面向 ChatGPT / Apps SDK 宿主
const appsSdkResource = await createUIResource({
  uri: 'ui://my-server/widget-apps-sdk',
  content: { type: 'rawHtml', htmlString: widgetHtml },
});
```

## 完整示例

完整可运行的实现请参见 [mcp-apps-demo](https://github.com/idosal/mcp-ui/tree/main/examples/mcp-apps-demo) 示例。

```typescript
import express from 'express';
import cors from 'cors';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createUIResource } from '@mcp-ui/server';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';

const app = express();
app.use(cors({ origin: '*', exposedHeaders: ['Mcp-Session-Id'] }));
app.use(express.json());

// ...（传输层设置）

const server = new McpServer({ name: 'demo', version: '1.0.0' });

const graphUI = await createUIResource({
  uri: 'ui://demo/graph',
  encoding: 'text',
  content: {
    type: 'rawHtml',
    htmlString: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: system-ui; padding: 20px; }
          .data { background: #f5f5f5; padding: 10px; border-radius: 8px; }
        </style>
      </head>
      <body>
        <h1>graph</h1>
        <div class="data" id="data">Waiting for data...</div>
        <button onclick="sendPrompt()">Ask Follow-up</button>

        <script>
          window.addEventListener('message', (e) => {
            if (e.data.type === 'ui-lifecycle-iframe-render-data') {
              document.getElementById('data').textContent =
                JSON.stringify(e.data.payload.renderData, null, 2);
            }
          });

          function sendPrompt() {
            window.parent.postMessage({
              type: 'prompt',
              payload: { prompt: 'Tell me more about this data' }
            }, '*');
          }

          window.parent.postMessage({ type: 'ui-lifecycle-iframe-ready' }, '*');
        </script>
      </body>
      </html>
    `,
  },
});

// 注册 UI 资源
registerAppResource(
  server,
  'graph_ui',
  graphUI.resource.uri,
  {},
  async () => ({
    contents: [graphUI.resource]
  })
);

// 注册工具，通过 _meta 关联到 UI 资源
registerAppTool(
  server,
  'show_graph',
  {
    description: 'Display an interactive graph',
    inputSchema: {
      title: z.string().describe('Graph title'),
    },
    // 面向 MCP Apps 宿主——指向已注册的资源
    _meta: {
      ui: {
        resourceUri: graphUI.resource.uri
      }
    }
  },
  async ({ title }) => {
    // 为 MCP-UI 宿主创建内嵌资源
    const embeddedResource = await createUIResource({
      uri: `ui://demo/graph/${encodeURIComponent(title)}`,
      encoding: 'text',
      content: {
        type: 'rawHtml',
        htmlString: `<html><body><h1>Graph: ${title}</h1></body></html>`,
      },
    });

    return {
      content: [
        { type: 'text', text: `Graph: ${title}` },
        embeddedResource  // 供 MCP-UI 宿主使用
      ],
    };
  }
);

// ...（服务端设置）
```

## 调试

适配器会把调试信息输出到浏览器控制台。留意以 `[MCP Apps Adapter]` 为前缀的消息：

```
[MCP Apps Adapter] Initializing adapter...
[MCP Apps Adapter] Sending ui/initialize request
[MCP Apps Adapter] Received JSON-RPC message: {...}
[MCP Apps Adapter] Intercepted MCP-UI message: prompt
```

## 宿主侧渲染（客户端 SDK）

`@mcp-ui/client` 包提供了一系列 React 组件，用于在你的宿主应用中渲染 MCP Apps 的工具 UI。

### AppRenderer 组件

`AppRenderer` 是一个高层组件，负责处理渲染 MCP 工具 UI 的完整生命周期：

```tsx
import { AppRenderer, type AppRendererHandle } from '@mcp-ui/client';

function ToolUI({ client, toolName, toolInput, toolResult }) {
  const appRef = useRef<AppRendererHandle>(null);

  return (
    <AppRenderer
      ref={appRef}
      client={client}
      toolName={toolName}
      sandbox={{ url: new URL('http://localhost:8765/sandbox_proxy.html') }}
      toolInput={toolInput}
      toolResult={toolResult}
      hostContext={{ theme: 'dark' }}
      onOpenLink={async ({ url }) => {
        if (url.startsWith('https://') || url.startsWith('http://')) {
          window.open(url);
        }
      }}
      onMessage={async (params) => {
        console.log('Message from tool UI:', params);
        return { isError: false };
      }}
      onError={(error) => console.error('Tool UI error:', error)}
    />
  );
}
```

**关键 Props：**
- `client`：可选的 MCP 客户端，用于自动获取资源并转发 MCP 请求
- `toolName`：要为其渲染 UI 的工具名称
- `sandbox`：沙箱配置，包含沙箱代理 URL
- `html`：可选的预取 HTML（跳过资源获取）
- `toolResourceUri`：可选的预取资源 URI
- `toolInput` / `toolResult`：要传递给 UI 的工具参数与结果
- `hostContext`：提供给访客 UI 的主题、语言区域与视口信息
- `hostInfo`：宿主应用标识（名称与版本）。默认为 `{ name: 'MCP-UI Host', version: '1.0.0' }`
- `hostCapabilities`：向 MCP 应用声明的宿主能力（例如 `openLinks`、`serverTools`、`logging`）
- `onOpenLink` / `onMessage` / `onLoggingMessage`：处理访客 UI 请求的处理器
- `onFallbackRequest`：兜底处理那些未被内置处理器处理的 JSON-RPC 请求（参见[处理自定义请求](#handling-custom-requests-onfallbackrequest)）

**Ref 方法：**
- `sendToolListChanged()`：当工具发生变化时通知访客
- `sendResourceListChanged()`：当资源发生变化时通知访客
- `sendPromptListChanged()`：当提示（prompt）发生变化时通知访客
- `teardownResource()`：在卸载前进行清理

### 自定义宿主标识

默认情况下，`AppRenderer` 会以 “MCP-UI Host” 的身份向访客应用标识自己。你可以自定义宿主标识与能力，从而正确地标识你的应用：

```tsx
import { AppRenderer } from '@mcp-ui/client';
import type { Implementation, McpUiHostCapabilities } from '@mcp-ui/client';

function ToolUI({ client, toolName }) {
  const hostInfo: Implementation = {
    name: 'goose',
    version: '2.3.4',
  };

  const hostCapabilities: McpUiHostCapabilities = {
    openLinks: {},
    serverTools: { listChanged: true },
    serverResources: { listChanged: true },
    logging: {},
  };

  return (
    <AppRenderer
      client={client}
      toolName={toolName}
      sandbox={{ url: new URL('http://localhost:8765/sandbox_proxy.html') }}
      hostInfo={hostInfo}
      hostCapabilities={hostCapabilities}
      onOpenLink={async ({ url }) => window.open(url)}
    />
  );
}
```

这样一来，访客应用就能知道自己正运行在你这个特定的宿主应用中，以及有哪些能力可用。

### 处理自定义请求（`onFallbackRequest`） {#handling-custom-requests-onfallbackrequest}

AppRenderer 为标准的 MCP Apps 方法（`tools/call`、`ui/message`、`ui/open-link` 等）内置了处理器。`onFallbackRequest` prop 让你能够处理**任何未匹配到内置处理器的 JSON-RPC 请求**。它适用于：

- **实验性方法** —— 为新能力做原型（例如 `x/clipboard/write`、`x/analytics/track`）
- **尚未纳入 Apps 规范的 MCP 方法** —— 在 `sampling/createMessage` 等标准 MCP 方法被正式加入 MCP Apps 之前就支持它们

在底层，它被接到了 `AppBridge` 的 `fallbackRequestHandler` 上——后者来自 MCP SDK 的 `Protocol` 类。访客 UI 通过 `postMessage` 发送一个标准 JSON-RPC 请求；如果 AppBridge 没有为该方法注册处理器，就会委托给 `onFallbackRequest`。

**宿主侧处理器：**

```tsx
import { AppRenderer, type JSONRPCRequest } from '@mcp-ui/client';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

<AppRenderer
  client={client}
  toolName="my-tool"
  sandbox={sandboxConfig}
  onFallbackRequest={async (request, extra) => {
    switch (request.method) {
      case 'x/clipboard/write':
        await navigator.clipboard.writeText(request.params?.text as string);
        return { success: true };
      case 'sampling/createMessage':
        // 转发给 MCP 服务端
        return client.createMessage(request.params);
      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown method: ${request.method}`);
    }
  }}
/>
```

**访客侧（位于工具 UI 的 HTML 内）：**

```ts
import { sendExperimentalRequest } from '@mcp-ui/server';

// 向宿主发送一个自定义请求——返回一个携带响应的 Promise
const result = await sendExperimentalRequest('x/clipboard/write', { text: 'hello' });
```

`sendExperimentalRequest` 辅助函数会通过 `window.parent.postMessage` 发送一个格式正确的 JSON-RPC 请求。整个请求/响应流程会经过 `PostMessageTransport` 和沙箱代理，与内置方法完全一致。

::: tip 方法命名约定
实验性方法请使用 `x/<namespace>/<action>` 前缀（例如 `x/clipboard/write`）。尚未纳入 Apps 规范的标准 MCP 方法（例如 `sampling/createMessage`）应使用其规范的方法名。当某个实验性方法被证明有用时，可以在 [ext-apps 规范](https://github.com/modelcontextprotocol/ext-apps) 中将其提升为标准方法。
:::

### 不使用 MCP 客户端

你也可以不提供完整的 MCP 客户端，而是通过自定义处理器来使用 `AppRenderer`：

```tsx
<AppRenderer
  // 没有 client——改用回调
  toolName="my-tool"
  toolResourceUri="ui://my-server/my-tool"
  sandbox={{ url: sandboxUrl }}
  onReadResource={async ({ uri }) => {
    // 代理到位于其他上下文中的 MCP 客户端
    return myMcpProxy.readResource({ uri });
  }}
  onCallTool={async (params) => {
    return myMcpProxy.callTool(params);
  }}
/>
```

或者直接提供预取好的 HTML：

```tsx
<AppRenderer
  toolName="my-tool"
  sandbox={{ url: sandboxUrl }}
  html={preloadedHtml}  // 跳过所有资源获取
  toolInput={args}
/>
```

### AppFrame 组件

当你已经拥有 HTML 内容以及一个 `AppBridge` 实例时，可以使用更底层的 `AppFrame` 组件：

```tsx
import { AppFrame, AppBridge } from '@mcp-ui/client';

function LowLevelToolUI({ html, client }) {
  const bridge = useMemo(() => new AppBridge(client, hostInfo, capabilities), [client]);

  return (
    <AppFrame
      html={html}
      sandbox={{ url: sandboxUrl }}
      appBridge={bridge}
      toolInput={{ query: 'test' }}
      onSizeChanged={(size) => console.log('Size changed:', size)}
    />
  );
}
```

### 沙箱代理

这两个组件都需要提供一个对外服务的沙箱代理 HTML 文件。它为访客 UI 提供安全隔离。沙箱代理 URL 应指向一个会加载 MCP Apps 沙箱代理脚本的页面。

## 声明 UI 扩展支持

在创建 MCP 客户端时，使用所提供的类型与能力来声明 UI 扩展支持：

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import {
  type ClientCapabilitiesWithExtensions,
  UI_EXTENSION_CAPABILITIES,
} from '@mcp-ui/client';

const capabilities: ClientCapabilitiesWithExtensions = {
  // 标准能力
  roots: { listChanged: true },
  // UI 扩展支持（SEP-1724 模式）
  extensions: UI_EXTENSION_CAPABILITIES,
};

const client = new Client(
  { name: 'my-app', version: '1.0.0' },
  { capabilities }
);
```

这会告诉 MCP 服务端：你的客户端能够渲染 MIME 类型为 `text/html;profile=mcp-app` 的 UI 资源。

> **注意：** 这里使用了来自 [SEP-1724](https://github.com/modelcontextprotocol/modelcontextprotocol/issues/1724) 的 `extensions` 字段模式，它目前还不是官方 MCP 协议的一部分。

## 相关资源

- [快速开始](/zh/guide/getting-started) —— 面向新建 MCP Apps 的推荐模式
- [MCP Apps SEP 规范](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/draft/apps.mdx)
- [@modelcontextprotocol/ext-apps](https://github.com/modelcontextprotocol/ext-apps)
- [Apps SDK 集成](/zh/guide/apps-sdk) —— 用于 ChatGPT 集成（与 MCP Apps 相互独立）
- [协议详情](/zh/guide/protocol-details) —— MCP-UI 线路格式参考
