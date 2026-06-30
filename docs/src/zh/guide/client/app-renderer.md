# AppRenderer 组件

::: tip 关于本页
本页是英文原版 [原文](/guide/client/app-renderer) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

`AppRenderer` 是在宿主应用中渲染 MCP 工具 UI 的推荐组件。它实现了 [MCP Apps](/zh/guide/mcp-apps) 标准，负责处理完整的生命周期：资源获取、沙箱配置、JSON-RPC 通信，以及工具输入/结果的传递。

如果需要更底层的控制，或者你已经拥有 HTML 和一个 `AppBridge` 实例，请改用 [`AppFrame`](/zh/guide/mcp-apps#appframe-component)。

## 快速示例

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
        window.open(url, '_blank');
        return {};
      }}
      onMessage={async (params) => {
        console.log('Message from tool UI:', params);
        return {};
      }}
      onError={(error) => console.error('Tool UI error:', error)}
    />
  );
}
```

## 属性参考

### 核心属性

| 属性 | 类型 | 说明 |
|------|------|-------------|
| `client` | `Client` | 可选的 MCP 客户端，用于自动获取资源和转发 MCP 请求。省略它则改用自定义处理器。 |
| `toolName` | `string` | 要为其渲染 UI 的 MCP 工具名称。 |
| `sandbox` | `SandboxConfig` | 沙箱配置，包含代理 URL 和可选的 CSP。 |
| `html` | `string` | 可选的预先获取的 HTML。若提供，则跳过所有资源获取。 |
| `toolResourceUri` | `string` | 可选的预先获取的资源 URI。若未提供，则通过客户端获取。 |
| `toolInput` | `Record<string, unknown>` | 在访客 UI 初始化后传递给它的工具参数。 |
| `toolResult` | `CallToolResult` | 传递给访客 UI 的工具执行结果。 |
| `toolInputPartial` | `object` | 逐步发送的部分/流式工具输入。 |
| `toolCancelled` | `boolean` | 设为 `true` 以通知访客 UI 工具执行已被取消。 |
| `hostContext` | `McpUiHostContext` | 传递给访客 UI 的宿主上下文（主题、语言区域、视口等）。 |

### 事件处理器

| 属性 | 类型 | 说明 |
|------|------|-------------|
| `onOpenLink` | `(params, extra) => Promise<McpUiOpenLinkResult>` | 处理来自访客 UI 的 open-link（打开链接）请求的处理器。 |
| `onMessage` | `(params, extra) => Promise<McpUiMessageResult>` | 处理来自访客 UI 的消息请求的处理器。 |
| `onLoggingMessage` | `(params) => void` | 处理来自访客 UI 的日志消息的处理器。 |
| `onSizeChanged` | `(params) => void` | 处理来自访客 UI 的尺寸变化通知的处理器。 |
| `onError` | `(error: Error) => void` | 在配置或消息处理过程中发生错误时调用的回调。 |
| `onFallbackRequest` | `(request, extra) => Promise<Record<string, unknown>>` | 兜底处理那些内置处理器未处理的 JSON-RPC 请求。参阅 [处理自定义请求](#handling-custom-requests)。 |

### MCP 请求处理器

提供这些处理器时，它们会覆盖向 MCP 客户端的自动转发：

| 属性 | 类型 | 说明 |
|------|------|-------------|
| `onCallTool` | `(params, extra) => Promise<CallToolResult>` | 处理 `tools/call` 请求的处理器。 |
| `onListResources` | `(params, extra) => Promise<ListResourcesResult>` | 处理 `resources/list` 请求的处理器。 |
| `onListResourceTemplates` | `(params, extra) => Promise<ListResourceTemplatesResult>` | 处理 `resources/templates/list` 请求的处理器。 |
| `onReadResource` | `(params, extra) => Promise<ReadResourceResult>` | 处理 `resources/read` 请求的处理器。 |
| `onListPrompts` | `(params, extra) => Promise<ListPromptsResult>` | 处理 `prompts/list` 请求的处理器。 |

### 引用（Ref）方法

通过 `useRef<AppRendererHandle>` 访问：

| 方法 | 说明 |
|--------|-------------|
| `sendToolListChanged()` | 通知访客 UI 服务端的工具列表已变更。 |
| `sendResourceListChanged()` | 通知访客 UI 服务端的资源列表已变更。 |
| `sendPromptListChanged()` | 通知访客 UI 服务端的提示词列表已变更。 |
| `teardownResource()` | 在卸载前通知访客 UI（优雅关闭）。 |

## 在没有 MCP 客户端的情况下使用

你可以通过提供自定义处理器，在没有完整 MCP 客户端的情况下使用 `AppRenderer`：

```tsx
<AppRenderer
  // 没有 client —— 改用回调
  toolName="my-tool"
  toolResourceUri="ui://my-server/my-tool"
  sandbox={{ url: sandboxUrl }}
  onReadResource={async ({ uri }) => {
    return myMcpProxy.readResource({ uri });
  }}
  onCallTool={async (params) => {
    return myMcpProxy.callTool(params);
  }}
