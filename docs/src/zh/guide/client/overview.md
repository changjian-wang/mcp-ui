# @mcp-ui/client 概览

::: tip 关于本页
本页是英文原版 [原文](/guide/client/overview) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

`@mcp-ui/client` 包提供了一系列组件，用于按照 MCP Apps 标准在你的宿主应用中渲染 MCP 工具 UI。

## 包含哪些内容？

### MCP Apps 组件
- **`<AppRenderer />`**：面向 MCP Apps 宿主的高层组件。负责获取资源、处理生命周期、渲染工具 UI。
- **`<AppFrame />`**：较低层的组件，适用于你已经预先获取了 HTML 并拥有一个 AppBridge 实例的场景。
- **`AppBridge`**：处理宿主与访客 UI 之间的 JSON-RPC 通信。

### 工具函数
- **`getResourceMetadata(resource)`**：提取资源的 `_meta` 内容（标准 MCP 元数据）
- **`getUIResourceMetadata(resource)`**：仅从资源的 `_meta` 内容中提取 MCP-UI 专有的元数据键（以 `mcpui.dev/ui-` 为前缀）
- **`isUIResource()`**：用于检查内容是否为 UI 资源的工具函数
- **`UI_EXTENSION_CAPABILITIES`**：为你的 MCP 客户端声明 UI 扩展支持

## 用途
- **符合 MCP Apps 规范**：实现了在 MCP 之上承载 UI 的 MCP Apps 标准
- **简化渲染**：AppRenderer 自动处理资源获取、生命周期和渲染
- **安全**：所有 UI 都在沙箱化的 iframe 中渲染
- **交互性**：宿主与访客 UI 之间通过 JSON-RPC 通信

## 快速示例：AppRenderer

```tsx
import { AppRenderer } from '@mcp-ui/client';

function ToolUI({ client, toolName, toolInput, toolResult }) {
  return (
    <AppRenderer
      client={client}
      toolName={toolName}
      sandbox={{ url: sandboxUrl }}
      toolInput={toolInput}
      toolResult={toolResult}
      onOpenLink={async ({ url }) => {
        if (url.startsWith('https://') || url.startsWith('http://')) {
          window.open(url);
        }
      }}
      onMessage={async (params) => console.log('Message:', params)}
    />
  );
}
```

## 构建

本包以库模式使用 Vite。它输出 ESM（`.mjs`）和 UMD（`.js`）格式，以及 TypeScript 声明文件（`.d.ts`）。`react` 被外部化处理。

若要从 monorepo 根目录仅构建本包：

```bash
pnpm build --filter @mcp-ui/client
```

## 工具函数参考

### `getResourceMetadata(resource)`

从资源的 `_meta` 属性中提取标准 MCP 元数据。

```typescript
import { getResourceMetadata } from '@mcp-ui/client';

const resource = {
  uri: 'ui://example/demo',
  mimeType: 'text/html',
  text: '<div>Hello</div>',
  _meta: {
    title: 'Demo Component',
    version: '1.0.0',
    'mcpui.dev/ui-preferred-frame-size': ['800px', '600px'],
    'mcpui.dev/ui-initial-render-data': { theme: 'dark' },
    author: 'Development Team'
  }
};

const metadata = getResourceMetadata(resource);
console.log(metadata);
// 输出：{
//   title: 'Demo Component',
//   version: '1.0.0',
//   'mcpui.dev/ui-preferred-frame-size': ['800px', '600px'],
//   'mcpui.dev/ui-initial-render-data': { theme: 'dark' },
//   author: 'Development Team'
// }
```

### `getUIResourceMetadata(resource)`

仅从资源的 `_meta` 属性中提取 MCP-UI 专有的元数据键（以 `mcpui.dev/ui-` 为前缀），并去除前缀以便于访问。

```typescript
import { getUIResourceMetadata } from '@mcp-ui/client';

const resource = {
  uri: 'ui://example/demo',
  mimeType: 'text/html',
  text: '<div>Hello</div>',
  _meta: {
    title: 'Demo Component',
    version: '1.0.0',
    'mcpui.dev/ui-preferred-frame-size': ['800px', '600px'],
    'mcpui.dev/ui-initial-render-data': { theme: 'dark' },
    author: 'Development Team'
  }
};

const uiMetadata = getUIResourceMetadata(resource);
console.log(uiMetadata);
// 输出：{
//   'preferred-frame-size': ['800px', '600px'],
//   'initial-render-data': { theme: 'dark' },
// }
```

## 了解更多

查看以下页面了解更多详情：

- [客户端 SDK 教程](/zh/guide/client/walkthrough) —— **构建 MCP Apps 客户端的分步指南**
- [AppRenderer 组件](/zh/guide/client/app-renderer) —— **MCP Apps 渲染器的完整 API 参考**
