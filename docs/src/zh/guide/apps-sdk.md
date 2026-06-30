# OpenAI Apps SDK 集成

::: warning 仅限 ChatGPT
本页介绍用于 **ChatGPT** 集成的 **OpenAI Apps SDK** 适配器。这与 **MCP Apps** 标准是相互独立的。

- **MCP Apps**：面向工具 UI 的开放标准（`_meta.ui.resourceUri`）——参见[快速开始](/zh/guide/getting-started)
- **Apps SDK**：ChatGPT 的专有协议（`openai/outputTemplate`）——本页所述
:::

`@mcp-ui/server` 中的 Apps SDK 适配器让你的 MCP-UI HTML 组件能够在 ChatGPT 内运行。不过，目前你仍需按照 Apps SDK 规范手动提供（serve）该资源。本指南将逐步介绍适配器当前所期望的手动流程，以便同时支持 MCP-UI 宿主和 ChatGPT。

## 为什么需要两个资源？

- **面向 Apps SDK 的静态模板** —— 通过 `_meta["openai/outputTemplate"]` 从你的工具描述符中引用。此版本必须启用 Apps SDK 适配器，以便 ChatGPT 注入桥接脚本并使用 `text/html+skybridge` MIME 类型。
- **工具结果中的内嵌资源** —— 每次工具运行时返回。此版本**不应**启用适配器，以便 MCP 原生宿主继续收到标准的 MCP-UI HTML。

## 分步教程

### 1. 注册 Apps SDK 模板

使用 `createUIResource` 并设置 `adapters.appsSdk.enabled: true`，再通过 MCP Resources API 暴露它，使 Apps SDK 宿主和传统 MCP 宿主都能获取它。

```ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createUIResource } from '@mcp-ui/server';

const server = new McpServer({ name: 'weather-bot', version: '1.0.0' });
const TEMPLATE_URI = 'ui://widgets/weather';

const appsSdkTemplate = await createUIResource({
  uri: TEMPLATE_URI,
  encoding: 'text',
  content: {
    type: 'rawHtml',
    htmlString: renderForecastWidget(),
  },
  metadata: {
    'openai/widgetDescription': widget.description,
    'openai/widgetPrefersBorder': true,
  },
});

server.registerResource(TEMPLATE_URI, async () => appsSdkTemplate.resource);
```

> **注意：** 适配器会自动将 MIME 类型切换为 `text/html+skybridge` 并注入 Apps 桥接脚本。该桥接会把 MCP-UI 原语翻译为 Apps SDK 兼容的代码，因此无需改动任何 HTML。

### 添加 Apps SDK 组件元数据

Apps SDK 会在资源本身上读取若干 `_meta` 键（描述、CSP、边框等）。在构建模板时，通过 `metadata` 选项提供它们，以便 ChatGPT 能正确呈现该组件。例如：

```ts
const appsSdkTemplate = await createUIResource({
  uri: TEMPLATE_URI,
  encoding: 'text',
  content: {
    type: 'rawHtml',
    htmlString: renderForecastWidget(),
  },
  metadata: {
    'openai/widgetDescription': 'Interactive calculator',
    'openai/widgetCSP': {
      connect_domains: [],
      resource_domains: [],
    },
    'openai/widgetPrefersBorder': true,
  },
});
```

### 2. 在工具描述符中引用该模板

Apps SDK 通过查找 `_meta["openai/outputTemplate"]` 来确定要渲染哪个资源。请一并镜像你所需的其余 Apps 专属元数据（状态文本、无障碍提示、安全方案等）。

```ts
// 部分示例（完整示例见步骤 3）
server.registerTool(
  'forecast',
  {
    title: 'Get the forecast',
    description: 'Returns a UI that displays the current weather.',
    inputSchema: {
      type: 'object',
      properties: { city: { type: 'string' } },
      required: ['city'],
    },
    _meta: {
      'openai/outputTemplate': TEMPLATE_URI,
      'openai/toolInvocation/invoking': 'Fetching forecast…',
      'openai/toolInvocation/invoked': 'Forecast ready',
      'openai/widgetAccessible': true,
    },
  },
  async ({ city }) => {
    const forecast = await fetchForecast(city);

    return {
      content: [
        {
          type: 'text',
          text: `Forecast prepared for ${city}.`,
        },
      ],
      structuredContent: {
        forecast,
      },
    };
  },
);
```

### 3. 在工具响应中加入 MCP-UI 内嵌资源

为了支持 MCP-UI 宿主，请在 Apps SDK 负载之外，同时返回一个标准的 `createUIResource` 结果（不启用 Apps 适配器）。

```ts
server.registerTool(
  'forecast',
  {
    title: 'Get the forecast',
    description: 'Returns a UI that displays the current weather.',
    inputSchema: {
      type: 'object',
      properties: { city: { type: 'string' } },
      required: ['city'],
    },
    _meta: {
      'openai/outputTemplate': TEMPLATE_URI,
      'openai/toolInvocation/invoking': 'Fetching forecast…',
      'openai/toolInvocation/invoked': 'Forecast ready',
      'openai/widgetAccessible': true,
    },
  },
  async ({ city }) => {
    const forecast = await fetchForecast(city);

    // MCP-UI 内嵌 UI 资源
    const uiResource = await createUIResource({
        uri: `ui://widgets/weather/${city}`,
        encoding: 'text',
        content: {
        type: 'rawHtml',
        htmlString: renderForecastWidget(forecast),
        },
    });

    return {
      content: [
        {
          type: 'text',
          text: `Forecast prepared for ${city}.`,
        },
        uiResource
      ],
      structuredContent: {
        forecast,
      },
    };
  },
);
```

> **重要：** 该 MCP-UI 资源**不应**启用 Apps SDK 适配器。它面向的是期望内嵌资源的宿主。ChatGPT 会忽略它，转而使用步骤 1 中注册的模板。

支持的元数据字段完整列表，请参考官方文档。[Apps SDK 参考](https://developers.openai.com/apps-sdk/reference)
