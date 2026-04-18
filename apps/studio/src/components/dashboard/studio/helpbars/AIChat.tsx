import { useState, useRef, useEffect } from 'react';
import { FaPaperPlane, FaRobot, FaCircleNotch } from 'react-icons/fa';

import clsx from 'clsx';
import useWorkflow from '@/hooks/useWorkflow';
import useToast from '@/hooks/useToast';
import useAPI from '@/hooks/useAPI';
import { TreeArrayHelpers } from '@/utils';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isAction?: boolean;
};

const AIChat = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        "Hello! I'm your Workflow AI. Describe what you'd like to automate, and I'll help you build the nodes.",
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const api = useAPI(true);
  const {
    state: {
      workflow: { steps },
    },
    dispatch,
  } = useWorkflow();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await api.post('/chat/gemini', { message: input });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data.content,
        isAction: response.data.hasAction,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (response.data.steps && response.data.steps.length > 0) {
        toast.success('AI suggested new workflow steps!');

        let currentSteps = [...steps];
        for (const stepData of response.data.steps) {
          const newStep = {
            id: Math.random().toString(36).substr(2, 9),
            ...stepData,
            position: { x: 400, y: 150 }, // Center-ish
            children: [],
            onFail: 'stop',
            app: stepData.domain === 'web' ? 'web' : 'os',
          };

          if (!newStep.parentId && currentSteps.length > 0) {
            newStep.parentId = currentSteps[0].id; // Assign to Start by default
          }

          currentSteps = TreeArrayHelpers.addNode(currentSteps, newStep);
        }

        dispatch({ type: 'UPDATE_STEP', payload: currentSteps });
      }
    } catch (error: any) {
      toast.error('AI Assistant is offline. Please check the API.');
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content:
            "I'm having trouble Connecting to my brain (Gemini). Is the Go server running?",
        },
      ]);
      console.error('Error fetching AI response:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-950">
      <div
        className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar no-scrollbar"
        ref={scrollRef}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={clsx(
              'flex flex-col max-w-[90%] transition-all',
              msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start',
            )}>
            <div className="flex items-center gap-1.5 mb-1 px-1">
              {msg.role === 'assistant' && (
                <FaRobot className="w-2.5 h-2.5 text-primary-500" />
              )}
              <span className="text-[9px] font-black uppercase tracking-[0.1em] text-gray-400 dark:text-gray-500">
                {msg.role === 'assistant' ? 'Workflow AI' : 'Me'}
              </span>
            </div>
            <div
              className={clsx(
                'px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-sm transition-all',
                msg.role === 'user'
                  ? 'bg-primary shadow-primary-500/10 text-white rounded-tr-none'
                  : 'bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 rounded-tl-none border border-gray-200/50 dark:border-gray-800/50',
              )}>
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-gray-400 animate-pulse">
            <FaCircleNotch className="w-3 h-3 animate-spin" />
            <span className="text-xs italic">Gemini is thinking...</span>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask AI to build a workflow..."
            className="w-full pl-4 pr-12 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-sm focus:ring-2 focus:ring-primary-500/20 outline-none resize-none transition-all shadow-inner"
            rows={2}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={clsx(
              'absolute right-2 bottom-2 p-2.5 rounded-xl transition-all',
              input.trim() && !isLoading
                ? 'bg-primary-600 text-white hover:scale-105 active:scale-95 shadow-md'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed',
            )}>
            <FaPaperPlane className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 mt-2 text-center">
          AI can help generate steps, fill configs, and suggest optimizations.
        </p>
      </div>
    </div>
  );
};

export default AIChat;
