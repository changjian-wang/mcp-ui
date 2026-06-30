---
layout: home

hero:
  name: MCP-UI -> MCP Apps
  text: 基于 MCP 的交互式 UI 组件
  tagline: 使用 MCP Apps 标准，为 AI 工具构建丰富、动态的界面。
  image:
    light: /logo-lg-black.png
    dark: /logo-lg.png
    alt: MCP-UI Logo
  actions:
    - theme: brand
      text: 开始使用
      link: /zh/guide/introduction
    - theme: alt
      text: GitHub
      link: https://github.com/idosal/mcp-ui
    - theme: alt
      text: 关于
      link: /zh/about

features:
  - title: 🌐 MCP Apps 标准
    details: MCP Apps 是 MCP 中交互式 UI 的官方标准。MCP-UI 系列包实现了该规范，并作为社区试验场，探索未来的增强能力。
  - title: 🛠️ 客户端与服务端 SDK
    details: 推荐使用的 MCP Apps 客户端 SDK，提供可无缝集成的组件；同时包含带实用工具的服务端 SDK。
  - title: 🔒 安全
    details: 所有远程代码都在沙箱化的 iframe 中执行，在保持丰富交互性的同时，确保宿主与用户的安全。
  - title: 🎨 灵活
    details: 支持 HTML 内容。既适用于 MCP Apps 宿主，也兼容传统的 MCP-UI 宿主。
---

<!-- ## See MCP-UI in Action -->
<div style="display: flex; flex-direction: column; align-items: center; margin: 3rem 0 2rem 0;">
<span class="text animated-gradient-text" style="font-size: 30px; font-family: var(--vp-font-family-base); font-weight: 600;
    letter-spacing: -0.01em; margin-bottom: 0.5rem; text-align: center; line-height: 1.2;">观看演示</span>
<div class="video-container" style="display: flex; justify-content: center; align-items: center;">
  <video controls width="100%" style="max-width: 800px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);">
    <source src="https://github.com/user-attachments/assets/7180c822-2dd9-4f38-9d3e-b67679509483" type="video/mp4">
    您的浏览器不支持 video 标签。
  </video>
</div>
</div>

## 快速示例

**客户端** —— 用 `AppRenderer` 渲染工具 UI：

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
        // 打开前先校验 URL 协议
        if (url.startsWith('https://') || url.startsWith('http://')) {
          window.open(url);
        }
      }}
      onMessage={async (params) => console.log('Message:', params)}
    />
  );
}
```

**服务端** —— 用 `_meta.ui.resourceUri` 创建带交互式 UI 的工具：

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerAppTool, registerAppResource } from '@modelcontextprotocol/ext-apps/server';
import { createUIResource } from '@mcp-ui/server';
import { z } from 'zod';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });

// 创建 UI 资源
const widgetUI = createUIResource({
  uri: 'ui://my-server/widget',
  content: { type: 'rawHtml', htmlString: '<h1>Interactive Widget</h1>' },
  encoding: 'text',
});

// 注册资源处理器
registerAppResource(server, 'widget_ui', widgetUI.resource.uri, {}, async () => ({
  contents: [widgetUI.resource]
}));

// 注册工具，并带上 _meta.ui.resourceUri
registerAppTool(server, 'show_widget', {
  description: 'Show interactive widget',
  inputSchema: { query: z.string() },
  _meta: { ui: { resourceUri: widgetUI.resource.uri } }  // 把工具关联到 UI
}, async ({ query }) => {
  return { content: [{ type: 'text', text: `Query: ${query}` }] };
});
```

::: tip 传统 MCP-UI 支持
对于尚未支持 MCP Apps 的现有 MCP-UI 应用或宿主，请参阅 [传统 MCP-UI 适配器](/guide/mcp-apps)（英文）指南。
:::


<style>
.video-container {
  text-align: center;
  margin: 2rem 0;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin: 2rem 0;
  flex-wrap: wrap;
}

.action-button {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.3s ease;
}

.action-button.primary {
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
}

.action-button.primary:hover {
  background: var(--vp-c-brand-2);
}

.action-button.secondary {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-divider);
}

.action-button.secondary:hover {
  background: var(--vp-c-bg-mute);
}

@media (max-width: 768px) {
  .action-buttons {
    flex-direction: column;
    align-items: center;
  }
  
  .action-button {
    width: 200px;
    text-align: center;
  }
}

a.VPButton.medium[href="/about"] {
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-1);
}

a.VPButton.medium[href="/about"]:hover {
  background-color: var(--vp-c-bg-mute);
}
</style>
