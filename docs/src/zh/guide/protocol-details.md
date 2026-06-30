# 协议详情

本节介绍 MCP Apps 与传统 MCP-UI 的传输协议（wire protocol）。

::: tip 关于本页
本页是英文原版 [原文](/guide/protocol-details) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

## MCP Apps 协议 {#mcp-apps-protocol}

MCP Apps 在宿主与访客 UI 之间使用基于 `postMessage` 的 JSON-RPC 进行通信。

### 工具 → UI 关联

工具通过 `_meta.ui.resourceUri` 声明其关联的 UI：

```typescript
// 工具定义
{
  name: 'show_widget',
  description: 'Show an interactive widget',
  inputSchema: { ... },
  _meta: {
    ui: {
      resourceUri: 'ui://my-server/widget'  // 指向已注册的资源
    }
  }
}
```

### 宿主 → 访客通信

宿主向访客 UI 发送 JSON-RPC 通知：

| 通知 | 说明 |
|-------------|-------------|
| `ui/notifications/tool-input` | 完整的工具参数 |
| `ui/notifications/tool-input-partial` | 流式传输的部分参数 |
| `ui/notifications/tool-result` | 工具执行结果 |
| `ui/notifications/host-context-changed` | 主题、语言区域、视口变化 |
| `ui/notifications/size-changed` | 宿主告知尺寸约束 |
| `ui/notifications/tool-cancelled` | 工具执行已被取消 |
| `ui/resource-teardown` | 宿主在销毁前通知 UI |

### 访客 → 宿主通信

访客 UI 向宿主发送 JSON-RPC 请求：

| 方法 | 说明 |
|--------|-------------|
| `tools/call` | 调用另一个 MCP 工具 |
| `ui/message` | 向对话发送一条后续消息 |
| `ui/open-link` | 在新标签页中打开 URL |
| `notifications/message` | 向宿主记录一条日志消息 |
| `ui/notifications/size-changed` | 请求调整组件尺寸 |

### MIME 类型

MCP Apps 资源使用 `text/html;profile=mcp-app` 来表明其符合 MCP Apps 规范。

## UIResource 传输格式

```typescript
export interface UIResource {
  type: 'resource';
  resource: {
    uri: string;
    mimeType: 'text/html;profile=mcp-app';
    text?: string;
    blob?: string;
  };
}
```

## URI 方案

- **`ui://<component-name>/<instance-id>`**

  - **用途**：用于所有 UI 资源。
  - **内容**：`text` 或 `blob` 包含 HTML 内容。
  - **客户端行为**：在沙箱 iframe 中渲染
  - **示例**：自定义按钮、小型表单、数据可视化片段、获取到的外部页面

## 内容编码：`text` 与 `blob`

- **`text`**：简单、直接的字符串。适合较小、较简单的内容。
- **`blob`**：Base64 编码的字符串。
  - **优点**：能稳健地处理特殊字符，更适合较大的负载，并能确保在 JSON 传输过程中的完整性。
  - **缺点**：需要在客户端进行 Base64 解码，并会略微增大负载体积。

## 外部 URL 处理

当 `createUIResource` 配合 `content.type: 'externalUrl'` 使用时，其行为取决于具体的 SDK：

- **TypeScript SDK**：在服务端获取该 URL 的 HTML 内容，注入一个 `<base>` 标签，使相对路径（CSS、JS、图片）相对于原始 URL 解析，并将生成的 HTML 作为资源内容返回。它还会校验该 URL（仅允许 http/https，屏蔽私有/localhost 地址），并强制执行超时和响应大小限制。SDK 会自动用外部 URL 的源（origin）填充 `_meta.csp.baseUriDomains`，以便宿主的沙箱 iframe 能设置合适的 CSP 头。
- **Python 与 Ruby SDK**：直接将该 URL 字符串存储为资源内容，而不获取它。由宿主客户端负责获取并渲染该外部页面。

> **注意：** 并非所有宿主都支持 `baseUriDomains`。不支持的宿主会忽略该字段，这可能导致 `<base>` 标签被沙箱 CSP 阻止。
>
> **安全性：** 如果 URL 来自不可信的用户输入，TypeScript SDK 的服务端获取会带来 SSRF 风险。SDK 默认会屏蔽私有 IP 段和 localhost，但当 URL 来自用户输入时，服务端开发者应施加额外的校验（例如 URL 白名单）。DNS 重绑定（DNS rebinding）攻击不在 SDK 层面进行缓解。

## 推荐的客户端模式

客户端宿主应检查 `ui://` URI 方案以识别 MCP-UI 资源：

```tsx
if (
  mcpResource.type === 'resource' &&
  mcpResource.resource.uri?.startsWith('ui://')
) {
  return <AppRenderer client={client} toolName={toolName} ... />;
}
```

## 通信（客户端 <-> Iframe）

对于 `ui://` 资源，你可以使用 `window.parent.postMessage` 将数据或操作从 iframe 发回宿主客户端应用。客户端应用应为 `message` 事件设置事件监听器。

