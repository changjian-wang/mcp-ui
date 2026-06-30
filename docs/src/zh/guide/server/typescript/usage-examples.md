# @mcp-ui/server 用法与示例

::: tip 关于本页
本页是英文原版 [原文](/guide/server/typescript/usage-examples) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

本页提供了使用 `@mcp-ui/server` 包的实用示例。

完整示例参见 [`typescript-server-demo`](https://github.com/idosal/mcp-ui/tree/docs/ts-example/examples/typescript-server-demo)。

## 安装

```bash
npm i @mcp-ui/server @modelcontextprotocol/ext-apps
```

## MCP Apps 模式（推荐）

MCP Apps 模式使用带有 `_meta.ui.resourceUri` 的 `registerAppTool`，将工具与其 UI 关联起来：

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { createUIResource } from '@mcp-ui/server';
import { z } from 'zod';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });

// 使用 MCP Apps 协议创建 UI 资源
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

            const app = new App({ name: 'widget', version: '1.0.0' });

            // Listen for tool input
            app.ontoolinput = (params) => {
              document.getElementById('status').textContent =
                'Received: ' + JSON.stringify(params.input);
            };

            // Send a message to the conversation
            window.sendMessage = async () => {
              await app.sendMessage({
                role: 'user',
                content: [{ type: 'text', text: 'Tell me more' }]
              });
            };

            await app.connect();
          </script>
        </body>
      </html>
    `,
  },
  encoding: 'text',
});

// 注册资源处理器
registerAppResource(server, 'widget_ui', widgetUI.resource.uri, {}, async () => ({
  contents: [widgetUI.resource]
}));

// 用 _meta.ui.resourceUri 注册工具
registerAppTool(server, 'show_widget', {
  description: 'Show an interactive widget',
  inputSchema: {
    query: z.string().describe('User query'),
  },
  _meta: {
    ui: {
      resourceUri: widgetUI.resource.uri  // 将工具与 UI 关联
    }
  }
}, async ({ query }) => {
  return {
    content: [{ type: 'text', text: `Processing: ${query}` }]
  };
});
```

