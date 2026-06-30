# Ruby 服务端教程

::: tip 关于本页
本页是英文原版 [原文](/guide/server/ruby/walkthrough) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

本指南将一步步带你使用 Ruby 内置的 WEBrick 库创建一个最简的 MCP UI 服务端。

完整的可运行示例参见 [`ruby-server-demo`](https://github.com/idosal/mcp-ui/tree/main/examples/ruby-server-demo)。

## 1. 项目设置

首先，设置你的项目目录和依赖。

创建一个包含所需 gem 的 `Gemfile`：

```ruby
source "https://rubygems.org"

gem "mcp", git: "https://github.com/modelcontextprotocol/ruby-sdk"
gem "mcp_ui_server"
```

`mcp` gem 是核心的 Model Context Protocol SDK，而 `mcp_ui_server` 提供了用于创建 UI 资源的辅助方法。

安装依赖：

```sh
bundle install
```

创建一个空的 `server.rb` 文件。我们将在后续步骤中往里添加代码。

```sh
touch server.rb
```

## 2. 创建一个 MCP 工具

在 MCP 中，“工具”是一个可被客户端调用的类。在本例中，我们将创建一个返回包含外部 URL 的 `UIResource` 的工具。

将以下内容添加到你的 `server.rb` 中：

```ruby
require 'mcp'
require 'mcp_ui_server'
require 'webrick'
require 'json'

class ExternalUrlTool < MCP::Tool
  description 'A simple tool that returns an external URL resource'
  input_schema(
    type: 'object',
    properties: {}
  )

  def self.call(server_context:)
    ui_resource_object = McpUiServer.create_ui_resource(
      uri: 'ui://my-external-site',
      content: { type: :external_url, iframeUrl: 'https://example.com' },
      encoding: :text
    )

    MCP::Tool::Response.new([ui_resource_object])
  end
end
```

`require 'mcp_ui_server'` 这一行导入了 mcp-ui 库。`ExternalUrlTool` 是一个标准的 MCP `Tool`，但它使用 `McpUiServer.create_ui_resource` 返回一个 `UIResource`，这正是与 `mcp-ui` 的主要集成点。接下来的章节将介绍如何搭建一个标准的 MCP 服务端，并通过 HTTP 暴露它。

## 3. 设置 MCP 服务端

接下来，实例化 MCP 服务端，并将工具注册到它上面。

将以下内容添加到 `server.rb`：

```ruby
# --- MCP 服务端设置 ---
mcp_server = MCP::Server.new(tools: [ExternalUrlTool])
```

## 4. 设置 HTTP 服务端

我们将使用 WEBrick 创建一个简单的 HTTP 服务端来处理 MCP 请求。

将以下内容添加到 `server.rb`，以创建一个监听 8081 端口、并在 `/mcp` 端点处理请求的 HTTP 服务端：

```ruby
# --- WEBrick HTTP 服务端设置 ---
http_server = WEBrick::HTTPServer.new(Port: 8081)

# 创建一个 servlet 来处理对 /mcp 的请求
class MCPServlet < WEBrick::HTTPServlet::AbstractServlet
  def initialize(server, mcp_instance)
    super(server)
    @mcp = mcp_instance
  end

  # 处理 CORS 预检请求
  def do_OPTIONS(_request, response)
    response.status = 200
    response['Access-Control-Allow-Origin'] = '*'
    response['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    response['Access-Control-Allow-Headers'] = 'Content-Type, Accept'
  end

  def do_POST(request, response)
    response['Access-control-Allow-Origin'] = '*'
    response.status = 200
    response['Content-Type'] = 'application/json'
    response.body = @mcp.handle_json(request.body)
  end
end

# 将 servlet 挂载到 /mcp 端点
http_server.mount('/mcp', MCPServlet, mcp_server)
```

`MCPServlet` 处理传入的 `POST` 请求，将它们传给 MCP 服务端实例，并返回 JSON 响应。它还处理 CORS `OPTIONS` 请求，以允许与 Web 客户端进行跨源通信。

## 5. 运行与测试

最后，加入启动服务器的代码。

```ruby
# 启动服务器并处理关闭
trap('INT') { http_server.shutdown }
puts 'MCP server running on http://localhost:8081/mcp'
http_server.start
```

你的 `server.rb` 现在已经完成。你可以用以下命令运行它：

```sh
ruby server.rb
```

服务端将在 `http://localhost:8081/mcp` 上可用。

要测试你的新端点，可以使用 [`ui-inspector`](https://github.com/idosal/ui-inspector)：

1. 前往 [ui-inspector 仓库](https://github.com/idosal/ui-inspector/) 并在本地运行。
2. 在浏览器中打开本地客户端（通常是 `http://localhost:6274`）
3. 把传输类型（Transport Type）改为 “Streamable HTTP”。
4. 输入你服务端的 MCP 端点 URL：`http://localhost:8081/mcp`。
5. 点击 “Connect”。

inspector 会显示对应不同内容类型的工具。当你调用它们时，UI 资源会渲染在 inspector 的 Tool Results 中。

至此，你已成功将 `mcp-ui` 集成到你的 Ruby 服务端！现在你可以创建更复杂的工具，返回不同类型的 UI 资源。
