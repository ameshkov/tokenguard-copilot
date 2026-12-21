# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [v1.8.0] - 2026-12-21

### Added

- Added the `X-Conversation-Id` request header when Copilot supplies the
  private `_conversationId` model option, so the backend can identify a
  conversation across turns and subagents.

### Changed

- Changed VS Code Marketplace and Open VSX publishing to use GitHub
  Actions OIDC trusted publishing, upgraded `@vscode/vsce` to 4.1.1
  and `ovsx` to 1.5.0.
- Refreshed the bundled models.dev snapshot (330 providers, 10628
  models) so model defaults — context and output limits, costs,
  capabilities, and reasoning effort options — stay current.

### Fixed

- Fixed chat completion requests failing with a 400 error from strict
  JSON parsers (e.g. vLLM/Rust serde) when the conversation history
  contains a string with an unpaired UTF-16 surrogate — which can
  happen when VS Code truncates a tool result in the middle of an
  astral character, keeping only half of its surrogate pair. String
  values in the request body are now serialized with unpaired
  surrogates replaced by U+FFFD, matching how VS Code itself
  sanitizes such strings for its built-in model endpoints.

## [v1.7.0] - 2026-10-08

### Changed

- Changed the reasoning cache retention from 24 hours to 30 days, so
  reasoning content is preserved when users return to older chats.
- Refreshed the bundled models.dev snapshot (226 providers, 8454
  models) so model defaults — context and output limits, costs,
  capabilities, and reasoning effort options — stay current.

## [v1.6.2] - 2026-09-23

### Changed

- The `fetch:models-dev` script now writes the bundled models.dev
  snapshot sorted alphabetically — providers and models within each
  provider — so future refreshes keep diffs minimal instead of
  reshuffling the whole file. The committed snapshot was refreshed
  from models.dev and re-sorted as part of this change.

## [v1.6.1] - 2026-08-30

### Fixed

- Fixed the Usage Stats model filter dropping everything after the
  first colon of a model ID, so Bedrock-style IDs like
  `us.anthropic.claude-haiku-...-v1:0` are now sent intact and match
  the records stored in the database.

## [v1.6.0] - 2026-08-30

### Added

- Sticky routing session header (`X-Session-Id`) on every chat completion
  request. The session id is minted before the first response (so the
  first request already carries it) and bound to the conversation
  fingerprint after the response, keeping it identical across turns of
  conversations that produce bindable responses and consistent with Chat
  Debug session attribution.

## [v1.5.0] - 2026-08-29

### Added

- Reasoning preservation is now enabled by default for every model, so
  reasoning tokens are kept across turns whenever the provider returns
  them.
- Prompt caching (`cacheControl`) is now enabled by default for Qwen
  models of version 3.7 or older, including models fetched from custom
  gateways that are absent from the bundled snapshot.

### Changed

