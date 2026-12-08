# cindy-longbridge（长桥 OpenAPI 第三方客户端 / Unofficial Longbridge Client）

> **非官方声明**：本项目为**非官方第三方开源集成**，基于长桥公开 OpenAPI 构建，非长桥官方出品，与长桥无隶属关系。

长桥 OpenAPI 第三方 Cindy 插件源码仓（插件 ID：`longbridge`，v1.2.1），采用**读写三层权限隔离**架构。

## 目录结构

- `src/longbridge-service.js`：核心业务逻辑（13 个只读方法 + 3 个隔离交易写方法）、参数校验、响应序列化、错误分类与密钥脱敏
- `src/worker-entry.js`：Cindy JSON-RPC 2.0 stdio Node Worker 入口
- `scripts/build.js`：使用 `esbuild` 打包 `plugin/node/worker.cjs` 并复制原生 `.node` 绑定
- `plugin/`：Cindy 插件包源码目录（可直接用于 `ghost_forge_pack` / `ghost_forge_install`）
  - `ghost.json`：v3 清单（`id: "longbridge"`，12 个只读工具 + 3 个 `approval: "each-call"` 写工具、`node.secretBindings` 方法级隔离、`setup.requires`、`assets/icon.png`）
  - `main.js`：Cindy 沙箱逻辑层
  - `settings.html` / `settings.js`：只读凭证、独立交易写凭证、交易总开关（默认关闭）与偏好设置页
  - `locales/en.json` / `locales/zh-CN.json`：中英文清单本地化
  - `manual/usage/MANUAL.md`：Agent 渐进式使用手册
- `tests/`：自动化单元测试（读写隔离、凭证不回退、开关拦截、全工具 mock 与 stdio Worker 端到端测试）

## 开发与测试

```bash
npm install
npm run build
npm test
```
