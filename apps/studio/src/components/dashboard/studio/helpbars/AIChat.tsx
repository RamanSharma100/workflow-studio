import { useState, useRef, useEffect } from 'react';
import {
  FaPaperPlane,
  FaRobot,
  FaCircleNotch,
  FaMagic,
  FaTrash,
  FaLayerGroup,
  FaExchangeAlt,
  FaThumbsUp,
  FaThumbsDown,
  FaComment,
  FaWrench,
  FaSyncAlt,
  FaQuestionCircle,
} from 'react-icons/fa';
import clsx from 'clsx';
import useWorkflow from '@/hooks/useWorkflow';
import useToast from '@/hooks/useToast';
import useAPI from '@/hooks/useAPI';
import { PRESET_PROMPTS } from '@/data/templates';
import { AIService, type ChatMode } from '@/services/ai.service';
import {
  appendGraphSteps,
  computeStepDiff,
  normalizeAndValidateAISteps,
  parseAIChatResponse,
  treeToGraph,
  type StepDiff,
} from '@/utils';



type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isAction?: boolean;
  diffSummary?: StepDiff;
  followUpQuestions?: string[];
  needsClarification?: boolean;
  feedback?: 'like' | 'dislike';
  userComment?: string;
};

const DEFAULT_MESSAGE: Message = {
  id: '1',
  role: 'assistant',
  content:
    "Hello! I'm your Workflow AI powered by Gemini. Type any instruction (e.g. 'Log into Amazon and check order status') or click a quick prompt template below to build the nodes.",
};

