import { buildUserAgent } from '../../utils/index.js';
import type { ChatContext } from './chat-types.js';

/**
 * Builds the HTTP headers for a chat completion request.
 *
 * The `X-Conversation-Id` header is added only when the
 * chat context has a conversation ID.
 *
 * @param ctx - Chat context with API key, version, and
 *   optional conversation ID.
 * @param requestId - Per-request correlation ID.
 * @param sessionId - Resolved sticky session ID.
 * @returns HTTP headers for the request.
 */
export function buildRequestHeaders(
  ctx: Pick<ChatContext, 'apiKey' | 'version' | 'conversationId'>,
  requestId: string,
  sessionId: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${ctx.apiKey}`,
    'User-Agent': buildUserAgent(ctx.version),
    'X-TokenGuard-Request-Id': requestId,
    'X-Session-Id': sessionId,
  };

  if (ctx.conversationId) {
    headers['X-Conversation-Id'] = ctx.conversationId;
  }

  return headers;
}
