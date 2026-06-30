# 客户端 SDK 教程

::: tip 关于本页
本页是英文原版 [原文](/guide/client/walkthrough) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

本指南提供了一份循序渐进的教程，介绍如何使用 `@mcp-ui/client` 包构建一个能够渲染工具 UI 的 MCP Apps 客户端。

如需完整示例，请参阅 [`mcp-apps-demo`](https://github.com/idosal/mcp-ui/tree/main/examples/mcp-apps-demo)（服务端），并使用 [ui-inspector](https://github.com/idosal/ui-inspector)（客户端）对其进行测试。

## 前置条件

- Node.js（v18+）
- 一个 MCP 服务端，其工具带有 `_meta.ui.resourceUri`（参阅 [服务端教程](/zh/guide/server/typescript/walkthrough)）
- 一个 React 项目（本指南使用 Vite）

## 1. 搭建 React 项目

如果你还没有现成的 React 项目，可以用 Vite 创建一个：

```bash
npm create vite@latest my-mcp-client -- --template react-ts
cd my-mcp-client
npm install
```

## 2. 安装依赖

安装 MCP SDK、客户端包以及 ext-apps：

```bash
npm install @mcp-ui/client @modelcontextprotocol/sdk @modelcontextprotocol/ext-apps
```

## 3. 配置沙箱代理 {#_3-set-up-a-sandbox-proxy}

出于安全考虑，MCP Apps 在沙箱化的 iframe 中渲染工具 UI。你需要一个沙箱代理 HTML 文件来承载访客内容。创建 `public/sandbox_proxy.html`：

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Sandbox Proxy</title>
  <style>
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; }
  </style>
</head>
<body>
  <script>
    // MCP Apps 的沙箱代理实现
    // 它接收来自宿主的 HTML 内容并安全地渲染

    // 监听来自宿主的消息
    window.addEventListener('message', (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      // 处理资源就绪通知（待渲染的 HTML 内容）
      if (data.method === 'ui/notifications/sandbox-resource-ready') {
        const { html } = data.params || {};
        if (html) {
          // 用接收到的 HTML 替换整个文档
          document.open();
          document.write(html);
          document.close();
        }
      }
    });

    // 发出沙箱代理已就绪的信号
    window.parent.postMessage({
      method: 'ui/notifications/sandbox-proxy-ready',
      params: {}
    }, '*');
  </script>
</body>
</html>
```

::: tip 生产环境配置
在生产环境中，建议实现内容安全策略（CSP）响应头以及额外的安全措施。关于安全的沙箱代理实现的更多细节，请参阅 [@modelcontextprotocol/ext-apps](https://github.com/modelcontextprotocol/ext-apps)。
:::

## 4. 创建 MCP 客户端

创建文件 `src/mcp-client.ts` 来处理 MCP 连接：

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {
  type ClientCapabilitiesWithExtensions,
  UI_EXTENSION_CAPABILITIES,
} from '@mcp-ui/client';

export async function createMcpClient(serverUrl: string): Promise<Client> {
  // 创建带有 UI 扩展能力的客户端
  const capabilities: ClientCapabilitiesWithExtensions = {
    roots: { listChanged: true },
    extensions: UI_EXTENSION_CAPABILITIES,
  };

  const client = new Client(
    { name: 'my-mcp-client', version: '1.0.0' },
    { capabilities }
  );

  // 连接到 MCP 服务端
  const transport = new StreamableHTTPClientTransport(new URL(serverUrl));
  await client.connect(transport);

  console.log('Connected to MCP server');
  return client;
}
```

## 5. 创建工具 UI 组件

创建一个使用 `AppRenderer` 渲染工具 UI 的组件。创建 `src/ToolUI.tsx`：

```tsx
import { useState, useEffect, useRef } from 'react';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { AppRenderer, type AppRendererHandle } from '@mcp-ui/client';

interface ToolUIProps {
  client: Client;
  toolName: string;
  toolInput?: Record<string, unknown>;
}

export function ToolUI({ client, toolName, toolInput }: ToolUIProps) {
  const [toolResult, setToolResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const appRef = useRef<AppRendererHandle>(null);

  // 当输入变化时调用工具
  useEffect(() => {
    if (!toolInput) return;

    const callTool = async () => {
      try {
        const result = await client.callTool({
          name: toolName,
          arguments: toolInput,
        });
        setToolResult(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    };

    callTool();
  }, [client, toolName, toolInput]);

  // 获取沙箱 URL
  const sandboxUrl = new URL('/sandbox_proxy.html', window.location.origin);

  if (error) {
    return <div style={{ color: 'red' }}>Error: {error}</div>;
  }

  return (
    <div style={{ width: '100%', height: '600px' }}>
      <AppRenderer
        ref={appRef}
        client={client}
        toolName={toolName}
        sandbox={{ url: sandboxUrl }}
        toolInput={toolInput}
        toolResult={toolResult}
        onOpenLink={async ({ url }) => {
          // 处理来自 UI 的链接请求
          window.open(url, '_blank');
          return { isError: false };
        }}
        onMessage={async (params) => {
          // 处理来自 UI 的消息请求（例如后续追问）
          console.log('Message from UI:', params);
          return { isError: false };
        }}
        onSizeChanged={(params) => {
          // 处理尺寸变化通知
          console.log('Size changed:', params);
        }}
        onError={(error) => {
          console.error('UI Error:', error);
          setError(error.message);
        }}
      />
    </div>
  );
}
```

