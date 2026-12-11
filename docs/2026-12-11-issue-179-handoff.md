# OpenTypeless 交接：Issue #179 空闲胶囊轮询

更新日期：2026-12-11（Asia/Shanghai）。本文件衔接原 Codex 会话的修复请求和随后未完成的 handoff 请求。

## 发布准备（2026-12-11）

用户已授权使用 `toverwu-qaq` 执行 CI/CD，再使用 `tover0314-w` 发布新 Release。版本已统一准备为 `1.1.98`。Windows 沿用原会话用户“先不要签名”的决定，使用流水线现有的 `unsigned` 模式，保留更新签名和完整产物校验。发布说明见 [`2026-12-11-release-v1.1.98-notes.md`](2026-12-11-release-v1.1.98-notes.md)。以下修复记录保留当时的验证状态；远端 CI/CD 和最终发布结果需以实际流水线及 Release 为准。

## 交接后的本地修复（2026-12-11）

用户随后授权继续修复并运行测试。本地代码现已实现，尚未提交、合并 PR 或发布：

- 沿用 PR #180 的核心方案：纯空闲无提示时仅设置点击穿透和默认光标，停止坐标查询；原生窗口尚未就绪或操作失败时重试，接受后停止。
- 录音、错误或提示出现时恢复检测；翻译菜单打开时仍保持整窗可交互。
- 增加异步取消保护，避免已卸载 effect 的失败回调再设置光标。组件、样式、布局和文案没有修改。
- 新增 10 项 hook 回归测试，覆盖自动隐藏开关、原生拒绝/异常后的重试、更新/ready 提示、录音及错误状态切换、菜单和卸载。修复前定向运行共 9 项失败，其中纯空闲 5 秒发生 51 次坐标查询；修复后空闲坐标查询为 0，无残留轮询定时器。这些是 mock 下的自动化结果。

实际验证结果：

- 胶囊 hook、流程、更新提示及取消/撤销提示定向测试：4 个文件、126 项通过。
- 前端全量：238 个文件、3,783 项通过。运行环境 Node `v26.14.0`，使用 `NODE_OPTIONS=--no-experimental-webstorage`。
- `npm run build`、改动文件的 Prettier 检查和 `git diff --check` 通过。
- `npm run lint`：0 errors，2 条未修改文件中的既有 warning（`GuidedPracticeFlow.tsx:133`、`desktop-ui-review.tsx:20`）。构建仍提示原有的 Tauri window 静态/动态混合导入及较大 chunk。
- 尚未运行安装包的 macOS 交互/日志量实测，也未验证 Windows/Linux 原生窗口行为；不声称已独立复现报告者的日志降幅。本轮没有 Rust 改动，未重跑 Rust 测试。

以下保留修复开始前的交接快照；修复及测试进度以上述记录为准。

## 修复前交接快照

