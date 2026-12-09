# Issue #178 修复 Spec：原生快捷键回调加固，不增加 UI

## 结论与证据边界

[Issue #178](https://github.com/tover0314-w/opentypeless/issues/178)报告 Windows 11 在结束听写时偶发退出，事件查看器给出 `0xc000041d`。报告场景为本地/自定义 Whisper、不启用 LLM。另有用户反馈从 v1.1.94 开始出现，回退 v1.1.93 后消失。

**目前没有崩溃 dump 或符号化调用栈，不能确认根因，更不能宣布该 issue 已彻底修复。**

- 对比 v1.1.93 与 v1.1.94，录音捕获及 Windows 原生快捷键模块没有改动；版本相关性不是这两处代码导致回归的证明。
- `0xc000041d` 表示用户回调中的未处理异常；不能仅凭这个代码判断是 Rust panic、音频流释放、访问违规还是其他原生异常。
- 录音流由独立线程持有，结束时先销毁流再 flush，未找到评论所声称的录音流悬空指针证据，不进行无依据的音频重构。
- Issue 评论中的下载并执行 PowerShell 不属于可信修复方案；不获取或执行它。

本次修正代码中可确认的防护缺口，提供回归覆盖。Windows 实机复测及根因定位仍是关闭 issue 的条件。

## 改动范围

### 1. Windows 回调上下文的生命周期

- 移除进程级 `AtomicPtr<CallbackContext>`、裸指针取引用、`Box::from_raw` 手动释放及该上下文的 `unsafe Send/Sync` 声明。
- `WH_KEYBOARD_LL` 回调由安装 hook 的线程处理，改为该线程的 TLS 槽位持有 `Rc<CallbackContext>`。业务 handler 及跨线程状态继续沿用原有 `Arc`，不混淆两种所有权。
- 每次派发先取得独立的 `Rc`；访问槽位的 `RefCell` 借用在执行 handler 前结束。
- 清理只移除与本次安装相同的上下文，并先停止路由，再 `UnhookWindowsHookEx`。已经取得引用的回调不会因槽位清理而失效。
- 槽位替换/清理把析构放在 `RefCell` 借用之外，允许析构中的重入访问。
- 保留安装失败、启动取消、消息循环退出的清理路径；安装失败先保存 `GetLastError`，避免清理覆盖原始错误。
- 保留快捷键类型、吞键判定、按住/切换模式和普通按键行为。

### 2. 不允许 Rust panic 穿过原生回调 ABI

- Windows 键盘 hook 的业务派发使用 `catch_unwind` 边界；成功并明确接受才吞键，拒绝或 panic 则交回 `CallNextHookEx`。
- 同一消息循环的延迟组合键定时派发也使用保护，避免 handler panic 杀掉 hook 线程。
- 检查同类入口后，给 macOS Core Graphics event tap 增加相同的 panic 边界：失败时返回原事件，成功且接受时才返回空指针。不改 macOS 上下文所有权或其他录音行为。
- 仅增加固定错误日志，不新增按键值、听写文本、API 密钥或 handler payload 的日志字段。
- 此保护只处理可展开的 Rust panic；不捕获 Windows SEH/访问违规、`panic=abort`、内存损坏或进程终止，不应被宣传为对所有闪退有效。
- 不声称从 panic 中恢复会回滚已发生的业务操作；测试确认之后的按键边沿可以继续派发。

### 3. UI 与发布

- 本次快捷键加固不增加页面、按钮、提示卡或设置项。
- 保留此前按用户要求删除模型迁移 UI 的改动，保留模型输入、刷新、测试及高级设置的原有操作。
- 不改版本号，不提交/推送、不发布新 release、不移动旧 tag、不追加 issue 评论。
- Windows 安装包发布仍需修复原有生产签名配置，不绕过签名或把未签名测试包冒充正式版本。

## 自动化验收

新增 10 项测试覆盖：

1. panic 边界保留接受/拒绝结果，失败后仍可继续调用。
2. `extern "system"` 合成回调反复 panic/成功 32 次，panic 不穿过 ABI。
3. `extern "C"` 合成回调做相同验证。
4. 清理后正在执行的上下文仍存活，最后一个引用释放才析构。
5. 旧上下文清理不误删替换后的上下文，重复清理幂等。
6. 不同 hook 线程的 TLS 槽位隔离，取得引用后可重入清理。
7. Windows 生产源码接线检查：TLS、拥有引用、panic 边界、无裸指针，且先清理路由再 unhook。
8. macOS 生产源码接线检查：受保护派发、接受才吞键、否则保留原事件。
9. 真实原生派发 handler panic 后，派发顺序锁的 poison 可恢复，下一个 Release 可接受。
10. macOS 使用真实 Core Graphics 事件，生产 event tap 回调遇到 Press handler panic 后转发原事件，随后 Release handler 正常派发且不吞掉孤立松键；下一组正常 Press/Release 恢复吞键，共 32 轮。

运行原生快捷键定向测试、Rust 全量单元/集成测试、格式与 Clippy 检查；保留前端全量测试、构建、lint 与差异格式检查。

## Windows 实机验收（未执行，不替代自动化测试）

- 在报告者相近的 Windows 11 环境，使用本地/自定义 Whisper、不启用 LLM，连续至少 100 轮“开始—说话—结束”。
- 覆盖 RightAlt 单键和组合键、普通快捷键，按住/切换模式；检查正常按键未被误吞。
- 覆盖快速开始/停止、连续两次录音、取消、空录音；处理中修改快捷键及退出/重启，确认不挂起、不失去快捷键观察。
- 覆盖默认/指定麦克风及设备切换；这些场景用于排查，不表示已修改音频实现。
- 同时检查文本输出、快捷键下一轮可用、事件查看器和应用日志。
- 若仍退出，收集授权的崩溃 dump、对应版本及符号/调用栈，定位异常模块后再修根因。不得通过执行不可信评论脚本来收集或修复。
- 全部完成且不再复现，才可更新为“已验证修复”；当前只能称为“加固已实现”。

## 修改文件

- `src-tauri/src/native_hotkey.rs`：Windows 所有权修正、Windows/macOS 原生回调保护及测试。
- 本文：证据、方案、验收与未完成事项。

## 验证记录

2026-12-09，在 macOS 开发机完成最终复核：

- 原生快捷键定向测试：71 项通过，0 项失败。
- Rust 全量：`cargo test --manifest-path src-tauri/Cargo.toml --locked --offline`，1911 项单元测试、405 项集成测试通过，共 2316 项通过、0 项失败、2 项忽略。包含真实 macOS Core Graphics 回调测试；不代表 Windows 实机验收。
- `cargo clippy --manifest-path src-tauri/Cargo.toml --locked --offline --all-targets -- -D warnings` 和 `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` 通过。
- 前端全量：238 个文件、3773 项测试全部通过；前端构建、修改文件的 Prettier 检查及 `git diff --check` 通过。
- 前端 lint：0 errors，2 条未修改文件中的已有 warning（`GuidedPracticeFlow.tsx:133` 的 effect 依赖、`desktop-ui-review.tsx:20` 的 Fast Refresh 导出）。构建仍提示 Tauri window 的静态/动态混合导入及较大 chunk，未新增对应功能。
- Windows 原生快捷键生产模块隔离检查：通过真实源码路径引入模块，面向 `x86_64-pc-windows-msvc` 的 `cargo check --lib` 和 Clippy（warnings deny）均通过。此检查不覆盖完整应用、Windows 链接、安装包或系统运行行为。
- 完整 Windows 应用跨目标检查：受阻于 macOS 主机缺少 Windows SDK/CRT 头文件，`ring` 的 C 依赖找不到 `assert.h`；未完成，不能报告为 Windows 应用编译通过。
- 未执行 Windows 实机连续听写测试，也未拿到崩溃 dump/符号化调用栈；#178 的根因与实机修复效果仍未确认。
- CI 通过后将此加固随 `v1.1.97` 的 macOS/Linux 预发布交付。Windows 正式发布所需签名配置仍待处理，本次不提供 Windows 安装包、不绕过签名。
