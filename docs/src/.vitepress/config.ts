import { defineConfig } from 'vitepress';
import { withMermaid } from 'vitepress-plugin-mermaid';

export default withMermaid(
  defineConfig({
    lang: 'en-US',
    title: 'MCP-UI',
    description: 'Interactive UI for MCP - Build rich, dynamic interfaces with MCP-UI',
    base: '/',
    cleanUrls: true,

    locales: {
      root: {
        label: 'English',
        lang: 'en-US',
      },
      zh: {
        label: '简体中文',
        lang: 'zh-Hans',
        link: '/zh/',
        themeConfig: {
          nav: [
            { text: '首页', link: '/zh/' },
            { text: '指南', link: '/zh/guide/introduction' },
            { text: '团队', link: '/zh/team' },
            {
              text: '示例',
              items: [
                { text: 'UI Inspector', link: 'https://github.com/idosal/ui-inspector' },
                {
                  text: '服务端示例',
                  items: [
                    { text: 'TypeScript', link: '/zh/guide/server/typescript/usage-examples' },
                    { text: 'Ruby', link: '/zh/guide/server/ruby/usage-examples' },
                    { text: 'Python', link: '/zh/guide/server/python/usage-examples' },
                  ],
                },
                {
                  text: '客户端示例',
                  items: [{ text: '概览', link: '/zh/guide/client/overview' }],
                },
              ],
            },
            {
              text: '包',
              items: [
                { text: '@mcp-ui/client', link: 'https://www.npmjs.com/package/@mcp-ui/client' },
                { text: '@mcp-ui/server', link: 'https://www.npmjs.com/package/@mcp-ui/server' },
                { text: 'mcp_ui_server Gem', link: 'https://rubygems.org/gems/mcp_ui_server' },
                { text: 'mcp-ui-server (PyPI)', link: 'https://pypi.org/project/mcp-ui-server/' },
              ],
            },
          ],
          sidebar: {
            '/zh/guide/': [
              {
                text: '开始',
                items: [
                  { text: '介绍', link: '/zh/guide/introduction' },
                  { text: '安装', link: '/zh/guide/getting-started' },
                  { text: '核心概念', link: '/zh/guide/protocol-details' },
                  { text: '可嵌入 UI', link: '/zh/guide/embeddable-ui' },
                  { text: '受支持的宿主', link: '/zh/guide/supported-hosts' },
                ],
              },
              {
                text: '协议集成',
                collapsed: false,
                items: [
                  { text: 'MCP Apps', link: '/zh/guide/mcp-apps' },
                  { text: 'Apps SDK（ChatGPT）', link: '/zh/guide/apps-sdk' },
                ],
              },
              {
                text: '服务端 SDK',
                collapsed: false,
                items: [
                  {
                    text: 'TypeScript',
                    collapsed: false,
                    items: [
                      { text: '概览', link: '/zh/guide/server/typescript/overview' },
                      { text: '教程', link: '/zh/guide/server/typescript/walkthrough' },
                      { text: '用法与示例', link: '/zh/guide/server/typescript/usage-examples' },
                    ],
                  },
                  {
                    text: 'Ruby',
                    collapsed: false,
                    items: [
                      { text: '概览', link: '/zh/guide/server/ruby/overview' },
                      { text: '教程', link: '/zh/guide/server/ruby/walkthrough' },
                      { text: '用法与示例', link: '/zh/guide/server/ruby/usage-examples' },
                    ],
                  },
                  {
                    text: 'Python',
                    collapsed: false,
                    items: [
                      { text: '概览', link: '/zh/guide/server/python/overview' },
                      { text: '教程', link: '/zh/guide/server/python/walkthrough' },
                      { text: '用法与示例', link: '/zh/guide/server/python/usage-examples' },
                    ],
                  },
                ],
              },
              {
                text: '客户端 SDK',
                collapsed: false,
                items: [
                  { text: '概览', link: '/zh/guide/client/overview' },
                  { text: '教程', link: '/zh/guide/client/walkthrough' },
                  { text: 'AppRenderer', link: '/zh/guide/client/app-renderer' },
                ],
              },
            ],
          },
          docFooter: { prev: '上一页', next: '下一页' },
          outline: { level: [2, 3], label: '本页目录' },
          darkModeSwitchLabel: '外观',
          lightModeSwitchTitle: '切换到浅色主题',
          darkModeSwitchTitle: '切换到深色主题',
          sidebarMenuLabel: '菜单',
          returnToTopLabel: '返回顶部',
          langMenuLabel: '切换语言',
        },
      },
    },

    head: [
      ['meta', { name: 'theme-color', content: '#3c82f6' }],
      ['meta', { name: 'og:type', content: 'website' }],
      ['meta', { name: 'og:locale', content: 'en' }],
      [
        'meta',
        {
          name: 'og:title',
          content: 'MCP-UI | Interactive UI for MCP',
        },
      ],
      ['meta', { name: 'og:site_name', content: 'MCP-UI' }],
      ['meta', { name: 'og:image', content: 'https://mcpui.dev/og-image.png' }],
      ['meta', { name: 'og:url', content: 'https://mcpui.dev/' }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:site', content: '@idosal1' }],
      ['meta', { name: 'twitter:url', content: 'https://mcpui.dev/' }],
      ['meta', { name: 'twitter:domain', content: 'mcpui.dev' }],
      ['meta', { name: 'twitter:image', content: 'https://mcpui.dev/og-image.png' }],
      [
        'meta',
        {
          name: 'twitter:description',
          content: 'Interactive UI for MCP - Build rich, dynamic interfaces with MCP-UI',
        },
      ],
      ['link', { rel: 'icon', type: 'image/png', href: '/logo.png' }],
      ['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }],
      [
        'style',
        {},
        `.VPNavBar .VPNavBarSocialLinks a[href*="npmjs.com/package/@mcp-ui/server"] { border-left: 1px solid var(--vp-c-divider); margin-left: 8px; padding-left: 12px; }`,
      ],
    ],

    vite: {
      plugins: [],
      optimizeDeps: {
        include: ['vue', '@vue/shared', 'dayjs', 'mermaid'],
      },
    },

    themeConfig: {
      logo: {
        light: '/logo-black.png',
        dark: '/logo.png',
        alt: 'MCP-UI Logo',
      },

      nav: [
        { text: 'Home', link: '/' },
        { text: 'Guide', link: '/guide/introduction' },
        { text: 'Team', link: '/team' },
        {
          text: 'Examples',
          items: [
            {
              text: 'UI Inspector',
              link: 'https://github.com/idosal/ui-inspector',
            },
            {
              text: 'Server Examples',
              items: [
                {
                  text: 'TypeScript',
                  link: '/guide/server/typescript/usage-examples',
                },
                { text: 'Ruby', link: '/guide/server/ruby/usage-examples' },
                { text: 'Python', link: '/guide/server/python/usage-examples' },
              ],
            },
            {
              text: 'Client Examples',
              items: [
                { text: 'Overview', link: '/guide/client/overview' },
              ],
            },
          ],
        },
        {
          text: 'Packages',
          items: [
            {
              text: '@mcp-ui/client',
              link: 'https://www.npmjs.com/package/@mcp-ui/client',
            },
            {
              text: '@mcp-ui/server',
              link: 'https://www.npmjs.com/package/@mcp-ui/server',
            },
            {
              text: 'mcp_ui_server Gem',
              link: 'https://rubygems.org/gems/mcp_ui_server',
            },
            {
              text: 'mcp-ui-server (PyPI)',
              link: 'https://pypi.org/project/mcp-ui-server/',
            },
          ],
        },
      ],

      sidebar: {
        '/guide/': [
          {
            text: 'Getting Started',
            items: [
              { text: 'Introduction', link: '/guide/introduction' },
              { text: 'Installation', link: '/guide/getting-started' },
              { text: 'Core Concepts', link: '/guide/protocol-details' },
              { text: 'Embeddable UI', link: '/guide/embeddable-ui' },
              { text: 'Supported Hosts', link: '/guide/supported-hosts' },
            ],
          },
          {
            text: 'Protocol Integrations',
            collapsed: false,
            items: [
              { text: 'MCP Apps', link: '/guide/mcp-apps' },
              { text: 'Apps SDK (ChatGPT)', link: '/guide/apps-sdk' },
            ],
          },
          {
            text: 'Server SDKs',
            collapsed: false,
            items: [
              {
                text: 'TypeScript',
                collapsed: false,
                items: [
                  {
                    text: 'Overview',
                    link: '/guide/server/typescript/overview',
                  },
                  {
                    text: 'Walkthrough',
                    link: '/guide/server/typescript/walkthrough',
                  },
                  {
                    text: 'Usage & Examples',
                    link: '/guide/server/typescript/usage-examples',
                  },
                ],
              },
              {
                text: 'Ruby',
                collapsed: false,
                items: [
                  { text: 'Overview', link: '/guide/server/ruby/overview' },
                  {
                    text: 'Walkthrough',
                    link: '/guide/server/ruby/walkthrough',
                  },
                  {
                    text: 'Usage & Examples',
                    link: '/guide/server/ruby/usage-examples',
                  },
                ],
              },
              {
                text: 'Python',
                collapsed: false,
                items: [
                  { text: 'Overview', link: '/guide/server/python/overview' },
                  { text: 'Walkthrough', link: '/guide/server/python/walkthrough' },
                  { text: 'Usage & Examples', link: '/guide/server/python/usage-examples' },
                ],
              },
            ],
          },
          {
            text: 'Client SDK',
            collapsed: false,
            items: [
              { text: 'Overview', link: '/guide/client/overview' },
              { text: 'Walkthrough', link: '/guide/client/walkthrough' },
              {
                text: 'AppRenderer',
                link: '/guide/client/app-renderer',
              },
            ],
          },
        ],
      },

      editLink: {
        pattern: 'https://github.com/idosal/mcp-ui/edit/main/docs/src/:path',
        text: 'Edit this page on GitHub',
      },

      search: {
        provider: 'local',
        options: {
          locales: {
            root: {
              translations: {
                button: {
                  buttonText: 'Search',
                  buttonAriaLabel: 'Search',
                },
                modal: {
                  displayDetails: 'Display detailed list',
                  resetButtonTitle: 'Reset search',
                  backButtonTitle: 'Close search',
                  noResultsText: 'No results for',
                  footer: {
                    selectText: 'to select',
                    navigateText: 'to navigate',
                    closeText: 'to close',
                  },
                },
              },
            },
          },
        },
      },

      socialLinks: [
        { icon: 'github', link: 'https://github.com/idosal/mcp-ui' },
        { icon: 'discord', link: 'https://discord.gg/CEAG4KW7ZH' },
        {
          icon: 'npm',
          link: 'https://www.npmjs.com/package/@mcp-ui/server',
        },
        {
          icon: {
            svg: '<svg viewBox="0 0 256 293" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMinYMin meet"><g fill="currentColor"><path d="M76.748 97.434l-.163-.163-36.11 36.11 87.674 87.512 36.11-35.948 51.564-51.563-36.11-36.11v-.164H76.584l.163.326z"/><path d="M127.823.976L.135 74.173v146.395l127.688 73.197 127.689-73.197V74.173L127.823.976zm103.29 205.603l-103.29 59.534-103.29-59.534V87.837l103.29-59.534 103.29 59.534v118.742z"/></g></svg>',
          },
          link: 'https://rubygems.org/gems/mcp_ui_server',
        },
        {
          icon: 'pypi',
          link: 'https://pypi.org/project/mcp-ui-server/',
        },
      ],

      footer: {
        message:
          'Released under the <a href="https://github.com/idosal/mcp-ui/blob/main/LICENSE">Apache 2.0 License</a>.',
        copyright: 'Copyright © 2025-present <a href="https://github.com/idosal">Ido Salomon</a>',
      },

      lastUpdated: {
        text: 'Last updated',
        formatOptions: {
          dateStyle: 'short',
          timeStyle: 'medium',
        },
      },

      outline: {
        level: [2, 3],
        label: 'On this page',
      },

      docFooter: {
        prev: 'Previous page',
        next: 'Next page',
      },

      darkModeSwitchLabel: 'Appearance',
      lightModeSwitchTitle: 'Switch to light theme',
      darkModeSwitchTitle: 'Switch to dark theme',
      sidebarMenuLabel: 'Menu',
      returnToTopLabel: 'Return to top',
      langMenuLabel: 'Change language',

      externalLinkIcon: true,
    },

    markdown: {
      theme: {
        light: 'github-light',
        dark: 'github-dark',
      },
      lineNumbers: true,
      config: (md) => {
        // Add any markdown-it plugins here
      },
    },

    sitemap: {
      hostname: 'https://mcpui.dev',
    },

    // Mermaid configuration
    mermaid: {
      // Refer to https://mermaid.js.org/config/setup/modules/mermaidAPI.html#mermaidapi-configuration-defaults for options
      theme: 'default',
    },
    // Optional plugin configuration
    mermaidPlugin: {
      class: 'mermaid', // Set additional CSS classes for parent container
    },
  }),
);
