import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Model, Provider } from '../../db/index.js';
import type { ChatDebugLogger } from '../../services/chat-debug-logger/index.js';
import type { ChatContext } from '../../services/chat-handler/index.js';
import type { SessionTracker } from '../../services/session-tracker/index.js';
import type { TokenCounter } from '../../services/token-counter/index.js';
import type { ReasoningCacheService } from '../../services/reasoning-cache/index.js';
import type { UsageTracker } from '../../services/usage-tracker/index.js';
import type { ContentRulesService } from '../../services/content-rules/index.js';
import type { ChatModelProviderDeps, ModelMapEntry } from './chat-model-provider.js';
import { createMockLogger } from '../../test/mock-logger.js';
import type {
  CancellationToken,
  EventEmitter,
  LanguageModelChatInformation,
  LanguageModelChatProvider,
  LanguageModelChatRequestMessage,
  PrepareLanguageModelChatModelOptions,
  Progress,
  ProvideLanguageModelChatResponseOptions,
  SecretStorage,
} from 'vscode';

const mockRegister = vi.hoisted(() =>
  vi.fn<
    (vendor: string, provider: LanguageModelChatProvider) => { dispose: ReturnType<typeof vi.fn> }
  >(() => ({
    dispose: vi.fn(),
  })),
);

const mockHandle = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockCtx = vi.hoisted(() => ({ current: undefined as unknown }));

vi.mock('vscode', () => ({
  EventEmitter: class {
    private handlers: (() => void)[] = [];
    event = (handler: () => void) => {
      this.handlers.push(handler);
      return { dispose: () => {} };
    };
    fire() {
      for (const h of this.handlers) h();
    }
    dispose() {}
  },
  lm: {
    registerLanguageModelChatProvider: mockRegister,
  },
  LanguageModelChatToolMode: {
    Auto: 1,
    Required: 2,
  },
  workspace: {
    workspaceFolders: [{ uri: { toString: () => 'file:///workspace' } }],
  },
}));

vi.mock('../../services/chat-handler/index.js', () => {
  return {
    ChatHandler: class {
      constructor(ctx: unknown) {
        mockCtx.current = ctx;
      }
      handle = mockHandle;
    },
  };
});

import { ChatModelProvider } from './chat-model-provider.js';

