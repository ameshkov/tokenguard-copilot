import { describe, it, expect } from 'vitest';
import '../../test/chat-handler-test-helpers.js';
import { buildRequestHeaders } from './request-headers.js';

describe('buildRequestHeaders', () => {
  it('builds base request headers', () => {
    const headers = buildRequestHeaders({ apiKey: 'sk-test', version: '1.2.3' }, 'req-1', 'sess-1');

    expect(headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer sk-test',
      'User-Agent': 'TokenGuardCopilot/v1.2.3',
      'X-TokenGuard-Request-Id': 'req-1',
      'X-Session-Id': 'sess-1',
    });
  });

  it('adds X-Conversation-Id when conversationId is set', () => {
    const headers = buildRequestHeaders(
      { apiKey: 'sk-test', version: '1.2.3', conversationId: 'conv-123' },
      'req-1',
      'sess-1',
    );

    expect(headers['X-Conversation-Id']).toBe('conv-123');
  });

  it('omits X-Conversation-Id when conversationId is missing or empty', () => {
    const withoutId = buildRequestHeaders({ apiKey: 'sk-test' }, 'req-1', 'sess-1');
    const withEmptyId = buildRequestHeaders(
      { apiKey: 'sk-test', conversationId: '' },
      'req-1',
      'sess-1',
    );

    expect(withoutId['X-Conversation-Id']).toBeUndefined();
    expect(withEmptyId['X-Conversation-Id']).toBeUndefined();
  });
});
