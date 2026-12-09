# Issue #177 后续修复 Spec：兼容小版本模型，设置页保持简单

## 问题

[Issue #177 最新评论](https://github.com/tover0314-w/opentypeless/issues/177#issuecomment-7523314100)指出：`gpt-6.1-terra` / `gpt-6.2-sol` 没有被识别为 GPT-6，导致发送不支持的 `temperature`，并沿用较短超时。旧识别规则也会把 `gpt-50` 误当作 GPT-5。

这是请求兼容性问题，不需要在设置页增加一套停用、推荐和迁移操作。

## 最终修复范围

### 请求兼容性（保留）

1. 共用模型族识别支持数字小版本及非空连字符后缀，识别时忽略大小写和首尾空白，但不改写用户模型 ID。
2. 不误匹配 `gpt-60`、`gpt-50`、供应商前缀和畸形版本。
3. OpenAI 官方直连 GPT-6（含小版本）的流式和非流式请求使用 `max_completion_tokens`、省略采样参数、60 秒超时，不额外注入 reasoning 参数。
4. 修正 GPT-5/o1/o3/o4 的同类识别边界。代理、Anthropic/GLM 等既有协议不变。
5. AI Polish、Ask、模型探测及连接测试继续共用协议；各入口预算不变，不增加自动 API 请求。

### UI（按用户最终要求完全移除迁移功能）

1. 模型设置页不显示停用日期、替代型号推荐、切换按钮、迁移说明或迁移失败提示；不是把卡片缩小，而是删除整块功能。
2. 保留现有模型输入、列表刷新、连接测试和高级设置，不重排其他页面。
3. 不自动切换模型，不改动用户已选模型、API 地址或密钥。
4. 清理迁移专用状态、处理函数、停用表、十语言文案和专属测试，避免留下死代码。
5. 保留共享自动保存队列，将其并发/失败回滚测试改为与推荐型号无关的通用测试。

## 验收要求

- 旧型号、小版本新型号和自定义地址均不出现迁移提示；打开设置不改配置、不触发收费请求。
- 原有模型设置交互测试继续通过。
- 协议测试覆盖流式/非流式、小版本、畸形名称、代理及 Ask 任务预算。
- 前端全量测试、构建、lint、格式检查通过；已有 warning 单独记录。

## 修改文件

- `src-tauri/src/llm/protocol.rs`：模型族识别与协议回归测试。
- `src-tauri/src/commands/ask.rs`：Ask 任务预算回归测试。
- `src/components/Settings/LlmPane.tsx`：删除整套迁移 UI 和逻辑。
- `src/components/Settings/__tests__/LlmPane.test.tsx`：覆盖无提醒、不自动切换的行为。
- `src/hooks/__tests__/settingsAutosaveExit.test.tsx`：通用条件保存及并发回滚覆盖。
- `src/i18n/locales/*.json`：删除十语言迁移专用文案。
- 删除 `src/lib/openaiModelMigration.ts` 及专属测试。

## 验证记录

2026-12-09，本次移除 UI 后：

- 针对性测试：2 个文件、141 项全部通过。
- 前端全量：`NODE_OPTIONS=--no-experimental-webstorage npm test`，238 个文件、3773 项全部通过。测试数量较前版减少是因为删除了迁移专属测试；共享保存队列的回归覆盖保留。
- `npm run build`、修改文件的 Prettier 检查和 `git diff --check` 通过。
- `npm run lint`：0 errors，2 条未改动文件中的已有 warning（`GuidedPracticeFlow.tsx:133` 的 effect 依赖、`desktop-ui-review.tsx:20` 的 Fast Refresh 导出）。
- 源码检索确认生产代码不再引用迁移库及迁移文案；UI 删除后的行为由组件测试验证，本次未重新进行浏览器截图验收。
- 加入 #178 加固前重新运行 `cargo test --locked --offline`：1901 项单元测试、405 项集成测试通过，共 2306 项通过、0 项失败、2 项忽略；`cargo fmt --all -- --check` 和 `cargo clippy --locked --offline --all-targets -- -D warnings` 通过。集成测试数以实际日志重新汇总，修正前轮记录中的 504。
- 逐项检查 AI Polish、Ask、模型探测和延迟测试的请求构造及超时调用，均使用共享协议；未发现绕过新识别规则的同类入口，不增加无证据的改动。

加入 #178 回调加固后，2026-12-09 再次全量验证：1911 项单元测试、405 项集成测试通过，共 2316 项通过、0 项失败、2 项忽略；Rust Clippy 和格式检查再次通过。Windows 隔离模块检查与完整应用检查的边界见 [#178 Spec](2026-12-09-issue-178-native-callback-hardening-spec.md)。

## 未执行事项

- 未调用付费 OpenAI API，未进行 Windows 实机验证；外部评论的 API 结果不算本项目实测。
- CI 通过后将此修复随 `v1.1.97` 的 macOS/Linux 预发布交付；不更新稳定版、不移动旧 tag、不追加 issue 评论。已有 `v1.1.96` 不包含本轮修复。
- 历史 Windows 发布缺包的签名 secret 问题仍属于 CI 环境，不绕过签名验证。