/>
```

或者直接提供预先获取的 HTML：

```tsx
<AppRenderer
  toolName="my-tool"
  sandbox={{ url: sandboxUrl }}
  html={preloadedHtml}  // 跳过所有资源获取
  toolInput={args}
/>
```

## 处理自定义请求 {#handling-custom-requests}

AppRenderer 为标准的 MCP Apps 方法（`tools/call`、`ui/message`、`ui/open-link` 等）内置了处理器。`onFallbackRequest` 属性让你能够处理**任何与内置处理器都不匹配的 JSON-RPC 请求**。它适用于：

- **实验性方法** —— 对新能力进行原型验证（例如 `x/clipboard/write`、`x/analytics/track`）
- **尚未纳入 Apps 规范的 MCP 方法** —— 在 `sampling/createMessage` 等标准 MCP 方法被正式加入 MCP Apps 之前先行支持它们

在底层，它被接入到 `AppBridge` 的 `fallbackRequestHandler`（来自 MCP SDK 的 `Protocol` 类）。访客 UI 通过 `postMessage` 发送标准的 JSON-RPC 请求；如果 AppBridge 没有为该方法注册处理器，便会委托给 `onFallbackRequest`。

### 宿主侧处理器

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
        // 转发到 MCP 服务端
        return client.createMessage(request.params);
      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown method: ${request.method}`);
    }
  }}
/>
```

### 访客侧（在工具 UI 的 HTML 内部）

```ts
import { sendExperimentalRequest } from '@mcp-ui/server';

// 向宿主发送一个自定义请求 —— 返回一个携带响应的 Promise
const result = await sendExperimentalRequest('x/clipboard/write', { text: 'hello' });
```

`sendExperimentalRequest` 辅助函数通过 `window.parent.postMessage` 发送格式正确的 JSON-RPC 请求。完整的请求/响应流程会经过 `PostMessageTransport` 和沙箱代理，与内置方法完全一致。

::: tip 方法命名约定
实验性方法请使用 `x/<namespace>/<action>` 前缀（例如 `x/clipboard/write`）。尚未纳入 Apps 规范的标准 MCP 方法（例如 `sampling/createMessage`）应使用其规范的方法名。当某个实验性方法被证明有用时，可以在 [ext-apps 规范](https://github.com/modelcontextprotocol/ext-apps) 中将其提升为标准方法。
:::

## 沙箱代理

AppRenderer 需要提供一个沙箱代理 HTML 文件。它通过将访客 UI 运行在双层 iframe 架构中，为其提供安全隔离。沙箱代理 URL 应指向一个加载了 MCP Apps 沙箱代理脚本的页面。

配置说明请参阅 [客户端 SDK 教程](/zh/guide/client/walkthrough#_3-set-up-a-sandbox-proxy)。

## 相关页面

- [客户端 SDK 教程](/zh/guide/client/walkthrough) —— 构建 MCP Apps 客户端的分步指南
- [MCP Apps 概览](/zh/guide/mcp-apps) —— 协议详情与服务端配置
- [协议详情](/zh/guide/protocol-details) —— 线路格式参考
- [AppFrame 组件](/zh/guide/mcp-apps#appframe-component) —— 较低层的渲染组件
