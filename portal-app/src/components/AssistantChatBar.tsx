import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useExternalStoreRuntime,
  type AppendMessage,
  type ThreadMessageLike,
} from '@assistant-ui/react';
import { ArrowUp, MessageSquare, Plus, X } from 'lucide-react';
import {
  ApiError,
  getChatConversation,
  listChatConversations,
  sendChatMessage,
} from '../lib/api';
import type { ChatConversation, ChatMessageRow } from '../lib/types';

interface AssistantChatBarProps {
  token: string;
  jobId: string | null;
  jobLabel: string;
  pendingPrompt?: string | null;
  onPendingPromptConsumed?: () => void;
  draftPrompt?: string | null;
  onDraftPromptConsumed?: () => void;
  onClose?: () => void;
}

const STARTER_PROMPTS = [
  'Summarize what needs review',
  'Show top uncategorized vendors',
  'Check my billing summary',
  'List my active vendor rules',
];

function rowToThreadMessage(row: ChatMessageRow): ThreadMessageLike {
  return {
    id: String(row.id),
    role: row.role,
    content: [{ type: 'text', text: row.content }],
    createdAt: row.created_at ? new Date(row.created_at) : new Date(),
  };
}

const UserMessageView: React.FC = () => (
  <MessagePrimitive.Root className="aui-msg-user">
    <MessagePrimitive.Content />
  </MessagePrimitive.Root>
);

const AssistantMessageView: React.FC = () => (
  <MessagePrimitive.Root className="aui-msg-assistant">
    <MessagePrimitive.Content />
  </MessagePrimitive.Root>
);

