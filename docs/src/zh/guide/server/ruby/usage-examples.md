# mcp_ui_server 用法与示例

::: tip 关于本页
本页是英文原版 [原文](/guide/server/ruby/usage-examples) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

本页提供了使用 `mcp_ui_server` gem 的实用示例。

如需一个完整、可运行的服务端实现，演示如何在 MCP 工具中使用这些资源，参见 Ruby 服务端示例（`/examples/ruby-server-demo/server.rb`）。

## 基础设置

首先，把 `mcp_ui_server` 加入项目的 Gemfile 并运行 `bundle install`，确保它在你的项目中可用。

```ruby
require 'mcp_ui_server'
require 'json'

# 示例 1：直接 HTML，以文本形式传递
resource1 = McpUiServer.create_ui_resource(
  uri: 'ui://my-component/instance-1',
  content: { type: :raw_html, htmlString: '<p>Hello World</p>' },
  encoding: :text
)
puts "Resource 1: #{JSON.pretty_generate(resource1)}"
# 资源 1 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://my-component/instance-1",
#     "mimeType": "text/html;profile=mcp-app",
#     "text": "<p>Hello World</p>"
#   }
# }

# 示例 2：直接 HTML，以 Base64 blob 形式传递
resource2 = McpUiServer.create_ui_resource(
  uri: 'ui://my-component/instance-2',
  content: { type: :raw_html, htmlString: '<h1>Complex HTML</h1>' },
  encoding: :blob
)
puts "Resource 2 (blob will be Base64): #{JSON.pretty_generate(resource2)}"
# 资源 2 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://my-component/instance-2",
#     "mimeType": "text/html;profile=mcp-app",
#     "blob": "PGgxPkNvbXBsZXggSFRNTDwvaDE+"
#   }
# }

# 示例 3：外部 URL，文本编码
dashboard_url = 'https://my.analytics.com/dashboard/123'
resource3 = McpUiServer.create_ui_resource(
  uri: 'ui://analytics-dashboard/main',
  content: { type: :external_url, iframeUrl: dashboard_url },
  encoding: :text
)
puts "Resource 3: #{JSON.pretty_generate(resource3)}"
# 资源 3 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://analytics-dashboard/main",
#     "mimeType": "text/html;profile=mcp-app",
#     "text": "https://my.analytics.com/dashboard/123"
#   }
# }

# 示例 4：外部 URL，blob 编码（URL 经 Base64 编码）
chart_api_url = 'https://charts.example.com/api?type=pie&data=1,2,3'
resource4 = McpUiServer.create_ui_resource(
  uri: 'ui://live-chart/session-xyz',
  content: { type: :external_url, iframeUrl: chart_api_url },
  encoding: :blob
)
puts "Resource 4 (blob will be Base64 of URL): #{JSON.pretty_generate(resource4)}"
# 资源 4 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://live-chart/session-xyz",
#     "mimeType": "text/html;profile=mcp-app",
#     "blob": "aHR0cHM6Ly9jaGFydHMuZXhhbXBsZS5jb20vYXBpP3R5cGU9cGllJmRhdGE9MSwyLDM="
#   }
# }

# 随后这些资源对象会被放入 MCP 交互中某个 toolResult 的 'content' 数组里。
```

## 错误处理

当提供了非法的组合时，`create_ui_resource` 方法会抛出 `ArgumentError`。

```ruby
begin
  McpUiServer.create_ui_resource(
    uri: 'invalid://should-be-ui',
    content: { type: :external_url, iframeUrl: 'https://example.com' },
    encoding: :text
  )
rescue ArgumentError => e
  puts "Caught expected error: #{e.message}"
  # => Caught expected error: URI must start with 'ui://' for externalUrl content type.
end
```