describe('ChatModelProvider', () => {
  let deps: ChatModelProviderDeps;
  let model: Model;
  let provider: Provider;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockCtx.current = undefined;
    mockHandle.mockResolvedValue(undefined);

    model = {
      id: 'gpt-4o',
      providerId: 'provider-1',
      displayName: 'GPT-4o',
      maxContextWindowTokens: 128000,
      maxOutputTokens: 16384,
      streaming: 1,
      vision: 0,
      enabled: 1,
      removed: 0,
      temperature: null,
      topP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      defaultReasoningEffort: null,
      reasoningEffortMap: null,
      preserveReasoning: 0,
      inputCostPer1m: null,
      outputCostPer1m: null,
      cachedInputCostPer1m: null,
      cacheControl: null,
      customFields: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as Model;

    provider = {
      id: 'provider-1',
      name: 'TestProvider',
      baseUrl: 'https://api.test.com/v1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as Provider;

    const modelMap = new Map<string, ModelMapEntry>();
    modelMap.set('tokenguard-copilot.TestProvider.gpt-4o', {
      model,
      provider,
    });

    const chatInfos = [
      {
        id: 'tokenguard-copilot.TestProvider.gpt-4o',
        name: 'GPT-4o',
        family: 'gpt-4o',
        version: 'gpt-4o',
        maxInputTokens: 128000,
        maxOutputTokens: 16384,
        capabilities: {
          toolCalling: true,
          imageInput: false,
        },
      },
    ] as unknown as LanguageModelChatInformation[];

    const vscodeModule = await import('vscode');
    const chatInfoEmitter = new vscodeModule.EventEmitter() as unknown as EventEmitter<void>;

    deps = {
      modelMap,
      chatInfos,
      chatInfoEmitter,
      secrets: {
        get: vi.fn().mockResolvedValue('test-key'),
        store: vi.fn(),
        delete: vi.fn(),
        onDidChange: vi.fn(),
      } as unknown as SecretStorage,
      chatDebugLogger: {
        logRequest: vi.fn(),
      } as unknown as ChatDebugLogger,
      sessionTracker: {
        resolveSession: vi.fn(() => ({ sessionId: 'test-session-id', isNew: true })),
        bindFingerprint: vi.fn(),
        clearMappings: vi.fn(),
      } as unknown as SessionTracker,
      tokenCounter: {
        countTokens: vi.fn().mockResolvedValue(42),
        countMessageTokens: vi.fn().mockResolvedValue(10),
      } as unknown as TokenCounter,
      reasoningCacheService: {
        backfillReasoning: vi.fn(),
        cacheReasoning: vi.fn(),
      } as unknown as ReasoningCacheService,
      usageTracker: {
        recordUsage: vi.fn(),
        recordError: vi.fn(),
      } as unknown as UsageTracker,
      contentRulesService: {
        applyRules: vi.fn().mockReturnValue({
          messages: [],
          ruleResults: [],
        }),
      } as unknown as ContentRulesService,
      logger: createMockLogger(),
      version: '0.0.0-test',
    };
  });

  it('calls registerLanguageModelChatProvider with correct vendor', () => {
    ChatModelProvider.register(deps);

    expect(mockRegister).toHaveBeenCalledOnce();
    expect(mockRegister).toHaveBeenCalledWith(
      'tokenguard-copilot',
      expect.objectContaining({
        provideLanguageModelChatInformation: expect.any(Function),
        provideLanguageModelChatResponse: expect.any(Function),
        provideTokenCount: expect.any(Function),
      }),
    );
  });

  it('returns a disposable', () => {
    const disposable = ChatModelProvider.register(deps);

    expect(disposable).toBeDefined();
    expect(disposable.dispose).toBeDefined();
  });

  it('provideLanguageModelChatInformation returns the chat infos list', () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const infos = registeredProvider.provideLanguageModelChatInformation(
      {} as PrepareLanguageModelChatModelOptions,
      null as unknown as CancellationToken,
    );
    expect(infos).toEqual(deps.chatInfos);
  });

  it('provideLanguageModelChatResponse dispatches to ChatHandler', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.TestProvider.gpt-4o',
    } as LanguageModelChatInformation;
    const messages: LanguageModelChatRequestMessage[] = [];
    const options = {
      tools: [],
      toolMode: 1,
    } as unknown as ProvideLanguageModelChatResponseOptions;
    const progress = {
      report: vi.fn(),
    } as unknown as Progress<unknown>;
    const token = {
      isCancellationRequested: false,
      onCancellationRequested: vi.fn(),
    } as unknown as CancellationToken;

    await registeredProvider.provideLanguageModelChatResponse(
      modelInfo,
      messages,
      options,
      progress,
      token,
    );

    expect(mockHandle).toHaveBeenCalledOnce();
  });

  it('passes modelOptions._conversationId into ChatContext', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.TestProvider.gpt-4o',
    } as LanguageModelChatInformation;
    const options = {
      tools: [],
      toolMode: 1,
      modelOptions: { _conversationId: 'conversation-123' },
    } as unknown as ProvideLanguageModelChatResponseOptions;

    await registeredProvider.provideLanguageModelChatResponse(
      modelInfo,
      [],
      options,
      { report: vi.fn() } as unknown as Progress<unknown>,
      {
        isCancellationRequested: false,
        onCancellationRequested: vi.fn(),
      } as unknown as CancellationToken,
    );

    expect((mockCtx.current as ChatContext).conversationId).toBe('conversation-123');
  });

  it('ignores empty or non-string modelOptions._conversationId', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.TestProvider.gpt-4o',
    } as LanguageModelChatInformation;

    for (const value of ['', 42, null]) {
      await registeredProvider.provideLanguageModelChatResponse(
        modelInfo,
        [],
        {
          tools: [],
          toolMode: 1,
          modelOptions: { _conversationId: value },
        } as unknown as ProvideLanguageModelChatResponseOptions,
        { report: vi.fn() } as unknown as Progress<unknown>,
        {
          isCancellationRequested: false,
          onCancellationRequested: vi.fn(),
        } as unknown as CancellationToken,
      );

      expect((mockCtx.current as ChatContext).conversationId).toBeUndefined();
    }
  });

  it('provideLanguageModelChatResponse throws for unknown model', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.Unknown.model',
    } as LanguageModelChatInformation;

    await expect(
      registeredProvider.provideLanguageModelChatResponse(
        modelInfo,
        [],
        {
          tools: [],
          toolMode: 1,
        } as unknown as ProvideLanguageModelChatResponseOptions,
        { report: vi.fn() } as unknown as Progress<unknown>,
        {
          isCancellationRequested: false,
          onCancellationRequested: vi.fn(),
        } as unknown as CancellationToken,
      ),
    ).rejects.toThrow('Unknown model');
  });

  it('records error on handler failure', async () => {
    mockHandle.mockRejectedValue(new Error('API error'));
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.TestProvider.gpt-4o',
    } as LanguageModelChatInformation;

    await expect(
      registeredProvider.provideLanguageModelChatResponse(
        modelInfo,
        [],
        {
          tools: [],
          toolMode: 1,
        } as unknown as ProvideLanguageModelChatResponseOptions,
        { report: vi.fn() } as unknown as Progress<unknown>,
        {
          isCancellationRequested: false,
          onCancellationRequested: vi.fn(),
        } as unknown as CancellationToken,
      ),
    ).rejects.toThrow('API error');

    expect(deps.usageTracker.recordError).toHaveBeenCalledWith('provider-1', 'gpt-4o');
  });

  it('records successful usage after handler completes', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.TestProvider.gpt-4o',
    } as LanguageModelChatInformation;

    await registeredProvider.provideLanguageModelChatResponse(
      modelInfo,
      [],
      {
        tools: [],
        toolMode: 1,
      } as unknown as ProvideLanguageModelChatResponseOptions,
      { report: vi.fn() } as unknown as Progress<unknown>,
      {
        isCancellationRequested: false,
        onCancellationRequested: vi.fn(),
      } as unknown as CancellationToken,
    );

    expect(deps.usageTracker.recordUsage).toHaveBeenCalledWith(
      'provider-1',
      'gpt-4o',
      expect.objectContaining({ success: true }),
    );
  });

  it('provideTokenCount calls countTokens for string input', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const result = await registeredProvider.provideTokenCount!(
      {
        id: 'test',
      } as LanguageModelChatInformation,
      'Hello world',
      null as unknown as CancellationToken,
    );
    expect(result).toBe(42);
    expect(deps.tokenCounter.countTokens).toHaveBeenCalledWith('Hello world');
  });

  it('provideTokenCount calls countMessageTokens for message input', async () => {
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const msg = { role: 1, content: [], name: undefined };
    const result = await registeredProvider.provideTokenCount!(
      {
        id: 'test',
      } as LanguageModelChatInformation,
      msg as unknown as LanguageModelChatRequestMessage,
      null as unknown as CancellationToken,
    );
    expect(result).toBe(10);
    expect(deps.tokenCounter.countMessageTokens).toHaveBeenCalledWith(msg);
  });

  it('handles empty model map without errors', () => {
    deps.modelMap = new Map();
    deps.chatInfos = [];

    const disposable = ChatModelProvider.register(deps);

    expect(disposable).toBeDefined();

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const infos = registeredProvider.provideLanguageModelChatInformation(
      {} as PrepareLanguageModelChatModelOptions,
      null as unknown as CancellationToken,
    );
    expect(infos).toHaveLength(0);
  });

  it('handles null API key gracefully', async () => {
    vi.mocked(deps.secrets.get as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    ChatModelProvider.register(deps);

    const registeredProvider = mockRegister.mock.calls[0]![1]!;
    const modelInfo = {
      id: 'tokenguard-copilot.TestProvider.gpt-4o',
    } as LanguageModelChatInformation;

    // Should not throw — empty string is used as fallback
    await registeredProvider.provideLanguageModelChatResponse(
      modelInfo,
      [],
      {
        tools: [],
        toolMode: 1,
      } as unknown as ProvideLanguageModelChatResponseOptions,
      { report: vi.fn() } as unknown as Progress<unknown>,
      {
        isCancellationRequested: false,
        onCancellationRequested: vi.fn(),
      } as unknown as CancellationToken,
    );

    expect(mockHandle).toHaveBeenCalledOnce();
  });
});
