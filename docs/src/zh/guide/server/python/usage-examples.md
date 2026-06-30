# mcp-ui-server 用法与示例

::: tip 关于本页
本页是英文原版 [原文](/guide/server/python/usage-examples) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

本页提供使用 `mcp-ui-server` 包的实用示例。

如需完整示例，请参阅 [`python-server-demo`](https://github.com/idosal/mcp-ui/tree/main/examples/python-server-demo)。

## 基本配置

首先，确保你的项目中已安装 `mcp-ui-server`：

```bash
pip install mcp-ui-server
```

或使用 uv：

```bash
uv add mcp-ui-server
```

## 基本用法

核心函数是 `create_ui_resource`。

```python
from mcp_ui_server import create_ui_resource

# 示例 1：直接 HTML，以 text 形式传递
resource1 = create_ui_resource({
    "uri": "ui://my-component/instance-1",
    "content": {
        "type": "rawHtml", 
        "htmlString": "<p>Hello World</p>"
    },
    "encoding": "text"
})

print("Resource 1:", resource1.model_dump_json(indent=2))
# Resource 1 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://my-component/instance-1",
#     "mimeType": "text/html;profile=mcp-app",
#     "text": "<p>Hello World</p>"
#   }
# }

# 示例 2：直接 HTML，以 Base64 blob 形式传递
resource2 = create_ui_resource({
    "uri": "ui://my-component/instance-2",
    "content": {
        "type": "rawHtml", 
        "htmlString": "<h1>Complex HTML</h1>"
    },
    "encoding": "blob"
})

print("Resource 2 (blob will be Base64):", resource2.model_dump_json(indent=2))
# Resource 2 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://my-component/instance-2",
#     "mimeType": "text/html;profile=mcp-app",
#     "blob": "PGgxPkNvbXBsZXggSFRNTDwvaDE+"
#   }
# }

# 示例 3：外部 URL，text 编码
dashboard_url = "https://my.analytics.com/dashboard/123"
resource3 = create_ui_resource({
    "uri": "ui://analytics-dashboard/main",
    "content": {
        "type": "externalUrl", 
        "iframeUrl": dashboard_url
    },
    "encoding": "text"
})

print("Resource 3:", resource3.model_dump_json(indent=2))
# Resource 3 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://analytics-dashboard/main",
#     "mimeType": "text/html;profile=mcp-app",
#     "text": "https://my.analytics.com/dashboard/123"
#   }
# }

# 示例 4：外部 URL，blob 编码（URL 会被 Base64 编码）
chart_api_url = "https://charts.example.com/api?type=pie&data=1,2,3"
resource4 = create_ui_resource({
    "uri": "ui://live-chart/session-xyz",
    "content": {
        "type": "externalUrl", 
        "iframeUrl": chart_api_url
    },
    "encoding": "blob"
})

print("Resource 4 (blob will be Base64 of URL):", resource4.model_dump_json(indent=2))
# Resource 4 的输出：
# {
#   "type": "resource",
#   "resource": {
#     "uri": "ui://live-chart/session-xyz",
#     "mimeType": "text/html;profile=mcp-app",
#     "blob": "aHR0cHM6Ly9jaGFydHMuZXhhbXBsZS5jb20vYXBpP3R5cGU9cGllJmRhdGE9MSwyLDM="
#   }
# }

# 随后，这些资源对象会被放入 MCP 交互中某个
# toolResult 的 'content' 数组里。
```

## 与 FastMCP 配合使用

下面演示如何在 FastMCP 框架中使用 `create_ui_resource`：

```python
import argparse
from mcp.server.fastmcp import FastMCP
from mcp_ui_server import create_ui_resource
from mcp_ui_server.core import UIResource

# 创建 FastMCP 实例
mcp = FastMCP("my-server")

@mcp.tool()
def show_dashboard() -> list[UIResource]:
    """Display an analytics dashboard."""
    ui_resource = create_ui_resource({
        "uri": "ui://dashboard/analytics",
        "content": {
            "type": "externalUrl",
            "iframeUrl": "https://my.analytics.com/dashboard"
        },
        "encoding": "text"
    })
    return [ui_resource]

@mcp.tool()
def show_welcome() -> list[UIResource]:
    """Display a welcome message."""
    ui_resource = create_ui_resource({
        "uri": "ui://welcome/main",
        "content": {
            "type": "rawHtml",
            "htmlString": "<h1>Welcome to My MCP Server!</h1><p>How can I help you today?</p>"
        },
        "encoding": "text"
    })
    return [ui_resource]

if __name__ == "__main__":
    mcp.run()
```

## 错误处理

如果提供了无效的组合，`create_ui_resource` 函数会抛出异常，例如：

- 任意内容类型的 URI 未以 `ui://` 开头
- 指定了无效的内容类型

```python
from mcp_ui_server.exceptions import InvalidURIError

try:
    create_ui_resource({
        "uri": "invalid://should-be-ui",
        "content": {
            "type": "externalUrl", 
            "iframeUrl": "https://example.com"
        },
        "encoding": "text"
    })
except InvalidURIError as e:
    print(f"Caught expected error: {e}")
    # URI must start with 'ui://' but got: invalid://should-be-ui
```