下一项工作是修复并验证 [Issue #179](https://github.com/tover0314-w/opentypeless/issues/179)：macOS 上胶囊空闲时仍持续查询光标，造成大量 WebKit 系统日志。

**上一轮多次表示开始修复，但没有留下 #179 的代码或测试修改。不能把进度说明当作修复完成。** 初次交接仅补文档；随后完成的代码和测试见上节。

2026-12-11 交接时实际核对：

- 本地分支：`codex/fix-openai-versioned-models`。
- HEAD：`940090ee5a7ae8c85f508536b6ec6937866fc882`，版本 `1.1.97`。
- 写入本文前工作区干净；`useCapsuleClickThrough.ts` 仍是持续轮询的旧实现。
- #179 仍开放；已有贡献者 [PR #180](https://github.com/tover0314-w/opentypeless/pull/180)，仍开放、未合并。
- PR 当前 head：`6fdc79c21617bdf997d5519ee680d5ac15363800`，来自 `Edric-cui/opentypeless` 的 `fix/idle-capsule-log-flood`，base 为上述 `940090e`。

## 用户已经明确的约束

- 不改 UI 样式、布局、文案或原有操作，不增加提示卡、迁移按钮和推荐内容。
- 保留录音完成/取消按钮的点击和手型光标、装饰性空闲条的点击穿透，以及翻译菜单点外部关闭。
- 原会话已经授权本地修复 #179；后来要求先交接。当前交接不包含提交、推送、合并 PR 或发版。
- 如果后续继续发布，原会话约定 CI/CD 使用 `toverwu-qaq`，公开 Release 和 issue 回复使用 `tover0314-w`。这是历史约定，执行前仍要检查实际账号和目标。

## 已确认的代码问题

入口为 [`src/hooks/useCapsuleClickThrough.ts`](../src/hooks/useCapsuleClickThrough.ts)。除翻译菜单打开路径外，每次 tick 都会调用：

```ts
cursorPosition()
win.outerPosition()
win.scaleFactor()
```

随后通过 `setTimeout(tick, 100)` 持续执行。`idle` 当前只用于命中装饰条后决定点击穿透，**没有阻止空闲时的三个坐标 IPC**。胶囊自动隐藏也没有让这个 hook 停止。

报告者给出的数据是：安装版 v1.1.95 约 23,837 行日志/分钟；基于 `940090e` 的独立调试构建，修复前 6,998 行/分钟，应用 hook 修复后 51 行/分钟。这些是报告者的测量，本次没有独立复测。

Issue 还报告 CSP 缺少 IPC 协议导致 postMessage 回退。PR #180 有意将 CSP 留作单独工作；单改 CSP 也未消除日志量问题。本轮优先处理轮询，不据此扩大所有窗口的 IPC 配置改动。

## 已有 PR 与后续实现

先复核并尽量复用 PR #180，避免重复编写相同修复。其方案仅改 hook 和对应测试：

1. 通过 `useCapsuleAlertStore` 订阅是否有提示；非空闲或有提示时保留现有命中检测。
2. 纯空闲、无提示时设置点击穿透和默认光标，原生端确认成功后停止调度，不再查坐标。
3. 原生端拒绝或尚未就绪时保留重试；录音开始、提示出现等状态变化后恢复需要的检测。
4. 翻译菜单打开时保持整窗可交互，不让空闲分支覆盖该路径。

PR 作者称新增 3 项测试能在旧实现上失败，并报告前端 3,776 项通过、构建及静态检查通过。这属于作者提供的验证，不是本次本地验证。PR 中也明确尚未手动验证真实听写按钮、空闲更新提示的点击。

本地复核要补足这些条件：

- 原生 `set_capsule_click_through` 返回 `false` 或抛错时继续重试；成功后停止。Linux GTK 窗口尚未 realized 时确实会返回 `false`，见 [`src-tauri/src/commands/misc.rs`](../src-tauri/src/commands/misc.rs)。
- effect 切换、卸载和异步调用交错时，旧任务不能继续启动定时器或覆盖新状态。
- 空闲 → 录音 → 空闲、提示出现 → 提示关闭均正确启动和停止；有错误时保留必要交互。
- `update_available`、`ready` 等现有提示及其关闭按钮保持可点击；提示队列切换不残留轮询。
- 翻译菜单点外部关闭、按钮图标上的手型光标、透明区域和空闲条点击穿透保持原行为。

以上是待验证条件，不表示已发现 PR 在这些路径上有缺陷。

## 关键文件

| 文件 | 用途 |
| --- | --- |
| `src/hooks/useCapsuleClickThrough.ts` | 主要修复入口 |
| `src/hooks/__tests__/useCapsuleClickThrough.test.tsx` | 当前仅有 2 项光标/重试测试；补空闲和状态切换回归 |
| `src/stores/capsuleAlertStore.ts` | 提示状态和队列 |
| `src/components/Capsule/CapsuleAlertBubble.tsx` | 提示实际呈现和点击行为 |
| `src/components/Capsule/index.tsx` | hook 调用、空闲条、录音按钮和菜单状态 |
| `src/components/Capsule/__tests__/CapsuleFlow.test.tsx` | 录音胶囊流程回归 |
| `src/components/Capsule/__tests__/UpdateAlert.test.tsx` | 更新提示回归 |
| `src/components/Capsule/__tests__/CancelledUndoAlert.test.tsx` | 取消和撤销提示回归 |
| `src-tauri/src/commands/misc.rs` | 原生点击穿透的布尔确认语义 |

## 验证与完成条件

先加入能在旧实现失败的回归测试，再应用修复。建议从以下命令开始：

```sh
NODE_OPTIONS=--no-experimental-webstorage npm test -- src/hooks/__tests__/useCapsuleClickThrough.test.tsx src/components/Capsule/__tests__/CapsuleFlow.test.tsx src/components/Capsule/__tests__/UpdateAlert.test.tsx src/components/Capsule/__tests__/CancelledUndoAlert.test.tsx
NODE_OPTIONS=--no-experimental-webstorage npm test
npm run build
npm run lint
npx prettier --check src/hooks/useCapsuleClickThrough.ts src/hooks/__tests__/useCapsuleClickThrough.test.tsx
git diff --check
```

PR 作者在 Node 25+ 使用 `--no-experimental-webstorage`，用于避免 Node 自带 `localStorage` 干扰 jsdom；运行时先确认实际 Node 版本和该参数是否适用。不要将历史测试数量当作本轮结果。

然后在 macOS 的实际应用中对照验证自动隐藏开启/关闭、空闲无提示、更新提示可点击、真实录音完成/取消、翻译菜单和错误状态。使用相同环境、采样窗口及进程实例比较系统日志，例如：

```sh
/usr/bin/log show --last 1m --predicate 'process == "opentypeless"' | wc -l
```

记录构建版本、等待时长、采样时间和日志数量。单元测试只能证明 mock 下的调用行为；没有应用实测前，不能声称已经复现报告者的 51 行/分钟结果。完成报告要分别写清代码修复、本地自动化验证、实机交互/日志验证和发布状态。

## 之前已交付与仍未确认的内容

以下发布和验签信息来自原会话的交付记录，本次没有重新下载安装包或验签：

- #177：版本化 OpenAI 模型识别修复已提交在 `940090e`，随 [v1.1.97 预发布](https://github.com/tover0314-w/opentypeless/releases/tag/v1.1.97) 交付；新增模型迁移 UI 已按用户要求移除。
- v1.1.97：先交付 macOS、Linux，随后补发 Windows x64 的 EXE/MSI；不应继续沿用“Windows 尚未发布”的旧结论。
- Windows 补包按用户决定跳过 Authenticode，保留 Tauri 更新签名。原会话记录两份包的 SHA-256 和 Tauri 签名通过，这次例外不代表今后都应跳过代码签名。
- [#178 Windows 结束听写闪退](https://github.com/tover0314-w/opentypeless/issues/178)：原生快捷键回调已加固并随 v1.1.97 交付；2026-12-11 查询仍开放。没有 Windows 实机连续听写验收及崩溃调用栈，不能宣布根因已修复。
- #176：原会话记录 Windows 听写静音修复代码已交付，但没有 Windows 实机验收证据。

相关历史方案：[`2026-12-09-issue-178-native-callback-hardening-spec.md`](2026-12-09-issue-178-native-callback-hardening-spec.md)、[`2026-12-09-issue-177-versioned-model-followup-spec.md`](2026-12-09-issue-177-versioned-model-followup-spec.md)、[`2026-12-07-issues-176-177-remediation-spec.md`](2026-12-07-issues-176-177-remediation-spec.md)。其中早于 Windows 补发的发布描述属于历史状态，交接时以原会话后续交付记录为准。