export const AssistantChatBar: React.FC<AssistantChatBarProps> = ({
  token,
  jobId,
  jobLabel,
  pendingPrompt,
  onPendingPromptConsumed,
  draftPrompt,
  onDraftPromptConsumed,
  onClose,
}) => {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ThreadMessageLike[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUsageNote, setLastUsageNote] = useState<string | null>(null);

  const activeConvIdRef = useRef<string | null>(null);
  activeConvIdRef.current = activeConvId;
  const composerInputRef = useRef<HTMLTextAreaElement | null>(null);

  const refreshConversations = useCallback(async () => {
    try {
      const resp = await listChatConversations(token, jobId);
      setConversations(resp.conversations || []);
    } catch {
      // Keep UI usable even if conversation list fails transiently
    }
  }, [token, jobId]);

  const loadConversation = useCallback(
    async (convId: string) => {
      setLoadingThread(true);
      setError(null);
      try {
        const detail = await getChatConversation(token, convId);
        setActiveConvId(detail.conversation.id);
        setMessages((detail.messages || []).map(rowToThreadMessage));
        setLastUsageNote(null);
      } catch (err) {
        setError(err instanceof ApiError ? err.detail : 'Could not load conversation.');
      } finally {
        setLoadingThread(false);
      }
    },
    [token],
  );

  // Reset active thread when selected job changes
  useEffect(() => {
    setActiveConvId(null);
    setMessages([]);
    setLastUsageNote(null);
    setError(null);
    void refreshConversations();
  }, [jobId, refreshConversations]);

  const submitUserText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isRunning) return;

      setError(null);
      setIsRunning(true);

      const optimisticUser: ThreadMessageLike = {
        id: `local-user-${Date.now()}`,
        role: 'user',
        content: [{ type: 'text', text: trimmed }],
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, optimisticUser]);

      try {
        const resp = await sendChatMessage(token, {
          message: trimmed,
          conversation_id: activeConvIdRef.current,
          job_id: jobId,
        });

        setActiveConvId(resp.conversation_id);
        const assistantMsg: ThreadMessageLike = {
          id: `local-asst-${Date.now()}`,
          role: 'assistant',
          content: [{ type: 'text', text: resp.reply }],
          createdAt: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);

        if (resp.usage) {
          const cached = resp.usage.cache_read_tokens || 0;
          setLastUsageNote(
            cached > 0
              ? `Persisted thread · ${cached.toLocaleString()} cached tokens`
              : 'Persisted thread',
          );
        }

        void refreshConversations();
      } catch (err) {
        setError(err instanceof ApiError ? err.detail : 'Unable to send message.');
        // Roll back optimistic user bubble on hard failure so user can retry cleanly
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      } finally {
        setIsRunning(false);
      }
    },
    [isRunning, token, jobId, refreshConversations],
  );

  // Support external auto-send prompt triggers (e.g., "Add rule in chat" from My Rules tab)
  useEffect(() => {
    if (pendingPrompt && !isRunning) {
      onPendingPromptConsumed?.();
      void submitUserText(pendingPrompt);
    }
  }, [pendingPrompt, isRunning, onPendingPromptConsumed, submitUserText]);

  const onNew = useCallback(
    async (message: AppendMessage) => {
      const textParts = message.content
        .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
        .map((part) => part.text);
      const joined = textParts.join('\n').trim();
      if (!joined) return;
      await submitUserText(joined);
    },
    [submitUserText],
  );

  const runtime = useExternalStoreRuntime({
    isRunning,
    messages,
    convertMessage: (msg: ThreadMessageLike) => msg,
    onNew,
  });

  // Pre-fill composer WITHOUT auto-sending (0 LLM tokens until user adds nuance & sends)
  useEffect(() => {
    if (draftPrompt) {
      runtime.thread.composer.setText(draftPrompt);
      onDraftPromptConsumed?.();
      requestAnimationFrame(() => {
        const el = composerInputRef.current;
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      });
    }
  }, [draftPrompt, runtime, onDraftPromptConsumed]);

  const handleNewThread = useCallback(() => {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
    setLastUsageNote(null);
  }, []);

  const threadOptions = useMemo(() => conversations, [conversations]);

  return (
    <aside className="zeb-chat-aside" aria-label="ZeroEffortBooks Assistant">
      <div className="zeb-chat-header">
        <div className="zeb-chat-header-top">
          <div className="zeb-chat-title">
            <MessageSquare size={15} color="#1D5BFF" />
            <span>Portal Assistant</span>
            <span className="badge badge-blue" style={{ fontSize: 11 }}>
              {jobLabel}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleNewThread}
              title="Start a new conversation"
            >
              <Plus size={14} />
              New
            </button>
            {onClose && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClose}
                aria-label="Collapse assistant panel"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="zeb-chat-thread-controls">
          <select
            className="zeb-chat-thread-select"
            value={activeConvId || ''}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) {
                handleNewThread();
              } else {
                void loadConversation(val);
              }
            }}
            aria-label="Switch saved conversation thread"
          >
            <option value="">New conversation…</option>
            {threadOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title || `Thread ${c.id.slice(0, 8)}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          className="zeb-notice zeb-notice-navy"
          style={{ margin: '10px 14px 0', padding: '8px 10px', fontSize: 12.5 }}
          role="alert"
        >
          <span>{error}</span>
        </div>
      )}

      <AssistantRuntimeProvider runtime={runtime}>
        <ThreadPrimitive.Root className="aui-thread-root">
          <ThreadPrimitive.Viewport className="aui-thread-viewport">
            {loadingThread ? (
              <div className="aui-empty-state">
                <p className="aui-empty-sub">Loading saved thread…</p>
              </div>
            ) : (
              <>
                <ThreadPrimitive.Empty>
                  <div className="aui-empty-state">
                    <h2 className="aui-empty-heading">Ask about your books or rules</h2>
                    <p className="aui-empty-sub">
                      Scoped to {jobLabel}. Threads persist automatically to your account.
                    </p>
                    <div className="aui-starters">
                      {STARTER_PROMPTS.map((prompt) => (
                        <ThreadPrimitive.Suggestion
                          key={prompt}
                          prompt={prompt}
                          autoSend
                          className="aui-starter-btn"
                        >
                          {prompt}
                        </ThreadPrimitive.Suggestion>
                      ))}
                    </div>
                  </div>
                </ThreadPrimitive.Empty>

                <ThreadPrimitive.Messages
                  components={{
                    UserMessage: UserMessageView,
                    AssistantMessage: AssistantMessageView,
                  }}
                />

                {isRunning && (
                  <div className="aui-msg-assistant" style={{ opacity: 0.7 }}>
                    Thinking…
                  </div>
                )}
              </>
            )}
          </ThreadPrimitive.Viewport>

          <div className="aui-composer-wrap">
            <ComposerPrimitive.Root className="aui-composer">
              <ComposerPrimitive.Input
                ref={composerInputRef}
                className="aui-composer-input"
                placeholder="Ask to review vendors, add a rule, or check billing…"
                rows={1}
                disabled={isRunning}
              />
              <ComposerPrimitive.Send
                className="aui-composer-send"
                disabled={isRunning}
                aria-label="Send message"
              >
                <ArrowUp size={16} />
              </ComposerPrimitive.Send>
            </ComposerPrimitive.Root>
            <div className="zeb-chat-footer-note">
              <span>{lastUsageNote || 'Portal backend chat'}</span>
              <span>Tax-prep assistant</span>
            </div>
          </div>
        </ThreadPrimitive.Root>
      </AssistantRuntimeProvider>
    </aside>
  );
};
