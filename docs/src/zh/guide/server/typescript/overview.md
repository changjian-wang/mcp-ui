# @mcp-ui/server 概览

::: tip 关于本页
本页是英文原版 [原文](/guide/server/typescript/overview) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

`@mcp-ui/server` 包提供了用于构建 MCP Apps 的工具——即带有交互式 UI 的工具。它与 `@modelcontextprotocol/ext-apps` 协同工作，以实现 MCP Apps 标准。

完整示例参见 [`typescript-server-demo`](https://github.com/idosal/mcp-ui/tree/docs/ts-example/examples/typescript-server-demo)。

## MCP Apps 模式（推荐）

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { createUIResource } from '@mcp-ui/server';
import { z } from 'zod';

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

// 3. 用 _meta.ui.resourceUri 注册工具
registerAppTool(server, 'show_widget', {
  description: 'Show widget',
  inputSchema: { query: z.string() },
  _meta: { ui: { resourceUri: widgetUI.resource.uri } }
}, async ({ query }) => {
  return { content: [{ type: 'text', text: `Query: ${query}` }] };
});
```

## 关键导出

- **`createUIResource(options: CreateUIResourceOptions): Promise<UIResource>`**：
  创建 UI 资源对象。对于 `externalUrl` 内容，会抓取该 URL、注入一个 `<base>` 标签，并自动用外部源填充 `_meta.csp.baseUriDomains`。配合 `@modelcontextprotocol/ext-apps/server` 中的 `registerAppTool` 与 `registerAppResource` 使用。

## 用途

- **符合 MCP Apps 规范**：实现工具 UI 的 MCP Apps 标准
- **易于使用**：简化合法 `UIResource` 对象的创建
- **校验**：包含基本校验（例如 URI 前缀与内容类型相匹配）
- **编码**：当指定 `encoding: 'blob'` 时处理 Base64 编码
- **元数据支持**：提供灵活的元数据配置，以增强客户端渲染

## 元数据特性

`createUIResource()` 函数支持三种元数据配置方式，用于增强资源功能：

### `metadata`
标准的 MCP 资源元数据，会成为资源上的 `_meta` 属性。这遵循 MCP 规范对资源元数据的定义。

### `uiMetadata`
MCP-UI 特定的配置选项。这些键会在资源元数据中自动加上 `mcpui.dev/ui-` 前缀：

- **`preferred-frame-size`**：定义资源首选的初始框架尺寸（例如 `{ width: 800, height: 600 }`）
- **`initial-render-data`**：提供在渲染 iframe 时应传入的数据

### `resourceProps`
这些附加属性会被直接展开到实际的资源定义上，允许你添加/覆盖任何 MCP 规范支持的属性。

### `embeddedResourceProps`
这些附加属性会被直接展开到嵌入式资源的顶层定义上，允许你添加任何 MCP 嵌入式资源[规范支持的](https://modelcontextprotocol.io/specification/2025-06-18/schema#embeddedresource)属性，例如 `annotations`。

## 构建

本包使用 Vite 的库模式构建，面向 Node.js 环境。它输出 ESM（`.mjs`）和 CJS（`.js`）格式，以及 TypeScript 声明文件（`.d.ts`）。

若要从 monorepo 根目录单独构建此包：

```bash
pnpm build --filter @mcp-ui/server
```

实用示例参见[服务端 SDK 用法与示例](/zh/guide/server/typescript/usage-examples)页面。