const AIChat = () => {
  const toast = useToast();
  const api = useAPI(true);
  const {
    state: {
      workflow,
      executionLogs,
    },
    dispatch,
  } = useWorkflow();
  const steps = workflow?.steps || [];
  const recentErrorLogs = (executionLogs || [])
    .filter((log) => log.level === 'error')
    .slice(-5)
    .map((log) => log.message);
  const workflowId = workflow?.id || 'default';
  const storageKey = `workflow-studio:chat:${workflowId}`;

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load chat history:', e);
    }
    return [DEFAULT_MESSAGE];
  });

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [targetMode, setTargetMode] = useState<ChatMode>('replace');
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [showCommentInput, setShowCommentInput] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persist messages to localStorage whenever messages update
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch (e) {
      console.error('Failed to save chat history:', e);
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, statusMessage]);

  const handleFeedback = (id: string, type: 'like' | 'dislike') => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === id
          ? { ...msg, feedback: msg.feedback === type ? undefined : type }
          : msg,
      ),
    );
    toast.success(type === 'like' ? 'Upvoted response 👍' : 'Downvoted response 👎');
  };

  const handleCommentSubmit = (id: string) => {
    const comment = commentMap[id]?.trim();
    if (comment) {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === id ? { ...msg, userComment: comment } : msg)),
      );
      toast.success('Feedback comment saved!');
      setShowCommentInput((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleClearHistory = () => {
    setMessages([DEFAULT_MESSAGE]);
    try {
      localStorage.removeItem(storageKey);
    } catch (e) {
      console.error(e);
    }
    toast.info('Chat history cleared');
  };

  const sendPrompt = async (promptText: string, modeOverride?: ChatMode) => {
    if (!promptText.trim() || isLoading) return;

    const effectiveMode = modeOverride ?? targetMode;
    if (modeOverride && modeOverride !== targetMode) {
      setTargetMode(modeOverride);
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: promptText,
    };

    const historyPayload = messages
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setStatusMessage('Reading canvas workflow steps...');

    try {
      await new Promise((resolve) => setTimeout(resolve, 150));
      setStatusMessage('Contacting Gemini Copilot...');

      const functionalSteps = steps.filter((s) => s.domain !== 'terminal');

      const rawResponse = await AIService.chat(
        api,
        promptText,
        {
          name: workflow?.name,
          steps: functionalSteps,
          variables: workflow?.variables,
        },
        {
          mode: effectiveMode,
          history: historyPayload,
          executionErrors:
            effectiveMode === 'update' || recentErrorLogs.length > 0
              ? recentErrorLogs
              : undefined,
        },
      );
      const resData = parseAIChatResponse(rawResponse);

      setStatusMessage('Formatting automation step graph...');

      const stepsList = resData.steps;
      let formattedSteps: ReturnType<typeof normalizeAndValidateAISteps> = [];
      let diffSummary: StepDiff | undefined;

      if (stepsList.length > 0) {
        setStatusMessage('Calculating step changes & diff...');
        formattedSteps = normalizeAndValidateAISteps(stepsList);

        diffSummary = computeStepDiff(steps, formattedSteps);
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: resData.content || 'Generated automation steps!',
        isAction: resData.hasAction,
        diffSummary: stepsList.length > 0 ? diffSummary : undefined,
        followUpQuestions: resData.followUpQuestions,
        needsClarification: resData.needsClarification,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (formattedSteps.length > 0) {
        setStatusMessage('Applying node updates to canvas...');
        if (effectiveMode === 'append') {
          const { steps: newSteps, edges: newEdges } = appendGraphSteps(
            steps,
            (workflow as any).edges || [],
            formattedSteps,
          );
          dispatch({
            type: 'UPDATE_GRAPH',
            payload: { steps: newSteps, edges: newEdges },
          });
          toast.success(`✨ Appended ${formattedSteps.length} nodes to current workflow!`);
        } else if (
          effectiveMode === 'update' &&
          functionalSteps.length >= 3 &&
          formattedSteps.length < Math.ceil(functionalSteps.length / 2) &&
          !/delete|remove|clear|shorten/i.test(promptText)
        ) {
          // Guard against partial AI responses wiping out existing steps in Update mode
          const { steps: newSteps, edges: newEdges } = appendGraphSteps(
            steps,
            (workflow as any).edges || [],
            formattedSteps,
          );
          dispatch({
            type: 'UPDATE_GRAPH',
            payload: { steps: newSteps, edges: newEdges },
          });
          toast.info(
            `Added ${formattedSteps.length} updated step(s) while preserving your existing workflow!`,
          );
        } else {
          const { steps: newSteps, edges: newEdges } = treeToGraph(
            formattedSteps,
            [],
          );
          dispatch({
            type: 'UPDATE_GRAPH',
            payload: { steps: newSteps, edges: newEdges },
          });
          toast.success(
            effectiveMode === 'update'
              ? `✨ Updated current workflow (${newSteps.length} nodes)!`
              : `✨ Replaced canvas with ${newSteps.length}-node workflow!`,
          );
        }
      }
    } catch {
      toast.error('AI Assistant is offline. Please check the Go API server.');
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content:
            '⚠️ Failed to connect to Gemini AI API. Please verify GEMINI_API_KEY in apps/api/.env and ensure the backend server is running.',
        },
      ]);
    } finally {
      setIsLoading(false);
      setStatusMessage('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface/50 backdrop-blur-md border-l border-border">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-violet-500/10 text-violet-500">
            <FaRobot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-text truncate max-w-[180px]" title={workflow?.name || 'Workflow AI Copilot'}>
              {workflow?.name ? `${workflow.name}` : 'Workflow AI Copilot'}
            </h3>
            <p className="text-[10px] text-text-muted">
              {workflow?.name ? 'Active Copilot Session' : 'Powered by Gemini 3.6 Flash'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClearHistory}
          className="p-2 rounded-xl hover:bg-surface text-text-muted hover:text-red-500 transition-colors cursor-pointer"
          title="Clear Chat History">
          <FaTrash className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={clsx(
              'flex flex-col max-w-[90%]',
              msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start',
            )}>
            <span className="text-[9px] font-bold uppercase tracking-wider text-text-muted mb-1 px-1">
              {msg.role === 'user' ? 'You' : 'Workflow AI'}
            </span>
            <div
              className={clsx(
                'p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm flex flex-col gap-2.5 w-full',
                msg.role === 'user'
                  ? 'bg-violet-600 text-white rounded-tr-none'
                  : 'bg-surface border border-border text-text rounded-tl-none',
              )}>
              <div>{msg.content}</div>

              {/* Copilot Change Summary Breakdown */}
              {msg.diffSummary && (
                <div className="mt-1 p-3 bg-violet-500/10 border border-violet-500/20 rounded-xl text-xs space-y-2 text-text">
                  <div className="font-bold text-violet-400 flex items-center gap-1.5 border-b border-violet-500/20 pb-1.5">
                    <FaExchangeAlt className="w-3.5 h-3.5" />
                    <span>Copilot Change Summary ({msg.diffSummary.totalNew} Total Nodes)</span>
                  </div>

                  {msg.diffSummary.added.length > 0 && (
                    <div className="text-[11px] text-emerald-400">
                      <span className="font-bold">➕ Added Nodes ({msg.diffSummary.added.length}):</span>{' '}
                      {msg.diffSummary.added.join(', ')}
                    </div>
                  )}

                  {msg.diffSummary.modified.length > 0 && (
                    <div className="text-[11px] text-amber-400">
                      <span className="font-bold">✏️ Modified Configs ({msg.diffSummary.modified.length}):</span>{' '}
                      {msg.diffSummary.modified.join(', ')}
                    </div>
                  )}

                  {msg.diffSummary.removed.length > 0 && (
                    <div className="text-[11px] text-red-400">
                      <span className="font-bold">🗑️ Removed Nodes ({msg.diffSummary.removed.length}):</span>{' '}
                      {msg.diffSummary.removed.join(', ')}
                    </div>
                  )}
                </div>
              )}

              {/* Follow-up Questions / Next Steps (Claude-style) */}
              {msg.role === 'assistant' &&
                msg.followUpQuestions &&
                msg.followUpQuestions.length > 0 && (
                  <div className="mt-1 p-2.5 rounded-xl bg-bg/60 border border-border/70 space-y-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-400">
                      <FaQuestionCircle className="w-3 h-3" />
                      <span>
                        {msg.needsClarification
                          ? 'Clarifying Questions'
                          : 'Suggested Follow-ups'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.followUpQuestions.map((question, idx) => (
                        <button
                          key={`${msg.id}-fq-${idx}`}
                          type="button"
                          disabled={isLoading}
                          onClick={() => sendPrompt(question)}
                          className="text-left px-2.5 py-1.5 rounded-lg bg-surface hover:bg-violet-500/15 border border-border hover:border-violet-500/40 text-[11px] text-text transition-all cursor-pointer">
                          {question}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {/* Persistent Feedback Controls & Badges */}
              {msg.role === 'assistant' && (
                <div className="mt-1 pt-2 border-t border-border/40 flex flex-col gap-1.5 w-full text-text-muted">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleFeedback(msg.id, 'like')}
                        className={clsx(
                          'px-2 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-bold',
                          msg.feedback === 'like'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'hover:bg-surface text-text-muted hover:text-emerald-400',
                        )}
                        title="Like response">
                        <FaThumbsUp className="w-3 h-3" />
                        <span>{msg.feedback === 'like' ? 'Upvoted' : ''}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(msg.id, 'dislike')}
                        className={clsx(
                          'px-2 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-bold',
                          msg.feedback === 'dislike'
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'hover:bg-surface text-text-muted hover:text-rose-400',
                        )}
                        title="Dislike response">
                        <FaThumbsDown className="w-3 h-3" />
                        <span>{msg.feedback === 'dislike' ? 'Downvoted' : ''}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCommentInput((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))}
                        className={clsx(
                          'px-2 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-bold',
                          msg.userComment
                            ? 'bg-violet-500/15 text-violet-400 border border-violet-500/30'
                            : 'hover:bg-surface text-text-muted hover:text-violet-400',
                        )}
                        title="Add or edit comment">
                        <FaComment className="w-3 h-3" />
                        <span>{msg.userComment ? 'Commented' : 'Comment'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Saved Persistent Comment Display */}
                  {msg.userComment && (
                    <div className="p-2 rounded-xl bg-bg/80 border border-border text-[11px] text-text flex items-start gap-1.5 shadow-inner">
                      <span className="font-bold text-violet-400 shrink-0">Your Comment:</span>
                      <span className="text-text-muted italic flex-1 break-words">"{msg.userComment}"</span>
                    </div>
                  )}
                </div>
              )}

              {showCommentInput[msg.id] && (
                <div className="mt-1 flex items-center gap-1.5 w-full">
                  <input
                    type="text"
                    value={commentMap[msg.id] || msg.userComment || ''}
                    onChange={(e) => setCommentMap((prev) => ({ ...prev, [msg.id]: e.target.value }))}
                    placeholder="Type feedback comment..."
                    className="flex-1 bg-bg border border-border rounded-lg px-2.5 py-1 text-[11px] text-text outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleCommentSubmit(msg.id)}
                    className="px-2.5 py-1 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-[10px] font-bold cursor-pointer">
                    Submit
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Real-time Progress Status Indicator */}
        {isLoading && (
          <div className="flex items-center gap-2.5 text-xs text-text-muted p-3 bg-surface/60 rounded-2xl border border-violet-500/20 animate-pulse">
            <FaCircleNotch className="animate-spin w-4 h-4 text-violet-500" />
            <div className="flex flex-col">
              <span className="font-bold text-violet-400">{statusMessage || 'Analyzing workflow context...'}</span>
              <span className="text-[10px] text-text-muted">Gemini Copilot actively processing</span>
            </div>
          </div>
        )}
      </div>

      {/* AI Quick Repair / Loop Actions */}
      {(recentErrorLogs.length > 0 || steps.length > 2) && (
        <div className="px-4 py-2 border-t border-border/50 bg-bg/80 flex flex-wrap items-center gap-1.5">
          {recentErrorLogs.length > 0 && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                sendPrompt(
                  'Fix the execution errors in the current workflow and update the broken steps.',
                  'update',
                )
              }
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-[10px] font-bold text-red-400 transition-all cursor-pointer">
              <FaWrench className="w-2.5 h-2.5" />
              <span>Fix {recentErrorLogs.length} Error{recentErrorLogs.length > 1 ? 's' : ''} with AI</span>
            </button>
          )}
          {steps.length > 2 && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                sendPrompt(
                  'Update the current workflow to add a pagination loop (logic.loop) where needed so it handles multiple pages cleanly.',
                  'update',
                )
              }
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/30 text-[10px] font-bold text-violet-400 transition-all cursor-pointer">
              <FaSyncAlt className="w-2.5 h-2.5" />
              <span>Add Pagination Loop</span>
            </button>
          )}
        </div>
      )}

      {/* Target Canvas Mode Selector */}
      <div className="px-4 py-2 border-t border-border/50 bg-bg/70 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-text-muted flex items-center gap-1.5 shrink-0">
          <FaLayerGroup className="w-3 h-3 text-violet-500" />
          Mode:
        </span>
        <div className="flex items-center gap-1 bg-surface p-1 rounded-xl border border-border">
          <button
            type="button"
            onClick={() => setTargetMode('replace')}
            className={clsx(
              'px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer',
              targetMode === 'replace'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-text-muted hover:text-text',
            )}>
            Replace
          </button>
          <button
            type="button"
            onClick={() => setTargetMode('append')}
            className={clsx(
              'px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer',
              targetMode === 'append'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-text-muted hover:text-text',
            )}>
            Append
          </button>
          <button
            type="button"
            onClick={() => setTargetMode('update')}
            className={clsx(
              'px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer',
              targetMode === 'update'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-text-muted hover:text-text',
            )}>
            Update / Fix
          </button>
        </div>
      </div>

      {/* Collapsible Templates Bar */}
      <div className="px-4 py-2 border-t border-border/50 bg-bg/50">
        <button
          type="button"
          onClick={() => setShowTemplates((prev) => !prev)}
          className="flex items-center gap-1.5 text-[11px] font-bold text-violet-500 hover:text-violet-400 transition-colors cursor-pointer">
          <FaMagic className="w-3 h-3" />
          <span>{showTemplates ? 'Hide Quick Prompts' : 'Show Quick Prompts'}</span>
        </button>

        {showTemplates && (
          <div className="mt-2.5 flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
            {PRESET_PROMPTS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => sendPrompt(preset.prompt)}
                disabled={isLoading}
                className="text-left p-2 rounded-xl bg-surface hover:bg-violet-500/10 border border-border text-[11px] text-text transition-all truncate cursor-pointer">
                <span className="font-bold text-violet-500 mr-1.5">{preset.title}:</span>
                <span className="text-text-muted">{preset.prompt}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-3 border-t border-border flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            targetMode === 'update'
              ? 'Describe what to fix, update, or loop...'
              : 'Ask AI to build or refine workflow...'
          }
          disabled={isLoading}
          className="flex-1 bg-bg border border-border rounded-xl px-3.5 py-2 text-xs text-text placeholder:text-text-subtle focus:outline-none focus:ring-2 focus:ring-violet-500/30"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white transition-all shadow-sm cursor-pointer">
          <FaPaperPlane className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};

export default AIChat;
