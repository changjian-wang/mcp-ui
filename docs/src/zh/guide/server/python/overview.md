# mcp-ui-server 概览

::: tip 关于本页
本页是英文原版 [原文](/guide/server/python/overview) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

`mcp-ui-server` 包提供了一系列工具，用于在你的 MCP 服务端生成 UI 资源（`UIResource`）。借助它，你可以在服务端定义 UI 片段，随后在客户端无缝且安全地渲染这些片段。

::: tip MCP Apps 兼容性
`create_ui_resource` 函数创建的 UIResource 对象既能用于 MCP Apps 宿主（通过 `_meta.ui.resourceUri`），也能用于传统的 MCP-UI 宿主。

关于使用 TypeScript 的推荐 MCP Apps 模式，请参阅 [快速开始](/zh/guide/getting-started)。
:::

如需完整示例，请参阅 [`python-server-demo`](https://github.com/idosal/mcp-ui/tree/main/examples/python-server-demo)。

## 主要导出项

- **`create_ui_resource(options_dict: dict[str, Any]) -> UIResource`**：
  创建 UI 片段的核心函数。它接收一个选项字典，用于定义 URI、内容（直接 HTML 或外部 URL）以及编码方式（text 或 blob）。

## 用途

- **易于使用**：简化有效 `UIResource` 对象的创建过程。
- **校验**：内置基本校验（例如 URI 前缀与内容类型相匹配）。
- **编码**：当指定 `encoding: 'blob'` 时自动处理 Base64 编码。
- **MCP 集成**：通过 `EmbeddedResource` 与 MCP Python SDK 正确集成。

## 安装

使用 pip 或你偏好的包管理器安装该包：

```bash
pip install mcp-ui-server
```

或使用 uv：

```bash
uv add mcp-ui-server
```

## 构建

本包使用 Python 标准构建工具进行构建，并通过 PyPI 分发。它包含完整的类型注解，兼容 Python 3.10+。

如需从源码构建本包：

```bash
uv build
```

请参阅 [服务端 SDK 用法与示例](/zh/guide/server/python/usage-examples) 页面，查看实用示例。
