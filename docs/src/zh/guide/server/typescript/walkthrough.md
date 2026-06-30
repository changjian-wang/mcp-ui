# TypeScript 服务端教程

::: tip 关于本页
本页是英文原版 [原文](/guide/server/typescript/walkthrough) 的中文翻译，内容可能滞后于原文；如有出入，请以英文原版为准。
:::

本指南将一步步带你把 `@mcp-ui/server` 集成到一个使用 [Express.js](https://expressjs.com) 框架的现有 Node.js 服务端中。

完整的可运行示例参见 [`typescript-server-demo`](https://github.com/idosal/mcp-ui/tree/main/examples/typescript-server-demo)。

## 1. 搭建一个 Express 服务端

如果你还没有现成的服务端，可以先创建一个简单的。

首先，安装所需的依赖：

```bash
npm install express cors @types/express @types/cors
```

然后，创建一个基础的服务端文件（例如 `server.ts`）：

```typescript
import express from 'express';
import cors from 'cors';

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello, world!');
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
```

## 2. 安装 MCP 与 mcp-ui 依赖

接下来，把 Model Context Protocol SDK 和 `mcp-ui` 服务端包添加到你的项目中：

```bash
npm install @modelcontextprotocol/sdk @mcp-ui/server
```

`@modelcontextprotocol/sdk` 包提供了创建 MCP 服务端的核心功能，而 `@mcp-ui/server` 则包含专门用于创建 UI 资源的辅助方法。

## 3. 设置 MCP 服务端处理器

在 MCP 中，工具是客户端可以调用的函数。在本例中，我们将创建一个返回 `UIResource` 的工具。
现在，让我们创建一个 MCP 服务端实例，以及一个使用流式传输（streaming transport）来处理 MCP 请求的端点。这样可以支持更复杂的、有状态的交互。

修改你的 `server.ts` 文件，加入以下内容：

```typescript
import express from 'express';
import cors from 'cors';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { createUIResource } from '@mcp-ui/server';
import { randomUUID } from 'crypto';

const app = express();
const port = 3000;

app.use(cors({
  origin: '*',
  exposedHeaders: ['Mcp-Session-Id'],
  allowedHeaders: ['Content-Type', 'mcp-session-id'],
}));
app.use(express.json());

// 用于按 session ID 存储 transport 的映射表
const transports: { [sessionId: string]: StreamableHTTPServerTransport } = {};

// 处理客户端到服务端通信的 POST 请求。
app.post('/mcp', async (req, res) => {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  let transport: StreamableHTTPServerTransport;

  if (sessionId && transports[sessionId]) {
    // 会话已存在；复用现有的 transport。
    transport = transports[sessionId];
  } else if (!sessionId && isInitializeRequest(req.body)) {
    // 这是一个新的初始化请求。创建一个新的 transport。
    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (sid) => {
        transports[sid] = transport;
        console.log(`MCP Session initialized: ${sid}`);
      },
    });

    // 当会话关闭时，从映射表中清理该 transport。
    transport.onclose = () => {
      if (transport.sessionId) {
        console.log(`MCP Session closed: ${transport.sessionId}`);
        delete transports[transport.sessionId];
      }
    };
    
    // 为这个特定会话创建一个新的服务端实例。
    const server = new McpServer({
      name: "typescript-server-walkthrough",
      version: "1.0.0"
    });

    // 在新的服务端实例上注册我们的 MCP-UI 工具。
    server.registerTool('greet', {
      title: 'Greet',
      description: 'A simple tool that returns a UI resource.',
      inputSchema: {},
    }, async () => {
      // 创建要返回给客户端的 UI 资源（这是唯一与 MCP-UI 相关的部分）
      // 对于 externalUrl，SDK 会抓取页面 HTML 并注入一个 <base> 标签
      const uiResource = await createUIResource({
        uri: 'ui://greeting',
        content: { type: 'externalUrl', iframeUrl: 'https://example.com' },
        encoding: 'text',
      });

      return {
        content: [uiResource],
      };
    });
  
    // 将服务端实例连接到这个会话的 transport。
    await server.connect(transport);
  } else {
    return res.status(400).json({
      error: { message: 'Bad Request: No valid session ID provided' },
    });
  }

  // 使用该会话的 transport 处理客户端请求。
  await transport.handleRequest(req, res, req.body);
});

// 一个独立的、可复用的 GET 与 DELETE 请求处理器。
const handleSessionRequest = async (req: express.Request, res: express.Response) => {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  if (!sessionId || !transports[sessionId]) {
    return res.status(404).send('Session not found');
  }
  
  const transport = transports[sessionId];
  await transport.handleRequest(req, res);
};

// GET 处理服务端到客户端消息的长连接流。
app.get('/mcp', handleSessionRequest);

// DELETE 处理客户端发起的显式会话终止。
app.delete('/mcp', handleSessionRequest);

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
  console.log(`MCP endpoint available at http://localhost:${port}/mcp`);
});
```

## 4. 运行与测试

现在你可以运行你的服务端了：

```bash
npx ts-node server.ts
```

要测试你的新端点，可以使用 [`ui-inspector`](https://github.com/idosal/ui-inspector)：

1. 前往 [ui-inspector 仓库](https://github.com/idosal/ui-inspector/) 并在本地运行。
2. 在浏览器中打开本地客户端（通常是 `http://localhost:6274`）
3. 把传输类型（Transport Type）改为 “Streamable HTTP”。
4. 输入你服务端的 MCP 端点 URL：`http://localhost:3000/mcp`。
5. 点击 “Connect”。

inspector 会显示 “Greet” 工具。当你调用它时，UI 资源会渲染在 inspector 的 Tool Results 中。

至此，你已成功将 `mcp-ui` 集成到你的 TypeScript 服务端！现在你可以创建更复杂的工具，返回不同类型的 UI 资源。