- Bundled model defaults are now a snapshot of the
  [models.dev](https://models.dev) database, refreshed with the new
  `fetch:models-dev` script, replacing the previously hardcoded
  defaults file. Defaults are looked up by provider and now support
  OpenRouter `~`-prefixed "latest" aliases and the real
  `/api/v1/models` response shape.
- Removed bundled per-model presets that no longer have a source
  (injected `parallel_tool_calls: true`, `cacheControl`, and
  provider-specific reasoning effort bodies); reasoning effort maps
  now come from the provider's `/models` response and the per-model
  configuration.

### Fixed

- Restored toggle-only Qwen reasoning defaults, so Alibaba-style
  models still prefill `enable_thinking` / `preserve_thinking`
  request bodies, and fixed defaults from unrelated providers being
  misapplied.
- Fixed `pnpm run test:e2e` on macOS by bumping
  `@vscode/test-electron`, and made the E2E user-data directory a
  per-run temp folder so runs do not conflict or reuse stale state.
- Fixed the `fetch-models-dev` script crashing when no Prettier
  config can be resolved.

## [v1.4.0] - 2026-07-19

### Added

- Added Kimi K3 to model defaults.
- Chat Debug logs now attribute the source of each assistant message's
  reasoning — `cache` (injected from the SQLite reasoning cache) vs.
  `thinking-part` (extracted from VS Code `LanguageModelThinkingPart`
  metadata) — and render a structured summary of the reasoning fields
  (`reasoning_content`, `reasoning`, and each `reasoning_details`
  block's `type`, `index`, `format`, `signature`, and `id`). The same
  summary is rendered for the response reasoning, making signed
  `thinking` blocks auditable end to end.

### Fixed

- Fixed model pricing pre-filled from a provider's `/models` endpoint
  being off by a factor of 1,000,000. Per-token pricing values are now
  multiplied by 1,000,000 to match the "per 1M Tokens" label.
- Fixed preserved Anthropic (OpenRouter) `thinking` blocks being
  rejected with `Invalid signature in thinking block` on the next turn
  or when backfilled from the SQLite cache. Streamed
  `reasoning_details` deltas now merge into single signed blocks: the
  per-block `signature` (on the final chunk) and the detail's `index`,
  `format`, and `id` are carried through both the SQLite cache fallback
  and the thinking-part round-trip, and block matching is
  wildcard-aware (an exact pass runs first) so all fragments merge into
  one entry.

## [v1.3.1] - 2026-07-10

### Added

- Added GPT-5.6 Sol, Terra, and Luna to model defaults (272K context,
  $5/$30, $2.50/$15, and $1/$6 per 1M tokens respectively).

## [v1.3.0] - 2026-07-09

### Added

- Added Grok 4.5 to model defaults (xAI, 500K context, $2/$6 per 1M tokens).
- Added Hy3 to model defaults (Tencent, 262K context, $0.14/$0.58 per 1M tokens).

## [v1.2.12] - 2026-07-08

### Fixed

- Fixed "database is locked" error during extension startup by closing the
  database connection on initialization failure and adding a WAL checkpoint
  on startup to integrate orphaned journal state from prior crashes.

## [v1.2.11] - 2026-07-01

### Changed

- Added Sonnet 5 to model defaults.

## [v1.2.10] - 2026-06-23

### Changed

- Replaced the single-shot `fetchWithRetry` helper in `ChatHandler` with a
  generalised retryable-fetch module that retries transient network-level
  failures using exponential backoff with jitter, a 60s total deadline, and
  cancellation honoured at every stage.
- Refactored the code to have smaller files, functions, etc, enforced with
  ESLint.

## [v1.2.9] - 2026-06-17

### Changed

- The "Preserve Reasoning" checkbox is now checked by default when
  adding a new model for which no bundled model default is found,
  matching the behaviour of known models that omit the field.

## [v1.2.8] - 2026-06-16

### Changed

- Added `qwen3.7-plus` to model defaults
- Added `glm-5.2` to model defaults

## [v1.2.7] - 2026-06-12

### Changed

- Added `kimi-k2.7-code` to model defaults, fixed prices to match Moonshot API
- Reafactored code after introducing max-lines limits to the linter config

## [v1.2.6] - 2026-06-10

### Changed

- Reasoning preservation has been reworked — see
  [docs/reasoning.md](docs/reasoning.md) for details.
- Reasoning fields in API requests now only include the fields the
  server originally sent, instead of populating all three
  (`reasoning_content`, `reasoning`, `reasoning_details`) from a
  single value. This prevents fake reasoning fields from being injected
  into upstream requests and ensures compatibility with providers that
  reject unknown fields.
- Added model defaults for `mimo-v2.5-pro-ultraspeed` and `fable-5`.
- Extracted `translateMessages` and `mapRole` into a separate module,
  exported `OpenAIToolCall` from the chat-handler barrel, and split
  `chat-handler.test.ts` into four logical test files.

## [v1.2.5] - 2026-06-09

### Fixed

- An issue with reasoning preservation not working when content rules are
  applied.

## [v1.2.4] - 2026-06-03

### Changed

- Chat debug tree view items now display formatted timestamps
  (`2026-05-21 10:00:00`), request IDs as descriptions, and
  order numbers. "log(s)" renamed to "turn(s)" for session
  descriptions.
- `requestId` is now written to the metadata section of chat debug
  Markdown logs for easy correlation with HTTP headers and runtime
  log lines.

### Fixed

- Re-adding a previously removed model no longer fails with a
  primary key constraint violation. The stale soft-deleted row
  is reactivated instead of attempting a duplicate insert.

## [v1.2.3] - 2026-06-02

### Added

- `X-TokenGuard-Request-Id` header sent in chat completion requests,
  logged in debug logs, and included in error messages.
- Request ID is now generated per-chat-completion-request and
  propagated to the per-session debug Markdown file names for
  easy correlation between HTTP headers, runtime logs, debug
  files, and error messages.

### Fixed

- Chat completion `fetch` requests are now retried once on a
  transient network failure (e.g. `ETIMEDOUT` from undici's
  keep-alive pool handing out a half-dead connection), with the
  original failure logged at `warn` level. User-initiated
  cancellation is not retried.

## [v1.2.2] - 2026-06-02

### Changed

- User-Agent header for all HTTP requests sent by the extension is now
  `TokenGuardCopilot/v${version}`
- Chat completion error log and the per-session Chat Debug
  Markdown "Error" section now include the underlying network
  error cause (e.g. `code=ENOTFOUND`, `syscall=getaddrinfo`,
  `hostname=...`) instead of just `"fetch failed"`, making DNS,
  TCP, and TLS failures diagnosable from a single log line or
  debug file.

## [v1.2.1] - 2026-06-01

### Added

- Model defaults: added MiniMax-M3 model entry with vision support,
  reasoning effort, 512K context window, and pricing of $0.6/$2.4
  per 1M input/output tokens ($0.12 cached).

### Changed

- **`@types/vscode`**: Updated from `^1.116.0` to `^1.120.0` and
  minimum VS Code engine from `^1.116.0` to `^1.120.0` (closes #??).

### Fixed

- Reasoning effort picker is now visible for models added via
  TokenGuard Copilot.
- Fixed Usage Stats graph not filtering data when a model is selected
  without a provider
  ([#3](https://github.com/ameshkov/tokenguard-copilot/issues/3)).
- Fixed model sampling parameter inputs (temperature, top_p,
  frequency_penalty, presence_penalty) rejecting arbitrary
  floating-point values like `0.95` due to restrictive `step="0.1"`
  attribute
  ([#1](https://github.com/ameshkov/tokenguard-copilot/issues/1)).
- Fixed model context size displayed in Copilot Chat model picker
  being inflated (context window + output tokens instead of just
  context window). `maxInputTokens` was incorrectly set to the full
  context window; it is now correctly computed as
  `maxContextWindowTokens - maxOutputTokens`
  ([#2](https://github.com/ameshkov/tokenguard-copilot/issues/2)).

## [v1.2.0] - 2026-05-31

### Added

- Content Rules: regex-based message transformation engine. Rules can
  match on role, message number, model/content patterns, and tool
  presence, then apply regex substitutions to chat messages. Includes
  a management UI in the settings webview, database persistence, and
  full documentation.

### Fixed

- Streaming chat handler now reports `LanguageModelThinkingPart`
  before `LanguageModelTextPart` within each SSE chunk, consistent
  with the non-streaming path.
- Chat Debug logs now include tool parameter schemas (`parameters`)
  and workspace folder paths (`workspaces` field) in metadata.
- Error messages from failed HTTP responses are now truncated to 128
  characters to prevent large gateway HTML pages from polluting the
  error display. The full response body is still logged to the output
  channel for debugging.
- Fixed "database is locked" error by setting `PRAGMA busy_timeout`
  (5-second wait) on the SQLite connection, and wrapping usage
  recording and reasoning cache writes in try-catch so that
  transient DB lock contention does not crash chat responses.

## [v1.1.0] - 2026-05-29

### Changed

- Improved logging in cleanup services: `ChatDebugCleanupService` and
  `ReasoningCacheCleanupService` now log starting and completion messages at
  `debug` level, and `ChatDebugCleanupService` logs individual session
  deletions and a summary with counts.
- Usage stats chart tooltip now shows a per-component cost breakdown (prompt,
  cached, completion) instead of a single total, and correctly aggregates
  costs across all models for the hovered date.

## [v1.0.0] - 2026-05-29

### Added

- First release of the extension that registers third-party OpenAI-compatible
  language models in VS Code Copilot Chat via the `languageModelChatProvider`
  API.
- Provider management — add, edit, and delete OpenAI-compatible API endpoints
  with API keys stored in VS Code SecretStorage.
- Model registry — discover models from the provider’s `/models` endpoint and
  register them so they appear in the Copilot Chat model picker.
- Chat completion with streaming, tool-call forwarding, reasoning/thinking
  parts, and cache control.
- Token counting using the `o200k_base` tiktoken encoding.
- Per-model usage tracking with daily token aggregation and estimated cost
  calculation.
- Bundled defaults database for 35+ models (DeepSeek, Qwen, Claude, GPT, Kimi,
  GLM, Minimax and others) for auto-filling model configuration.
- Custom fields support for injecting arbitrary parameters into chat completion
  request bodies.
- Reasoning cache that preserves chain-of-thought content across multi-turn
  conversations.
- Settings webview panel (React) for managing providers, models, debug logging,
  and usage statistics.
- Status bar indicator showing provider count and token usage.
- Chat debug logging with per-session Markdown files and a tree view in the
  Explorer sidebar.
- SQLite persistence via `node:sqlite` and Drizzle ORM.

[unreleased]: https://github.com/ameshkov/tokenguard-copilot/compare/v1.8.0...HEAD
[v1.8.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.8.0
[v1.7.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.7.0
[v1.6.2]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.6.2
[v1.6.1]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.6.1
[v1.6.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.6.0
[v1.5.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.5.0
[v1.4.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.4.0
[v1.3.1]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.3.1
[v1.3.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.3.0
[v1.2.12]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.12
[v1.2.11]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.11
[v1.2.10]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.10
[v1.2.9]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.9
[v1.2.8]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.8
[v1.2.7]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.7
[v1.2.6]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.6
[v1.2.5]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.5
[v1.2.4]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.4
[v1.2.3]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.3
[v1.2.2]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.2
[v1.2.1]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.1
[v1.2.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.2.0
[v1.1.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.1.0
[v1.0.0]: https://github.com/ameshkov/tokenguard-copilot/releases/tag/v1.0.0