::: tip MCP Apps 协议
该 HTML 使用 [`@modelcontextprotocol/ext-apps`](https://github.com/modelcontextprotocol/ext-apps) 的 `App` 类与宿主通信。完整的 JSON-RPC API 参见[协议详情](/zh/guide/protocol-details)。对于旧版 MCP-UI 宿主，参见 [MCP Apps 适配器](/zh/guide/mcp-apps)。
:::

## 创建 UI 资源

核心函数是 `createUIResource`。

```typescript
import {
  createUIResource,
} from '@mcp-ui/server';

// 使用一个共享的枚举值（仅作演示）
console.log('Shared Enum from server usage:', PlaceholderEnum.FOO);

// 示例 1：直接 HTML，以文本形式传递
const resource1 = await createUIResource({
  uri: 'ui://my-component/instance-1',
  content: { type: 'rawHtml', htmlString: '<p>Hello World</p>' },
  encoding: 'text',
});
console.log('Resource 1:', JSON.stringify(resource1, null, 2));
/* 资源 1 的输出：
{
  "type": "resource",
  "resource": {
    "uri": "ui://my-component/instance-1",
    "mimeType": "text/html;profile=mcp-app",
    "text": "<p>Hello World</p>"
  }
}
*/

// 示例 2：直接 HTML，以 Base64 blob 形式传递
const resource2 = await createUIResource({
  uri: 'ui://my-component/instance-2',
  content: { type: 'rawHtml', htmlString: '<h1>Complex HTML</h1>' },
  encoding: 'blob',
});
console.log(
  'Resource 2 (blob will be Base64):',
  JSON.stringify(resource2, null, 2),
);
/* 资源 2 的输出：
{
  "type": "resource",
  "resource": {
    "uri": "ui://my-component/instance-2",
    "mimeType": "text/html;profile=mcp-app",
    "blob": "PGgxPkNvbXBsZXggSFRNTDwvaDE+"
  }
}
*/

// 示例 3：外部 URL —— 抓取页面 HTML 并注入一个 <base> 标签
const dashboardUrl = 'https://my.analytics.com/dashboard/123';
const resource3 = await createUIResource({
  uri: 'ui://analytics-dashboard/main',
  content: { type: 'externalUrl', iframeUrl: dashboardUrl },
  encoding: 'text',
});
// resource3.resource.text 包含抓取到的 HTML，其中注入了：
//   <base href="https://my.analytics.com/dashboard/123">
// 以便相对路径能正确解析。

// 示例 4：外部 URL，blob 编码（抓取到的 HTML 经 Base64 编码）
const chartApiUrl = 'https://charts.example.com/api?type=pie&data=1,2,3';
const resource4 = await createUIResource({
  uri: 'ui://live-chart/session-xyz',
  content: { type: 'externalUrl', iframeUrl: chartApiUrl },
  encoding: 'blob',
});
// resource4.resource.blob 包含经 Base64 编码、抓取到的 HTML。

// 随后这些资源对象会被放入 MCP 交互中某个 toolResult 的 'content' 数组里。
```

## 元数据配置示例

`createUIResource` 函数支持多种元数据配置方式，用于增强你的 UI 资源：

```typescript
import { createUIResource } from '@mcp-ui/server';

// 示例 7：使用标准元数据
const resourceWithMetadata = await createUIResource({
  uri: 'ui://analytics/dashboard',
  content: { type: 'rawHtml', htmlString: '<div id="dashboard">Loading...</div>' },
  encoding: 'text',
  metadata: {
    title: 'Analytics Dashboard',
    description: 'Real-time analytics and metrics',
    created: '2024-01-15T10:00:00Z',
    author: 'Analytics Team',
    preferredRenderContext: 'sidebar'
  }
});
console.log('Resource with metadata:', JSON.stringify(resourceWithMetadata, null, 2));
/* 输出包含：
{
  "type": "resource",
  "resource": {
    "uri": "ui://analytics/dashboard",
    "mimeType": "text/html;profile=mcp-app",
    "text": "<div id=\"dashboard\">Loading...</div>",
    "_meta": {
      "title": "Analytics Dashboard",
      "description": "Real-time analytics and metrics",
      "created": "2024-01-15T10:00:00Z",
      "author": "Analytics Team",
      "preferredRenderContext": "sidebar"
    }
  }
}
*/

// 示例 8：使用 uiMetadata 进行客户端配置
const resourceWithUIMetadata = await createUIResource({
  uri: 'ui://chart/interactive',
  content: { type: 'rawHtml', htmlString: '<div id="chart">Loading...</div>' },
  encoding: 'text',
  uiMetadata: {
    'preferred-frame-size': ['800px', '600px'],
    'initial-render-data': {
      theme: 'dark',
      chartType: 'bar',
      dataSet: 'quarterly-sales'
    },
  }
});
console.log('Resource with UI metadata:', JSON.stringify(resourceWithUIMetadata, null, 2));
/* 输出包含：
{
  "type": "resource",
  "resource": {
    "uri": "ui://chart/interactive",
    "mimeType": "text/html;profile=mcp-app",
    "text": "<div id=\"chart\">Loading...</div>",
    "_meta": {
      "mcpui.dev/ui-preferred-frame-size": ["800px", "600px"],
      "mcpui.dev/ui-initial-render-data": {
        "theme": "dark",
        "chartType": "bar",
        "dataSet": "quarterly-sales"
      },
    }
  }
}
*/

// 示例 9：使用 embeddedResourceProps 添加额外的 MCP 属性
const resourceWithProps = await createUIResource({
  uri: 'ui://form/user-profile',
  content: { type: 'rawHtml', htmlString: '<form id="profile">...</form>' },
  encoding: 'text',
  embeddedResourceProps: {
    annotations: {
      audience: ['user'],
      priority: 'high'
    }
  }
});
console.log('Resource with additional props:', JSON.stringify(resourceWithProps, null, 2));
/* 输出包含：
{
  "type": "resource",
  "resource": {
    "uri": "ui://form/user-profile",
    "mimeType": "text/html;profile=mcp-app",
    "text": "<form id=\"profile\">...</form>",
  },
  "annotations": {
    "audience": ["user"],
    "priority": "high"
  }
}
*/
```

### 元数据最佳实践

- **使用 `metadata` 存放标准的 MCP 资源信息**，例如标题、描述、时间戳和作者信息
- **使用 `uiMetadata` 提供客户端渲染提示**，例如首选尺寸、初始数据和上下文偏好
- **使用 `resourceProps` 设置 MCP 规范属性**、资源级别的描述以及其他标准字段
- **使用 `embeddedResourceProps` 设置 MCP 嵌入式资源属性**，例如 annotations。

## 错误处理

当提供了非法的组合时，`createUIResource` 函数会抛出错误，例如：

- 对任何内容类型而言，URI 未以 `ui://` 开头
- 指定了非法的内容类型

```typescript
try {
  await createUIResource({
    uri: 'invalid://should-be-ui',
    content: { type: 'externalUrl', iframeUrl: 'https://example.com' },
    encoding: 'text',
  });
} catch (e: any) {
  console.error('Caught expected error:', e.message);
  // MCP-UI SDK: URI must start with 'ui://'.
}
```
