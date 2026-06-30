# 可嵌入 UI

::: tip 关于本页
本页是英文原版 [原文](/guide/embeddable-ui) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

::: tip MCP Apps 标准
本页记录的是用于内嵌 iframe 的**传统 MCP-UI `postMessage` 协议**。如果你面向的是 MCP Apps 宿主，请改为参阅 [MCP Apps JSON-RPC 协议](/zh/guide/protocol-details#mcp-apps-protocol)。

对于新应用，我们推荐使用基于 `_meta.ui.resourceUri` 的 MCP Apps 模式。参见[快速开始](/zh/guide/getting-started)。
:::

> 本文档描述了适用于任何可嵌入 UI 的通用通信协议。
> 它由 mcp-ui 基于 iframe 的方案实现，应用于「在 MCP 之上提供 UI」的场景。

# 概念

- 内嵌的 iframe 通过 `postMessage` 与父窗口通信。
- 父窗口可以向 iframe 发送消息。
- iframe 可以向父窗口发送消息。

# 通信协议

## 消息结构

```typescript
type Message = {
  type: string;
  messageId?: string; // 可选，用于跟踪消息
  payload: Record<string, unknown>;
};
```

## 消息类型

- [`intent`](#intent) —— 用户与 UI 发生了交互并表达了某种意图，宿主应据此行动
- [`notify`](#notify) —— iframe 已经对用户交互作出处理，正在通知宿主以触发任何副作用
- [`prompt`](#prompt) —— iframe 请求宿主运行一个提示词（prompt）
- [`tool`](#tool) —— iframe 请求宿主运行一次工具调用
- [`link`](#link) —— iframe 请求宿主导航到某个链接

### `intent`

- 表示用户与 UI 发生了交互并表达了某种意图，宿主应据此行动
- payload 是一个对象，包含以下属性：
  - `intent` —— 用户表达的意图
  - `params` —— 传递给该意图的参数

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "intent",
    payload: {
      intent: "create-task",
      params: {
        title: "Buy groceries",
        description: "Buy groceries for the week",
      },
    },
  },
  "*"
);
```

### `notify`

- 表示 iframe 已经对用户交互作出处理，正在通知宿主以触发任何副作用
- payload 是一个对象，包含以下属性：
  - `message` —— 用于通知宿主的消息

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "notify",
    payload: {
      message: "cart-updated",
    },
  },
  "*"
);
```

### `prompt`

- 表示 iframe 请求宿主运行一个提示词
- payload 是一个对象，包含以下属性：
  - `prompt` —— 要运行的提示词

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "prompt",
    payload: {
      prompt: "What is the weather in Tokyo?",
    },
  },
  "*"
);
```

### `tool`

- 表示 iframe 请求宿主运行一次工具调用
- payload 是一个对象，包含以下属性：
  - `toolName` —— 要运行的工具名称
  - `params` —— 传递给该工具的参数

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "tool",
    payload: {
      toolName: "get-weather",
      params: {
        city: "Tokyo",
      },
    },
  },
  "*"
);
```

### `link`

- 表示 iframe 请求宿主导航到某个链接
- payload 是一个对象，包含以下属性：
  - `url` —— 要导航到的 URL

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "link",
    payload: {
      url: "https://www.google.com",
    },
  },
  "*"
);
```

## 保留消息类型（iframe 到宿主）

- [`ui-lifecycle-iframe-ready`](#ui-lifecycle-iframe-ready) —— iframe 已准备好接收消息
- [`ui-size-change`](#ui-size-change) —— iframe 的尺寸发生了变化，宿主应据此调整 iframe 的尺寸
- [`ui-request-data`](#ui-request-data) —— iframe 向宿主发送请求以获取数据
- [`ui-request-render-data`](#ui-request-render-data) —— iframe 向宿主请求渲染数据

### `ui-lifecycle-iframe-ready`

- 表示 iframe 已准备好接收消息

**示例：**
参见[向 Iframe 传递渲染数据](#passing-render-data-to-the-iframe)

### `ui-size-change`

- 表示 iframe 的尺寸发生了变化，宿主应据此调整 iframe 的尺寸
- payload 是一个对象，包含以下属性：
  - `width` —— iframe 的新宽度
  - `height` —— iframe 的新高度

**示例：**

```typescript
const resizeObserver = new ResizeObserver((entries) => {
  entries.forEach((entry) => {
    window.parent.postMessage(
      {
        type: "ui-size-change",
        payload: {
          height: entry.contentRect.height,
        },
      },
      "*"
    );
  });
});

