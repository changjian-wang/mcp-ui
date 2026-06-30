# mcp_ui_server 概览

::: tip 关于本页
本页是英文原版 [原文](/guide/server/ruby/overview) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

`mcp_ui_server` gem 提供了 Ruby 端的服务端工具，帮助构建 `UIResource` 对象，随后可作为 MCP 响应的一部分发送给客户端。

::: tip MCP Apps 兼容性
`create_ui_resource` 方法创建的 UIResource 对象既可用于 MCP Apps 宿主（通过 `_meta.ui.resourceUri`），也可用于旧版 MCP-UI 宿主。

关于在 TypeScript 中推荐使用的 MCP Apps 模式，参见[快速开始](/zh/guide/getting-started)。
:::

## 关键方法

- **`McpUiServer.create_ui_resource(options)`**：
  创建 UI 片段的主要方法。它接收一个 options 哈希，用于定义 URI、内容（直接 HTML 或外部 URL）以及编码方式。

## 用途

- **易于使用**：在 Ruby 中简化合法 `UIResource` 对象的创建。
- **校验**：包含基本校验（例如 URI 前缀与内容类型相匹配）。
- **编码**：自动处理 Base64 编码。

## 安装

将下面这行加入应用的 Gemfile：

```ruby
gem 'mcp_ui_server'
```

然后执行：

```bash
$ bundle install
```

或者自行安装：

```bash
$ gem install mcp_ui_server
```

实用示例参见[服务端 SDK 用法与示例](/zh/guide/server/ruby/usage-examples)页面。
