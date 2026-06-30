# 快速开始

本指南将帮助你使用 `@mcp-ui/*` 系列包开始构建 MCP Apps。

::: tip 关于本页
本页是英文原版 [原文](/guide/getting-started) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

## 前置条件

- Node.js（TypeScript SDK 推荐 v22.x）
- pnpm（TypeScript SDK 推荐 v9 及以上）
- Ruby（Ruby SDK 推荐 v3.x）
- Python（Python SDK 推荐 v3.10+）

## 安装

### TypeScript

```bash
# 服务端 SDK
npm install @mcp-ui/server @modelcontextprotocol/ext-apps

# 客户端 SDK
npm install @mcp-ui/client
```

### Ruby

```bash
gem install mcp_ui_server
```

### Python

```bash
pip install mcp-ui-server
```

## 快速上手：MCP Apps 模式

### 服务端

使用 `registerAppTool` 与 `_meta.ui.resourceUri` 创建一个带交互式 UI 的工具：

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { createUIResource } from '@mcp-ui/server';
import { z } from 'zod';

// 1. 创建你的 MCP 服务端
const server = new McpServer({ name: 'my-server', version: '1.0.0' });

// 2. 创建带交互式 HTML 的 UI 资源
const widgetUI = await createUIResource({
  uri: 'ui://my-server/widget',
  content: {
    type: 'rawHtml',
    htmlString: `
      <html>
        <body>
          <h1>Interactive Widget</h1>
          <button onclick="sendMessage()">Send Message</button>
          <div id="status">Ready</div>
          <script type="module">
            import { App } from 'https://esm.sh/@modelcontextprotocol/ext-apps@0.4.1';

            // 初始化 MCP Apps 客户端
            const app = new App({ name: 'widget', version: '1.0.0' });

            // 监听工具输入
            app.ontoolinput = (params) => {
              document.getElementById('status').textContent =
                'Received: ' + JSON.stringify(params.input);
            };

            // 向对话发送一条消息
            window.sendMessage = async () => {
              await app.sendMessage({
                role: 'user',
                content: [{ type: 'text', text: 'Tell me more about this widget' }]
              });
            };

            // 连接到宿主
            await app.connect();
          </script>
        </body>
      </html>
    `,
  },
  encoding: 'text',
});

// 3. 注册资源处理器
registerAppResource(
  server,
  'widget_ui',
  widgetUI.resource.uri,
  {},
  async () => ({
    contents: [widgetUI.resource]
  })
);

// 4. 用 _meta.ui.resourceUri 注册工具
registerAppTool(
  server,
  'show_widget',
  {
    description: 'Show an interactive widget',
    inputSchema: {
      query: z.string().describe('User query'),
    },
    _meta: {
      ui: {
        resourceUri: widgetUI.resource.uri  // 将工具关联到 UI
      }
    }
  },
  async ({ query }) => {
    return {
      content: [{ type: 'text', text: `Processing: ${query}` }]
    };
  }
);
```

::: tip MCP Apps 协议
上面的示例使用 [`@modelcontextprotocol/ext-apps`](https://github.com/modelcontextprotocol/ext-apps) 的 `App` 类进行通信。完整的 JSON-RPC API 请参见[协议详情](/zh/guide/protocol-details)。
:::

### 客户端

使用 `AppRenderer` 渲染工具 UI：

```tsx
import { AppRenderer } from '@mcp-ui/client';

function ToolUI({ client, toolName, toolInput, toolResult }) {
  return (
    <AppRenderer
      client={client}
      toolName={toolName}
      sandbox={{ url: new URL('/sandbox_proxy.html', window.location.origin) }}
      toolInput={toolInput}
      toolResult={toolResult}
      onOpenLink={async ({ url }) => {
        // 打开前校验 URL 协议
        if (url.startsWith('https://') || url.startsWith('http://')) {
          window.open(url);
        }
        return { isError: false };
      }}
      onMessage={async (params) => {
        console.log('Message from UI:', params);
        // 处理该消息（例如发送到 AI 对话）
        return { isError: false };
      }}
      onError={(error) => console.error('UI error:', error)}
    />
  );
}
```

### 在没有 MCP 客户端的情况下使用

你可以不依赖完整的 MCP 客户端，而是通过提供回调来使用 `AppRenderer`：

```tsx
<AppRenderer
  toolName="show_widget"
  toolResourceUri="ui://my-server/widget"
  sandbox={{ url: sandboxUrl }}
  onReadResource={async ({ uri }) => {
    // 从你的后端获取资源
    return myBackend.readResource({ uri });
  }}
  onCallTool={async (params) => {
    return myBackend.callTool(params);
  }}
  toolInput={{ query: 'hello' }}
/>
```

或者直接提供预先获取好的 HTML：

```tsx
<AppRenderer
  toolName="show_widget"
  sandbox={{ url: sandboxUrl }}
  html={preloadedHtml}  // 跳过资源获取
  toolInput={{ query: 'hello' }}
/>
```

## 资源类型

MCP Apps 支持多种 UI 内容类型：

### 1. HTML 资源

直接在沙箱 iframe 中渲染的 HTML 内容：

```typescript
const htmlResource = await createUIResource({
  uri: 'ui://my-tool/widget',
  content: { type: 'rawHtml', htmlString: '<h1>Hello World</h1>' },
  encoding: 'text',
});
```

### 2. 外部 URL

获取某个外部页面的 HTML，并将其作为 UI 资源提供。SDK 会在服务端获取该 URL 的内容，并注入一个 `<base>` 标签，以便相对路径（CSS、JS、图片）能够正确解析：

```typescript
const urlResource = await createUIResource({
  uri: 'ui://my-tool/external',
  content: { type: 'externalUrl', iframeUrl: 'https://example.com' },
  encoding: 'text',
});
// 该资源现在包含获取到的 HTML，并带有 <base href="https://example.com"> 标签
```

## 声明 UI 扩展支持

创建 MCP 客户端时，声明对 UI 扩展的支持：

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import {
  type ClientCapabilitiesWithExtensions,
  UI_EXTENSION_CAPABILITIES,
} from '@mcp-ui/client';

const capabilities: ClientCapabilitiesWithExtensions = {
  roots: { listChanged: true },
  extensions: UI_EXTENSION_CAPABILITIES,
};

const client = new Client(
  { name: 'my-app', version: '1.0.0' },
  { capabilities }
);
```

## 从源码构建

### 克隆并安装

```bash
git clone https://github.com/idosal/mcp-ui.git
cd mcp-ui
pnpm install
```

### 构建所有包

```bash
pnpm --filter=!@mcp-ui/docs build
```

### 运行测试

```bash
pnpm test
```

## 下一步

- **服务端 SDK**：了解如何用我们的服务端包创建资源。
  - [TypeScript SDK 用法与示例](/zh/guide/server/typescript/usage-examples)
  - [Ruby SDK 用法与示例](/zh/guide/server/ruby/usage-examples)
  - [Python SDK 用法与示例](/zh/guide/server/python/usage-examples)
- **客户端 SDK**：了解如何渲染资源。
  - [客户端概览](/zh/guide/client/overview)
- **协议与组件**：
  - [协议详情](/zh/guide/protocol-details)