resizeObserver.observe(document.documentElement);
```

### `ui-request-data`

- iframe 向宿主发送的、用于请求数据的消息。该消息必须包含一个 `messageId`，以便 iframe 跟踪响应。
- payload 是一个对象，包含以下属性：
  - `requestType` —— 请求的类型
  - `params` —— 传递给该请求的参数

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "ui-request-data",
    messageId: "123",
    payload: {
      requestType: "get-payment-methods",
      params: {
        // 该请求所需的任意参数
      },
    },
  },
  "*"
);
```

另请参见[使用消息 ID 的异步数据请求](#asynchronous-data-requests-with-message-ids)

### `ui-request-render-data`

- iframe 向宿主发送的、用于请求渲染数据的消息。该消息可以选择性地包含一个 `messageId`，以便 iframe 跟踪响应。
- 此消息没有 payload
- 宿主会回复一条包含渲染数据的 [`ui-lifecycle-iframe-render-data`](#ui-lifecycle-iframe-render-data) 消息

**示例：**

```typescript
window.parent.postMessage(
  {
    type: "ui-request-render-data",
    messageId: "render-data-123", // 可选
  },
  "*"
);
```

## 保留消息类型（宿主到 iframe）

- [`ui-lifecycle-iframe-render-data`](#ui-lifecycle-iframe-render-data) —— 宿主向 iframe 发送渲染数据
- [`ui-message-received`](#ui-message-received) —— 宿主向 iframe 发送，表示操作已被接收
- [`ui-message-response`](#ui-message-response) —— iframe 向宿主发送，表示操作已被处理或已失败

### `ui-lifecycle-iframe-render-data`

- 宿主向 iframe 发送的、用于传递任何相关渲染数据的消息
- payload 是一个对象，包含以下属性：
  - `renderData` —— 要传递给 iframe 的渲染数据

**示例：**
参见[渲染数据](#render-data)

### `ui-message-received`

- 宿主向 iframe 发送的、表示操作已被接收的消息。原始的 messageId 会被回传给宿主，以便宿主跟踪该操作。这对 `request-data` 消息很有用，但不限于此类型。
  **示例：**
  参见[使用消息 ID 的异步数据请求](#asynchronous-data-requests-with-message-ids)

### `ui-message-response`

- iframe 向宿主发送的、表示操作已被处理的消息。原始的 messageId 会被回传给宿主，以便宿主跟踪该操作。这对 `request-data` 消息很有用，但不限于此类型。
- payload 是一个对象，包含以下属性：
  - `response` —— 对该操作的响应
  - `error` —— 发生的错误（如有）

**示例：**
参见[使用消息 ID 的异步数据请求](#asynchronous-data-requests-with-message-ids)

## 查询参数

### `waitForRenderData`

- 一个可传递给 iframe 的查询参数，用于指示 iframe 在发送任何消息之前，应先等待渲染数据被传入
- 该查询参数的值为布尔值
- 如果存在该查询参数，iframe 将在发送任何消息之前，先等待渲染数据被传入

**示例：**
参见[渲染数据](#render-data)

# 用法与示例

## 向 Iframe 传递渲染数据 {#passing-render-data-to-the-iframe}

### 在宿主中：

```typescript
iframeSrc = "https://my-embeddable-ui.com?waitForRenderData=true";
iframe = document.createElement("iframe");
iframe.src = iframeSrc; // iframe 会先等待渲染数据被传入，然后再渲染
document.body.appendChild(iframe);

window.addEventListener("message", (event) => {
  if (event.data.type === "ui-lifecycle-iframe-ready") {
    iframe.contentWindow.postMessage(
      {
        type: "ui-lifecycle-iframe-render-data",
        payload: { renderData: { theme: "dark" } },
      },
      "*"
    );
  }
});
```

### 在 iframe 中：

```typescript
// 在 iframe 的脚本中
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get("waitForRenderData") === "true") {
  let customRenderData = null;

  // 父窗口会在加载时、或在我们通知它已就绪时发送此消息
  window.addEventListener("message", (event) => {
    // 出于安全考虑，添加来源检查
    if (event.data.type === "ui-lifecycle-iframe-render-data") {
      // 如果 iframe 已经收到数据，则无需做任何事
      if (customRenderData) {
        return;
      } else {
        customRenderData = event.data.payload.renderData;
        // 现在你可以用收到的数据渲染 UI
        renderUI(customRenderData);
      }
    }
  });
  // 我们可以让父窗口知道我们已准备好接收数据
  window.parent.postMessage({ type: "ui-lifecycle-iframe-ready" }, "*");
} else {
  // 如果 iframe 不需要等待数据，我们可以立即渲染默认 UI
  renderUI();
}
```

### 备选方案：按需请求渲染数据

除了依赖 `ui-lifecycle-iframe-ready` 生命周期事件之外，你还可以在需要时使用 `ui-request-render-data` 显式请求渲染数据：

#### 在 iframe 中：

```typescript
// 就绪后请求渲染数据
async function requestRenderData() {
  return new Promise((resolve, reject) => {
    const messageId = crypto.randomUUID();
    
    window.parent.postMessage(
      { type: "ui-request-render-data", messageId },
      "*"
    );

    function handleMessage(event) {
      if (event.data?.type !== "ui-lifecycle-iframe-render-data") return;
      if (event.data.messageId !== messageId) return;
      
      window.removeEventListener("message", handleMessage);
      
      const { renderData, error } = event.data.payload;
      if (error) return reject(error);
      return resolve(renderData);
    }

    window.addEventListener("message", handleMessage);
  });
}

// 在你的 iframe 就绪时使用它
const renderData = await requestRenderData();
renderUI(renderData);
```

## 使用消息 ID 的异步数据请求 {#asynchronous-data-requests-with-message-ids}

从 iframe 发起的操作由宿主异步处理（例如数据请求、工具调用等）。让 iframe 获得请求状态及其结果的反馈是很有用的。这通过使用 `messageId` 在整个生命周期中跟踪请求来实现。典型用例包括获取额外信息、在 iframe 中显示进度条、标示成功或失败等等。

主要的消息类型有：
- `ui-request-data`：由 iframe 发送给宿主，用于请求某些数据或操作。
- `ui-message-received`：由宿主发送给 iframe，用于确认请求正在处理中。
- `ui-message-response`：由宿主发送给 iframe，附带最终结果（成功或错误）。

尽管本示例使用了 `ui-request-data`，但来自 iframe 的任何消息都可以包含 `messageId` 来利用这一异步流程（例如 `tool`、`intent`）。

```mermaid
sequenceDiagram
    participant Iframe
    participant Host

    Iframe->>Host: postMessage({ type: 'ui-request-data', messageId: '123', ... })
    Note right of Iframe: 1. Iframe 用唯一的 messageId<br>发起请求。

    Host->>Iframe: postMessage({ type: 'ui-message-received', messageId: '123' })
    Note left of Host: 2. Host 确认收到（可选）。

    Note over Host: 处理请求……

    alt 请求成功
        Host->>Iframe: postMessage({ type: 'ui-message-response', messageId: '123', payload: { response: ... } })
    else 请求失败
        Host->>Iframe: postMessage({ type: 'ui-message-response', messageId: '123', payload: { error: ... } })
    end
    Note left of Host: 3. Host 发送最终响应。

    Note right of Iframe: 4. Iframe 用 messageId 处理<br>对应的响应。
```