## 6. 创建主应用

更新 `src/App.tsx`，连接到 MCP 服务端并渲染工具 UI：

```tsx
import { useState, useEffect } from 'react';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { createMcpClient } from './mcp-client';
import { ToolUI } from './ToolUI';
import './App.css';

function App() {
  const [client, setClient] = useState<Client | null>(null);
  const [tools, setTools] = useState<any[]>([]);
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const [toolInput, setToolInput] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);

  // 在挂载时连接到 MCP 服务端
  useEffect(() => {
    const connect = async () => {
      try {
        // 替换为你的 MCP 服务端 URL
        const mcpClient = await createMcpClient('http://localhost:3001/mcp');
        setClient(mcpClient);

        // 列出可用的工具
        const toolsResult = await mcpClient.listTools({});
        setTools(toolsResult.tools);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    };

    connect();
  }, []);

  // 筛选出带有 UI 资源的工具
  const toolsWithUI = tools.filter((tool) =>
    tool._meta?.ui?.resourceUri
  );

  if (error) {
    return <div style={{ color: 'red', padding: '20px' }}>Error: {error}</div>;
  }

  if (!client) {
    return <div style={{ padding: '20px' }}>Connecting to MCP server...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>MCP Apps Client Demo</h1>

      <div style={{ marginBottom: '20px' }}>
        <h2>Available Tools with UI</h2>
        {toolsWithUI.length === 0 ? (
          <p>No tools with UI found. Make sure your server has tools with _meta.ui.resourceUri.</p>
        ) : (
          <ul>
            {toolsWithUI.map((tool) => (
              <li key={tool.name}>
                <button
                  onClick={() => {
                    setSelectedTool(tool.name);
                    setToolInput({ query: 'Hello from client!' });
                  }}
                  style={{
                    fontWeight: selectedTool === tool.name ? 'bold' : 'normal',
                  }}
                >
                  {tool.name}
                </button>
                <span style={{ marginLeft: '10px', color: '#666' }}>
                  {tool.description}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedTool && client && (
        <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <h2>Tool UI: {selectedTool}</h2>
          <ToolUI
            client={client}
            toolName={selectedTool}
            toolInput={toolInput}
          />
        </div>
      )}
    </div>
  );
}

export default App;
```

## 7. 运行应用

启动你的 React 开发服务器：

```bash
npm run dev
```

确保你的 MCP 服务端正在运行（例如运行在 3001 端口的 `mcp-apps-demo` 示例）：

```bash
# 在 mcp-apps-demo 目录下
npm run build && npm start
```

在浏览器中打开 `http://localhost:5173`（或 Vite 开发服务器的 URL）。你应当看到：
1. 来自已连接 MCP 服务端的、带 UI 的工具列表
2. 点击某个工具，将其 UI 渲染在沙箱化的 iframe 中
3. UI 可以通过 `onMessage` 回调将消息发送回你的客户端

## 8. 处理来自 UI 的自定义工具调用

工具 UI 可以请求调用其他工具。添加一个自定义处理器：

```tsx
<AppRenderer
  client={client}
  toolName={selectedTool}
  sandbox={{ url: sandboxUrl }}
  // ……其他属性
  onCallTool={async (params) => {
    // 对来自 UI 的工具调用进行自定义处理
    console.log('UI requested tool call:', params);

    // 你可以在这里筛选、修改或拦截工具调用
    const result = await client.callTool(params);
    return result;
  }}
/>
```

## 9. 在没有客户端的情况下使用 AppRenderer

如果你无法直接访问 MCP 客户端（例如 MCP 连接由后端管理），可以改用回调：

```tsx
<AppRenderer
  toolName="my-tool"
  toolResourceUri="ui://my-server/widget"
  sandbox={{ url: sandboxUrl }}
  onReadResource={async ({ uri }) => {
    // 从你的后端获取资源
    const response = await fetch(`/api/mcp/resources?uri=${encodeURIComponent(uri)}`);
    return response.json();
  }}
  onCallTool={async (params) => {
    // 通过你的后端代理工具调用
    const response = await fetch('/api/mcp/tools/call', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return response.json();
  }}
  toolInput={{ query: 'hello' }}
/>
```

或者直接提供预先获取的 HTML：

```tsx
<AppRenderer
  toolName="my-tool"
  sandbox={{ url: sandboxUrl }}
  html={preloadedHtml}  // 完全跳过资源获取
  toolInput={{ query: 'hello' }}
/>
```

## 后续步骤

- [AppRenderer 参考](/zh/guide/client/app-renderer) —— AppRenderer 的完整 API 文档
- [协议详情](/zh/guide/protocol-details) —— 理解 MCP Apps 协议
- [MCP Apps 概览](/zh/guide/mcp-apps) —— 协议详情与服务端配置
- [受支持的宿主](/zh/guide/supported-hosts) —— 查看哪些宿主支持 MCP Apps
