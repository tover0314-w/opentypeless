# Issues #176 / #177 修复 Spec

- Date: 2026-12-07（Asia/Shanghai）
- Repo: `tover0314-w/opentypeless`
- Baseline: 本地 `4e5aedb` / v1.1.95；开始编写时工作区干净。
- Status: **修复代码已实现，前端全量测试/生产构建和本机完整 Rust 单元测试/Clippy 已通过，Windows 静音模块交叉检查已通过；完整 Windows 构建、Windows 实机与收费 OpenAI 请求仍待验收。用户于 2026-12-08 授权同步 CI/CD 并发布 v1.1.96；发布流程进行中，尚未宣称正式版已发布。**
- Follow-up: 2026-12-08 已修正新增操作按钮样式，完成实际前端组件的隔离离线界面验收，并重新编译、链接、打包含最新 UI 的 macOS 开发版；未安装、启动或替换用户现有应用。

## 1. 明确结论：到底有没有问题？

**有。两条 issue 都有依据，但影响发生的时间不同。**

| Issue                                                                                              | 明确判断                                                                             | 用户实际受到的影响                                                                   | 原因                                                                              |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| [#176：Windows “Mute when Dictating” 无效](https://github.com/tover0314-w/opentypeless/issues/176) | **当前版本的确定性功能 bug**，不是用户配置错了                                       | Windows 上开关可以打开，但录音时播放中的声音不会被这个功能静音                       | 前端允许 Windows 使用，后端只实现了 macOS，Windows 会直接跳过处理                 |
| [#177：OpenAI 默认模型停用及新模型兼容](https://github.com/tover0314-w/opentypeless/issues/177)    | **真实的预设维护问题，加上新模型请求参数不兼容**；不是说今天所有 OpenAI 调用已经失效 | 继续使用旧预设，官方停用后会无法润色/回答；直接换 GPT-6 也可能因请求参数被拒绝而失败 | OpenAI 预设仍是 `gpt-4o-mini`；请求构造未识别 GPT-6，仍发送不兼容的 `temperature` |

### 1.1 #177 的时间和确定性边界

- 根据 [OpenAI 官方停用公告](https://developers.openai.com/api/docs/deprecations)，`gpt-4o-mini-2024-07-18`（别名 `gpt-4o-mini`）将在 **2027-01-14** 停用，官方推荐替代为 `gpt-6-luna`。
- 截至本文日期 **2026-12-07**，不能把“即将停用”说成“已经停用”。旧模型今天失败还需要看具体错误，不能仅凭停用公告归因。
- 根据 [GPT-6 官方指南](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6-astra)，GPT-6 Luna 可使用 Chat Completions；非 `none` 推理模式不能携带 `temperature` 等采样控制。当前代码没有显式指定 `reasoning_effort=none`，也没有针对 GPT-6 去掉 `temperature`，因此有明确的兼容缺口。
- issue 中的报错是用户报告；本次没有调用收费 OpenAI API 独立复现 HTTP 400。**代码与文档能确认兼容缺口，但不能宣称已完成线上复现。**
- OpenRouter 的 `openai/gpt-4o-mini` 预设也存在，但其可用性与下线时间需要单独核实，不能直接套用 OpenAI 直连的日期。

## 2. 修复目标与非目标

### Goals

1. Windows 上提供真正可用的录音期间输出静音，而不是仅显示开关。
2. 后端能力与前端入口一致；不支持或尚未加载能力时，不能出现可操作的假功能。
3. 结束、取消、失败、正常退出后安全恢复由本应用改变的静音状态，不改变音量数值，不误解除用户原有静音。
4. OpenAI 直连预设切换到受支持的替代模型，并让实际请求参数与之兼容。
5. 已保存旧配置的用户获得明确迁移入口，不被静默更换模型或覆盖自定义地址。
6. 修复同时覆盖润色、Ask、连接测试等共用路径，并保持其他供应商行为。

### Non-goals

- 不实现 Linux 静音；Linux 继续标为不支持。
- 不静音麦克风，不用暂停播放器或修改单个应用会话代替系统输出静音。
- 不承诺静音所有输出设备、非默认设备或独占模式音频。
- 不迁移整个应用到 Responses API；当前文本润色/Ask 的 Chat Completions 路径保留。
- 不批量改写其他供应商、OpenRouter、自定义模型或自定义代理地址。
- 不更改应用级默认供应商：Rust 与 store 的新配置默认仍为 OpenRouter / `google/gemini-2.5-flash`，与“选择 OpenAI 后填入的预设”是两回事。
- 不处理 Whisper 以及其他供应商模型生命周期；需要另立任务。

### Priority / Release

- **#176：P1，当前用户功能损坏。** 下一次维护版本完成；若实现未就绪，先发布明确的不支持提示作为止血。
- **#177：P1，有硬性外部截止日期。** 建议在 2027-01-07 前完成发布和迁移提示，为 2027-01-14 停用预留至少一周；这是计划目标，不是已承诺的上线结果。
- 两项可分成独立 PR，避免 Windows 实现延误阻塞模型兼容发布。

## 3. #176：Windows 录音期间静音

### 3.1 现状证据

- `src/components/Settings/GeneralPane.tsx` 使用 `platformCapabilities?.os !== 'linux'` 展示开关。这会在 Windows 以及能力尚未加载时显示入口。
- `src-tauri/src/audio/output_mute.rs::is_supported()` 仅返回 `cfg!(target_os = "macos")`。
- `on_recording_changed()` 在不支持的平台直接返回；非 macOS 的查询返回 `None`，设置返回 `false`。
- 已有生命周期包括 500ms 延迟、会话令牌、串行锁、只恢复本应用拥有的静音、退出恢复，以及 `background-mute.marker` 崩溃恢复标记。
- `pipeline.rs` 和 `commands/ask.rs` 已接入录音状态；`lib.rs` 已接入启动/退出恢复。

**修复重点是补平台实现及恢复信息，不是再加一个前端开关。**

### 3.2 产品行为（首版范围固定）

- 开关适用于 Dictation、Translate 的录音阶段，以及 Ask 的录音阶段；不延伸到转写、润色或回答生成阶段。
- 保持现有 **500ms 延迟**：不足 500ms 的短录音不得改变系统状态；超过延迟后尽快执行静音。
- Windows 首版只控制**实际执行静音时的默认播放设备**：Core Audio `eRender / eMultimedia` endpoint。
- 静音只改 endpoint mute 位，不改 master volume，也不遍历所有应用音频会话。
- 录音期间切换默认输出设备时，**不自动静音新设备**；原设备的恢复仍按记录的 endpoint ID 完成。设置说明应明确此范围，不能承诺“所有后台声音”。动态跟随设备切换可另作增强。
- 原本已经静音的设备不取得所有权、不写恢复任务，结束后仍保持静音。
- 没有默认设备、查询失败或无法持久化恢复信息时，跳过静音，不阻断录音。
- 用户在静音期间关掉开关：撤销延迟任务并尝试立即恢复；重新打开只对下一次录音生效，避免同一会话重复静音。

### 3.3 Windows 后端方案

新增 Windows 专用 Core Audio adapter，建议放在 `src-tauri/src/audio/output_mute_windows.rs`，由 `output_mute.rs` 统一调度。

- 使用 `IMMDeviceEnumerator` 获取默认输出，再激活 `IAudioEndpointVolume` 调用 `GetMute` / `SetMute`。
- 优先使用与依赖树兼容的 `windows` Rust crate 的类型化 COM 接口；相关依赖仅放在 Windows target 下，启用实际使用的 Media Audio / Audio Endpoints / COM features。不要假定当前 `windows-sys` UI/线程 features 已覆盖这些接口。
- COM 初始化、接口访问与释放固定在同一个专用工作线程；不把 COM 对象跨线程送入任意 Tokio worker。初始化/错误处理及 `CoUninitialize` 必须成对、符合所选 apartment 模型。
- 抽象返回明确结果：未尝试、确认已静音、结果不确定；不能把 HRESULT 成功等同于读回状态已经符合预期。
- 系统查询、持久化和 OS 调用不在 UI/实时录音线程执行；延迟任务、静音、恢复与退出仍由统一会话状态协调。
- 避免 `powershell`、第三方静音可执行程序和模拟音量键等替代实现。

建议的 adapter 边界（概念接口，不强制命名）：

```text
capture_default_output() -> { endpoint_id, original_muted }
read_mute(endpoint_id) -> Known(bool) | Unavailable
set_mute(endpoint_id, muted, event_context) -> Applied | Uncertain | NotAttempted
restore_owned_output(restore_record) -> Restored | Pending | OwnershipLost
```

### 3.4 所有权、并发与恢复规则

**不得用“当前默认设备 + unmute(false)”替代恢复原设备。**

1. 500ms 后重新验证录音仍活动、session token 仍匹配、设置仍开启。
2. 获取 endpoint ID 和原静音状态；状态未知或原本静音时停止，不改变系统。
3. 在 `SetMute(true)` **之前**持久化有效恢复记录。写入失败则不静音。
4. 设置静音并读回确认。结果不确定时保留恢复记录及待处理状态，不丢弃可能需要恢复的所有权。
5. 停止、取消、录音异常、关闭开关或正常退出时，按原 endpoint ID 恢复原状态。
6. 只在读回确认恢复且标记清理成功后释放记录；读/写失败保留 pending，并放弃自动重试。只能由用户明确选择恢复后重试，退出不无限等待。
7. “实际录音状态”和“本会话是否允许持有静音”分别建模；关闭开关应失效 token 并释放静音，不通过伪造录音结束修改 pipeline 状态。当前 `restore_with()` 在 recording=true 时拒绝恢复，须调整为可处理显式撤销所有权的路径，同时保留对旧恢复任务的保护。
8. 新录音开始时，不允许旧 session 的延迟任务或恢复任务改变它的设备状态；已有 pending 记录不得被新记录覆盖。恢复无法完成时，当前录音可继续，但跳过再次取得静音所有权。
9. 对本应用的 `SetMute` 使用固定 event-context GUID；通过 endpoint volume 通知识别**可观测的外部 mute 变更**，一旦外部接管 mute 状态则放弃自动恢复，避免覆盖用户/其他应用的决定。单纯 volume 数值变更不视为 mute 接管，也不得回写音量。
10. 不能保证识别系统未产生通知的“重复设置同一 mute 值”；该边界必须在实现说明中保留，不能声称绝对识别所有用户意图。

### 3.5 恢复标记与崩溃策略

当前 `background-mute.marker` 只有 `1`，不足以安全表达 Windows endpoint 身份。

- Windows 使用独立的版本化文件，例如 `background-mute.windows.v1.json`；不把原 macOS 文件直接改成 Windows 格式。
- 记录至少包含 schema version、OS、endpoint ID、原 mute 值、session 标识及创建时间。仅保存恢复所需字段，不保存音频内容。
- 同目录独占创建临时文件，完整写入并 `sync_all` 后用 hard link 原子发布，**禁止覆盖已有恢复记录**；发布失败不静音。解析限制为 16 KiB；未知版本、损坏文件或 OS 不匹配只能放弃记录，不得盲目解除默认设备静音。
- Windows 崩溃后重启，不能仅凭历史记录证明当前静音仍由本应用拥有。**首版采用提示恢复，而非无条件自动解除静音**：
  - 显示“上次录音可能留下了输出静音”，提供“恢复该设备”和“保留当前状态”。
  - 恢复按钮只作用于记录的 endpoint；设备不存在时保留待处理记录并提示，不操作替代默认设备。
  - 用户选择保留时删除该恢复任务；确认恢复成功才清理记录。
- 正常停止与正常退出仍自动恢复；macOS 现有启动恢复策略保持不变，本任务不扩大其行为范围。
- 需要明确 pending 记录的展示、重试/放弃入口，不能只写日志而让用户永久卡在静音状态。

### 3.6 平台能力与 UI

- 在 `PlatformCapabilities` 添加 `backgroundAudioMuteSupported`，Rust 使用 snake_case 字段并通过现有 camelCase 序列化输出。
- 能力源与后端 `is_supported()` 共用平台判断；本次已实现 Windows adapter，因此本地 macOS/Windows 返回 true，Linux 返回 false。该字段表示已有平台实现，不表示所有设备已实机验收；Windows 发布仍以完整原生构建和下方实机验收为门槛。若 native adapter 验证失败，回退 false，同时保留恢复记录处理入口。
- 前端只有该能力明确为 true 时显示可操作开关；false 时显示禁用说明，能力缺失/加载中时不得启用。
- 能力表示平台实现是否存在，不表示每次设备调用必然成功；运行时失败单独反馈。
- 保留 `mute_background_audio` 的字段名及现有存储兼容性；不因不支持而擅自改写用户保存的值。
- 更新本地化说明，Windows 明确默认输出设备范围；失败、恢复待处理提示去重，不在每个状态回调里连续弹 toast。
- 记录平台、操作阶段及错误码；不记录 API key、转写文本、音频或完整用户配置。

### 3.7 验收矩阵

| 场景                                                  | 预期                                                      |
| ----------------------------------------------------- | --------------------------------------------------------- |
| Windows 11 + 默认设备播放音乐，开关打开，录音 > 500ms | 默认设备 mute 位变 true，音乐听不到；麦克风仍能正常录音   |
| 开关关闭 / 录音 < 500ms                               | 不调用静音，不创建恢复任务                                |
| 设备原本静音                                          | 全程保持静音，停止不解除                                  |
| 停止 / 取消 / STT 失败 / 正常退出                     | 恢复本应用改变的原设备，volume 数值不变                   |
| 500ms 内结束后立即再次开始                            | 旧延迟任务不影响新 session，最终正确恢复                  |
| 录音中关闭开关                                        | 立即发起恢复，旧延迟任务失效，本次不再次静音              |
| 录音中切换默认设备                                    | 新设备不被静音，结束只恢复原设备；符合界面说明            |
| 静音设备拔出、恢复失败、标记写入失败                  | 不操作其他设备、不阻断录音；pending 有可见恢复/放弃入口   |
| 外部可观测的 mute 变更                                | 自动恢复不覆盖外部接管后的状态                            |
| 崩溃后重启                                            | 按 Windows 策略询问恢复原设备，不盲目解除当前默认设备静音 |
| Linux / unknown / 能力未加载                          | 无可操作的假开关                                          |
| macOS                                                 | 延迟、原有静音、停止/退出/崩溃恢复均无回归                |

## 4. #177：OpenAI 预设与 GPT-6 参数兼容

### 4.1 现状证据

- `src/lib/constants.ts::LLM_DEFAULT_CONFIG.openai.model` 为 `gpt-4o-mini`。
- Settings `LlmPane` 与 Onboarding `LlmSetupStep` 在选择供应商时填入预设；已经保存的模型不会因修改该常量自动更新。
- `src-tauri/src/llm/protocol.rs` 仅为 GPT-5 / o1 / o3 / o4 排除采样参数，未覆盖 GPT-6。
- OpenAI 直连路径使用 `max_completion_tokens`；其他兼容 API 继续使用 `max_tokens` 和 `temperature`。
- 润色请求通常传入 `temperature=0.3`。`llm/openai.rs`、`commands/ask.rs` 和 `commands/llm.rs` 复用共享构造器，必须一起覆盖。
- 同一个模型判断还影响超时：推理模型 60s，其他模型通常 30s；不能仅改参数而漏测时间策略。

### 4.2 方案决策（不是仅换模型名称）

1. **OpenAI 直连的新选择预设改为 `gpt-6-luna`**，保留 `https://api.openai.com/v1`。
2. **首版兼容基线：沿用模型默认推理配置，GPT-6 请求不发送 `temperature`。** 不显式设置 `reasoning_effort=none`；不同时加入多个互斥方案。
3. GPT-6 继续走 Chat Completions，使用现有 `max_completion_tokens`。不额外注入 `top_p`、`top_logprobs` 或 `logprobs`；未来添加这些字段时必须走同一兼容规则。
4. GPT-6 超时基线为 60s；取消仍必须立即生效，不因延长超时失效。该值不构成延迟承诺。
5. 兼容规则在 `protocol.rs` 集中实现，不在每个调用点加独立补丁；匹配精确 `gpt-6` 或 `gpt-6-` 家族并处理首尾空格/大小写，不能误匹配 `gpt-60-*` 或含任意供应商前缀的字符串。
6. 参数规则只作用于 OpenAI 直连：provider 规范化后为 `openai`、解析后的 host 精确为 `api.openai.com`。不得使用 host 子串判断。
7. 保持 GPT-5 / o 系列现有规则；其他模型保持原行为。不得因补 GPT-6 破坏旧规则。
8. OpenRouter、自定义代理保持原请求字段。GPT-6 直连使用 60s；不要因共用 helper 扩展而意外改变代理的既有超时。必要时拆分“采样能力”与“超时策略”的内部 helper，不改设置 schema。

**不把“去掉参数就能成功”当成验收完成。** 发布前需要真实账户验证模型权限、流式响应、正常文本输出、润色质量、输出 token 预算及延迟。模型推荐不等于每个账户都有权限，也不保证与 mini 相同费用。

### 4.3 已保存配置的迁移 UX

仅在以下条件全部满足时展示“旧 OpenAI 模型即将停用”的迁移提示：

```text
provider == openai（规范化后）
base URL 为标准 OpenAI 直连根地址 https://api.openai.com/v1
  （允许尾斜杠；不包含自定义路径、查询参数或 fragment）
model == gpt-4o-mini 或 gpt-4o-mini-2024-07-18
```

- 提示包含当前模型、2027-01-14 日期、推荐 `gpt-6-luna`，以及“费用、速度和效果可能变化，取决于账户可用性”的说明。
- 入口：“切换到推荐模型”“保留当前模型/自行选择”。停用日期后文案改为“该模型已到官方停用日期”，不是继续显示“即将”。
- **只在用户点击切换后更新 `llm_model`**；不改 key、provider、base URL、prompt、翻译目标、Scenes 或其他设置。
- 使用现有 `updateConfig` / 集中配置提交与 merge policy，不用 stale 完整配置快照覆盖后台变更；保存前重新检查当前配置仍符合迁移条件，若用户已切换供应商则停止并刷新提示。
- 保存失败时保留旧值并显示错误；成功后迁移提示消失，模型相关测试状态按现有 store 逻辑重置，允许重新测试连接。
- 不触发收费“自动连接测试”，不自动调用模型，不因错误重新切回旧模型或换到另一个供应商。
- 提示主要放在 AI Polish 设置页；拒绝后不强制循环弹窗，也不写新的全局配置字段。旧配置再次访问该页仍可看到停用信息。
- 当前 Ask 使用同一全局 LLM 配置，Scenes 不另存模型，因此一次全局迁移覆盖这些路径；不虚构新的 Ask/Scene 模型覆盖项。如果后续基线新增独立模型配置，应另补迁移设计。
- OpenRouter 的旧预设须另查服务方模型目录/公告；本 PR 不自动迁移其存量值，也不根据 OpenAI 直连日期向代理用户发确定性停用通知。

### 4.4 验收矩阵

| 场景                                                          | 预期                                                                         |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Onboarding / Settings 新选择 OpenAI                           | 填入 `gpt-6-luna` + 标准直连地址                                             |
| 直连 `gpt-6-luna`，stream=false / true                        | 有 `max_completion_tokens`，无 `max_tokens` / `temperature` / 不兼容采样字段 |
| 精确 GPT-6 家族与大小写/空格                                  | 规则正确命中；`gpt-60-test` 等不误命中                                       |
| GPT-5 / o 系列 / 普通非推理模型                               | 保持现有参数行为                                                             |
| 自定义代理、OpenRouter、伪装域名 `api.openai.com.example.org` | 不被当作 OpenAI 直连；代理字段及既有超时不被改写                             |
| 标准地址 + 两种旧模型标识                                     | 显示有日期和影响的迁移提示，未点击前不改配置                                 |
| 自定义模型/地址、已换新模型、其他 provider                    | 不改配置，不误展示专属迁移提示                                               |
| 点击迁移 / 保留 / 保存失败 / 并发改配置                       | 仅按用户决定修改目标模型；失败或条件变化时不覆盖数据                         |
| 润色 / Ask / 连接测试                                         | 都通过共享兼容逻辑；响应正常显示，不能只验证连接测试                         |
| 权限不足 / 额度不足 / 模型不可用                              | 保留新配置，给出实际错误，不隐式换模型或额外收费重试                         |
| 推理超时 / 用户取消                                           | GPT-6 使用 60s 基线；取消不等待超时到期                                      |

## 5. 建议改动文件

### #176

- `src-tauri/src/audio/output_mute.rs`：跨平台 adapter 调度、设备绑定的所有权和恢复生命周期；保留已有并发测试。
- `src-tauri/src/audio/output_mute_windows.rs`（新增）及 `audio/mod.rs`：Windows Core Audio adapter、COM 生命周期与外部状态通知。
- `src-tauri/Cargo.toml` / `Cargo.lock`：Windows 专用依赖与 features。
- `src-tauri/src/platform.rs`、`src/stores/appStore.ts`：能力字段、序列化、类型。
- `src/components/Settings/GeneralPane.tsx`：基于能力控制开关、范围说明。
- `src-tauri/src/lib.rs`、必要的 command/event 边界及前端初始化/提示组件：Windows 恢复询问、恢复/放弃操作、设置变更接入。先检查现有事件机制，避免新建第二套配置通道。
- `src-tauri/src/pipeline.rs` / `src-tauri/src/commands/ask.rs`：核对状态映射，只有缺失路径才修改，不重复调用。
- `src-tauri/src/commands/misc.rs` 及平台能力的前后端 fixtures：补新增字段。
- `src/i18n/locales/*` 及设置/恢复 UI 测试：补文案和能力未知场景。

### #177

- `src/lib/constants.ts`：只改 OpenAI 直连选择预设。
- `src-tauri/src/llm/protocol.rs`：GPT-6 参数与超时规则、单元测试。
- `src/components/Settings/LlmPane.tsx`：存量模型迁移提示/操作；建议在 `src/lib/` 提取可测试的纯配置匹配函数。
- `src/components/Settings/__tests__/LlmPane.test.tsx`、`src/components/Onboarding/__tests__/LlmSetupStep.test.tsx`：更新预设断言、新增迁移及保存失败测试。
- `src/stores/appStore.ts` 与配置提交测试：验证复用现有测试状态失效逻辑和并发保存，不另改默认 provider。
- `src/i18n/locales/*`：停用、迁移、费用/可用性提示。
- `llm/openai.rs` / `commands/ask.rs` / `commands/llm.rs`：主要验证共享调用，无必要不各自复制模型规则。

## 6. 测试与完成定义

### 自动化测试

- Rust：以 fake adapter 模拟 endpoint、查询/设置失败、通知、标记 I/O 与并发；保留全部现有 output mute 测试，新增 Windows 恢复文件解析/版本/设备身份测试。
- Rust：`protocol` 新增 GPT-6 stream/non-stream、host 边界、家族匹配、代理兼容及超时断言。
- 前端：GeneralPane 能力 gating、运行时提示/恢复交互；LlmPane 旧配置检测/迁移；Onboarding 新预设；配置提交和 i18n 完整性。
- Windows CI 必须编译新增 COM adapter；macOS/Linux 构建不得引用 Windows 专用模块。纯 fake 测试通过不能替代真实 Windows 构建。

建议执行（以项目实际脚本/CI 为准）：

```bash
# 当前 Node 26 会暴露未配置的原生 localStorage，禁用后由 jsdom 提供
NODE_OPTIONS=--no-experimental-webstorage npm test
npm run build
cd src-tauri
cargo test output_mute
cargo test llm::protocol
cargo test platform
```

新增 GeneralPane/恢复 UI 测试已包含在前端全量测试中；完整 Windows 原生构建与运行测试仍需在 Windows runner 执行，不能用 macOS 上的命令输出替代。

### 手工验收 / DoD

- [ ] Windows 11 实机验证默认扬声器以及耳机（含蓝牙或 USB）的静音/恢复，并记录版本与设备范围。
- [ ] 覆盖短录音、快速重录、关闭开关、切设备、拔设备、异常结束、正常退出、崩溃恢复，以及 Dictation/Translate/Ask。
- [ ] Linux/能力未加载不出现可点击假开关，macOS 无回归。
- [ ] 用已授权 OpenAI 账户验证 `gpt-6-luna` 的连接测试、润色、Ask 流式回答；收费请求另获授权，不在本 spec 编写阶段执行。
- [ ] 对比中文/英文短句、长段落及保留术语的润色质量，测量实际延迟/费用；若输出为空、质量明显退化或 token 预算不足，不得仅凭 HTTP 200 发布为默认推荐。
- [ ] 存量旧模型提示清楚，拒绝不改配置，确认迁移仅改模型；代理/自定义/其他供应商不被覆盖。
- [ ] 如后续获授权创建 PR/发布，发布说明分别写清实际修复、迁移影响与设备范围；本次只在本地修改，未创建 PR。

### 当前实现与验证记录

- 已实现 Windows 专用 Core Audio worker、静音所有权/恢复状态机、持久恢复记录、主窗口恢复提示、配置开关实时撤销和能力 gating；macOS 既有启动恢复策略保留。
- 已更新 OpenAI 直连预设、GPT-6 共用请求参数与超时；旧模型迁移必须点击确认，只变更模型。已补保存队列并发保护、失败回滚和 UI 状态竞态测试。
- 前端全量测试：**239 个文件、3790 项全部通过**，包括设置、迁移、恢复提示、配置并发与现有回归测试。
- `npm run build`（TypeScript + Vite + onboarding 样式检查）通过；变更前端文件 ESLint（`--max-warnings 0`）通过。
- 本机完整 Rust 库测试（`cargo test --locked --lib`）：**1898 项通过、2 项原有测试忽略、0 失败**；其中静音相关 35 项通过，包含 Windows 策略状态机与 macOS 既有路径。
- 完整库及测试的 `cargo clippy --locked --lib --tests -- -D warnings`、`cargo fmt --check` 通过。
- 2026-12-08：`tauri build --debug --bundles app --no-sign --ci --config src-tauri/tauri.macos-arm64-dev.conf.json -- --locked --offline` 通过，完成前端构建、macOS 应用编译/链接与打包。输出为 `src-tauri/target/debug/bundle/macos/OpenTypeless.app`，供本地开发验证；这是未签名开发版，不是已发布安装包，也不证明 Windows 实机效果。
- 直接引用实际 Rust 状态机和协议源码的独立测试：**29 项全部通过**（静音策略 14 项、协议 15 项），覆盖延迟取消、设备切换/断开、标记失败、不覆盖旧记录、外部接管、关闭开关、明确恢复、损坏记录和 GPT-6 请求规则。
- 实际 Windows worker（使用项目同版本 Tauri 依赖）、COM adapter、状态机和协议源码及其测试在 `x86_64-pc-windows-msvc` 下 **`cargo clippy --tests -- -D warnings` 通过**。检查曾发现缺少 `Win32_System_Variant` feature 和 UTF-16 错误类型转换，已修正并重跑通过。
- 上述独立 harness 验证 Windows worker、状态机、COM adapter 和协议，**不能替代完整 Tauri Windows 构建、链接、运行或设备测试**。本地完整 Rust 测试首次因缺少 CMake 停在已有 Opus 依赖构建，补齐临时工具后已重跑通过。
- Rust/CMake 构建工具仅安装在 `/tmp` 隔离目录，未修改全局开发环境；Cargo 依赖更新限定于新增 Windows 依赖。

### 2026-12-08 最终 UI 修正与复验

- 离线浏览器验收发现新增操作按钮使用了项目未定义的 `btn-secondary`，导致视觉上像普通文字。已将模型迁移按钮、静音恢复/保留/关闭提示按钮改为项目现有 `btn-outline`，补齐按钮尺寸、间距、禁用透明度/光标和键盘焦点样式。
- 恢复卡片增加视口宽度约束和操作区换行，避免窄窗口下新增卡片超出画面；这不是对现有设置页进行移动端重设计。
- 在隔离 Vite fixture 中直接导入实际 `GeneralPane`、`LlmPane`、`BackgroundMuteNotice`、项目样式及中文翻译，仅将 Tauri 调用替换为 stub，使用空 API key；未读取真实配置、未操作音频设备、未发起收费请求。
- 已实际验证：旧模型提示在点击前不改模型；点击后变为 `gpt-6-luna`；恢复/保留分别调用 `restore=true/false` 并关闭卡片；损坏记录禁用恢复；录音中恢复/保留均禁用；错误提示可关闭。
- 已实际验证能力 gating：Windows 支持时开关可操作，Linux 不支持和能力未加载时禁用，禁用不会清空原已保存的开关值。
- 已查看浅色/深色 960×720 截图和 360×640 窄视口截图；新增恢复卡片在窄视口内无横向溢出，键盘 Tab 焦点可见。浏览器 fixture 验收不是原生 Tauri 界面或 Windows 设备验收。
- 修正后定向测试 **2 个文件、103 项通过**；前端全量测试再次运行为 **239 个文件、3790 项通过**；变更前端文件 ESLint `--max-warnings 0`、Prettier、`git diff --check` 均通过。
- 含最新按钮样式的 macOS `.app` 已重新打包成功；其中 TypeScript/Vite/onboarding 样式检查也通过。仍有既有的动态导入和大 chunk 提示，以及预期的未签名开发包提示，不影响本次构建成功。
- 本次 UI 复验未修改 Rust 源码；上方 Rust 全量测试、Clippy 和 Windows 独立交叉检查结果仍对应当前 Rust 改动。完整 Windows 应用构建/链接、实机录音以及已授权真实 OpenAI 请求仍是未完成的发布验收项。

### 2026-12-08 发布复查

- 用户已授权以 `toverwu-qaq` 同步并运行独立 CI/CD 仓库，以 `tover0314-w` 发布 v1.1.96 并回复 issue。应用改动将同步到构建仓库，但保留其独立发布脚本。
- 版本清单已统一为 1.1.96，版本验证通过；全量前端测试再次通过（239 个文件、3790 项），生产构建通过，脚本测试 81 项通过。全项目 ESLint 无错误（2 项既有警告），Prettier 与 diff 检查通过。
- 复查发现旧 lockfile 中 `cross-spawn`、`ws` 和 `minimatch` 安全公告；仅更新这三个间接依赖至兼容的修复版本（7.1.2、8.23.1、11.0.11），`npm ci --ignore-scripts` 和 `npm audit --audit-level=high` 通过（0 个漏洞）。未跳过安全检查。
- 完整 Windows 构建/链接与其他平台回归交由正式 CI；签名、notarization、provenance、updater 和资产完整性须通过独立生产流水线，不以本地开发包代替。
- **仍未做** Windows 实机录音/音频验证、收费 OpenAI API 请求及用户真实配置迁移。因此上方手工 DoD 未全部完成；发布说明与 issue 回复必须明确这些边界，不能声称所有设备、模型权限或费用均已验证，也不自动关闭 issue。

## 7. 临时止血与回退

- Windows native adapter 如果未通过验收，先让能力返回 false，并明确提示当前平台不支持；这只是**止血**，不能据此把 #176 标记为完整功能已修复。
- #177 可先发布共享协议兼容与存量停用提示，再在模型质量/账户可用性验收后更新推荐预设。不能只改模型名就认为完成，也不能再推荐即将停用的 GPT-5 系列作为长期替代。
- Windows 回退时仍需保留已有恢复记录的处理入口，不能通过关闭功能丢失恢复任务。
- OpenAI 回退不强制覆写用户已经确认的新模型；通过设置提示用户自行选择受支持模型，不自动回到即将停用的旧模型。

### CI 复查补充（2026-12-08）

- 第一轮 CI 揭示 `serde_json 1.0.150` 命中 RUSTSEC-2026-0649、0650、0659；仅定向升级到 `1.0.157`，不跳过 `cargo audit --deny unsound`。
- Typos 对已有多语言示例产生英文词典误报。沿用本项目多语言示例的检查规则，并仅为 `prompt.rs` / `polish_locale.rs` 补充实际出现的外语词；不改用户文案，不关闭全局拼写检查。
- Rust 上游“不再维护”警告仍需单独跟踪，不能把 npm 的 0 漏洞结果说成整个依赖树零风险。
- 完整跨平台 CI、正式签名和 release 最终校验仍以 GitHub Actions 的实际结果为准。

### 2026-12-08 CI 收尾复验

- 第二轮远端 CI 发现依赖升级后第三方许可证清单仍写 `serde_json 1.0.150`。已与锁文件同步为 `1.0.157`，核对新版 crate 的 MIT 原文一致，不改变许可证正文或虚构版权人。
- 快捷键 IPC 集成测试原先在 `pause_hotkey` 请求发出后立即发送捕获事件，未等待后端确认与组件就绪。改为受控 Promise：先验证启动前事件被忽略，再等待确认和 `data-capture-ready` 后验证正常捕获；业务代码不改，不增加 sleep、重试或跳过测试。
- 收尾后定向测试 2 个文件、48 项通过；完整前端测试 239 个文件、3790 项通过。生产构建、ESLint（无错误，保留原有警告）、格式检查、全仓 typos、版本校验和 `git diff --check` 全部通过。
- 第二轮远端 CI 的完整 Windows MSVC Clippy 与 Rust 测试已成功；前端/Rust 安全检查、发布自动化校验成功。Linux 优化回归测试与 macOS runner 仍待完成，此记录不代表完整 CI 或正式发布成功，也不代表 Windows 实机音频和收费 OpenAI API 已验收。