### 基本通信

**Iframe 脚本示例：**

```html
<button onclick="handleAction()">Submit Data</button>
<script>
  function handleAction() {
    const data = { action: 'formData', value: 'someValue' };
    // 重要：出于安全考虑，请务必指定 targetOrigin！
    // 仅在父窗口源未知或可变、且你已理解其安全影响时，才使用 '*'。
    window.parent.postMessage(
      { type: 'tool', payload: { toolName: 'myCustomTool', params: data } },
      '*',
    );
  }
</script>
```

**客户端处理器：**

```typescript
window.addEventListener('message', (event) => {
  // 出于安全考虑添加来源检查：if (event.origin !== "expectedOrigin") return;
  if (event.data && event.data.tool) {
    // 调用 UIResourceRenderer 的 onUIAction 属性
  }
});
```

### 使用消息 ID 的异步通信

对于需要处理异步响应的 iframe 内容，你可以在 UI 操作消息中包含一个 `messageId` 字段。当宿主提供了 `onUIAction` 回调时，iframe 会收到确认消息和响应消息。

**消息流程：**

1. **Iframe 发送带 `messageId` 的消息：**
   ```javascript
   window.parent.postMessage({
     type: 'tool',
     messageId: 'unique-request-id-123',
     payload: { toolName: 'myAsyncTool', params: { data: 'some data' } }
   }, '*');
   ```

2. **宿主以确认作出响应：**
   ```javascript
   // iframe 收到这条回传消息
   {
     type: 'ui-message-received',
     messageId: 'unique-request-id-123',
   }
   ```

3. **当 `onUIAction` 成功完成时：**
   ```javascript
   // iframe 收到实际的响应
   {
     type: 'ui-message-response',
     messageId: 'unique-request-id-123',
     payload: {
       response: { /* onUIAction 返回的结果 */ }
     }
   }
   ```

4. **如果 `onUIAction` 遇到错误：**
   ```javascript
   // iframe 收到错误
   {
     type: 'ui-message-response',
     messageId: 'unique-request-id-123',
     payload: {
       error: { /* 错误对象 */ }
     }
   }
   ```

**包含异步处理的完整 Iframe 示例：**

```html
<button onclick="handleAsyncAction()">Async Action</button>
<div id="status">Ready</div>
<div id="result"></div>

<script>
  let messageCounter = 0;
  const pendingRequests = new Map();

  function generateMessageId() {
    return `msg-${Date.now()}-${++messageCounter}`;
  }

  function handleAsyncAction() {
    const messageId = generateMessageId();
    const statusEl = document.getElementById('status');
    const resultEl = document.getElementById('result');
    
    statusEl.textContent = 'Sending request...';
    
    // 存储请求上下文
    pendingRequests.set(messageId, { 
      startTime: Date.now(),
      action: 'async-tool-call'
    });
    
    // 发送带 messageId 的消息
    window.parent.postMessage({
      type: 'tool',
      messageId: messageId,
      payload: { 
        toolName: 'processData', 
        params: { data: 'example data', timestamp: Date.now() }
      }
    }, '*');
  }

  // 监听来自宿主的响应
  window.addEventListener('message', (event) => {
    const message = event.data;
    
    if (!message.messageId || !pendingRequests.has(message.messageId)) {
      return; // 不是发给我们的，或是未知请求
    }
    
    const statusEl = document.getElementById('status');
    const resultEl = document.getElementById('result');
    const request = pendingRequests.get(message.messageId);
    
    switch (message.type) {
      case 'ui-message-received':
        statusEl.textContent = 'Request acknowledged, processing...';
        break;
        
      case 'ui-message-response':
        if (message.payload.error) {
          statusEl.textContent = 'Error occurred!';
          resultEl.innerHTML = `<div style="color: red;">Error: ${JSON.stringify(message.payload.error)}</div>`;
          pendingRequests.delete(message.messageId);
          break;
        }
        statusEl.textContent = 'Completed successfully!';
        resultEl.innerHTML = `<pre>${JSON.stringify(message.payload.response, null, 2)}</pre>`;
        pendingRequests.delete(message.messageId);
        break;
    }
  });
</script>
```

### 消息类型

以下内部消息类型以常量形式提供：

- `InternalMessageType.UI_MESSAGE_RECEIVED`（`'ui-message-received'`）
- `InternalMessageType.UI_MESSAGE_RESPONSE`（`'ui-message-response'`）

这些类型从 `@mcp-ui/client` 和 `@mcp-ui/server` 两个包中导出。

**重要说明：**

- **消息 ID 是可选的**：如果你不提供 `messageId`，iframe 将不会收到响应消息。
- **仅在有 `onUIAction` 时**：只有当宿主提供了 `onUIAction` 回调时，才会发送响应消息。
- **唯一 ID**：确保 `messageId` 的值唯一，以避免多个待处理请求之间发生冲突。
- **清理**：收到响应后请务必清理待处理请求的跟踪记录，以避免内存泄漏。
