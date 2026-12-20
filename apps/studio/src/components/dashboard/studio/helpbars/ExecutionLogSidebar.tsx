import { useState, useEffect, useRef } from 'react';
import {
  FaTerminal,
  FaTrash,
  FaCopy,
  FaCheckCircle,
  FaExclamationCircle,
  FaInfoCircle,
  FaArrowDown,
  FaFilter,
  FaPlay,
  FaDownload,
  FaTable,
} from 'react-icons/fa';
import clsx from 'clsx';

import useWorkflow from '@/hooks/useWorkflow';
import useToast from '@/hooks/useToast';
import type { ExecutionLogItem } from '@/types/flowstate';
import { WorkflowService } from '@/services/workflow.service';
import useAPI from '@/hooks/useAPI';
import { exportExecutionReport, triggerArtifactDownload } from '@/utils';

// Typewriter component for individual log messages
const TypewriterText = ({
  text,
  speed = 12,
  onComplete,
}: {
  text: string;
  speed?: number;
  onComplete?: () => void;
}) => {
  const [displayedText, setDisplayedText] = useState('');
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = 0;
    setDisplayedText('');

    const interval = setInterval(() => {
      if (indexRef.current < text.length) {
        setDisplayedText((prev) => prev + text.charAt(indexRef.current));
        indexRef.current += 1;
      } else {
        clearInterval(interval);
        if (onComplete) onComplete();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed, onComplete]);

  return (
    <span>
      {displayedText}
      {displayedText.length < text.length && (
        <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-cyan-400 animate-pulse align-middle" />
      )}
    </span>
  );
};

const ExecutionLogSidebar = () => {
  const {
    state: { executionLogs, executionArtifacts, streamStatus, workflow },
    dispatch,
  } = useWorkflow();
  const api = useAPI(true);
  const toast = useToast();

  const [filterLevel, setFilterLevel] = useState<'all' | 'info' | 'success' | 'error'>('all');
  const [autoScroll, setAutoScroll] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [expandedArtifactId, setExpandedArtifactId] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Filter logs
  const filteredLogs = executionLogs.filter((log) => {
    if (filterLevel === 'all') return true;
    return log.level === filterLevel;
  });

  // Auto-scroll effect to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [executionLogs, autoScroll]);

  const handleClearLogs = () => {
    dispatch({ type: 'CLEAR_EXECUTION_LOGS' });
    toast.info('Cleared execution logs');
  };

  const handleCopyLogs = () => {
    if (executionLogs.length === 0) return;
    const logText = executionLogs
      .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.stepTitle ? `(${l.stepTitle}) ` : ''}${l.message}`)
      .join('\n');
    navigator.clipboard.writeText(logText);
    setIsCopied(true);
    toast.success('Logs copied to clipboard');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleRunWorkflow = async () => {
    dispatch({ type: 'RESET_STEP_STATUSES' });
    dispatch({ type: 'CLEAR_EXECUTION_ARTIFACTS' });
    dispatch({ type: 'CLEAR_EXECUTION_LOGS' });
    dispatch({
      type: 'ADD_EXECUTION_LOG',
      payload: {
        id: `init-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        level: 'info',
        message: `Starting execution for workflow "${workflow.name || 'Untitled Workflow'}"...`,
      },
    });

    try {
      await WorkflowService.run(api, workflow, toast);
    } catch (err: any) {
      dispatch({
        type: 'ADD_EXECUTION_LOG',
        payload: {
          id: `err-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          level: 'error',
          message: `Failed to initiate workflow run: ${err.message || 'Unknown error'}`,
        },
      });
    }
  };

  const getLevelBadge = (level: ExecutionLogItem['level']) => {
    switch (level) {
      case 'success':
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <FaCheckCircle className="w-2.5 h-2.5" />
            SUCCESS
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <FaExclamationCircle className="w-2.5 h-2.5" />
            ERROR
          </span>
        );
      case 'warn':
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <FaExclamationCircle className="w-2.5 h-2.5" />
            WARN
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <FaInfoCircle className="w-2.5 h-2.5" />
            INFO
          </span>
        );
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-gray-950 text-gray-100 font-mono text-xs overflow-hidden select-none border-l border-gray-800 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900/90 border-b border-gray-800 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
          <FaTerminal className="text-cyan-400 w-3.5 h-3.5" />
          <span className="font-bold text-xs uppercase tracking-wider text-gray-200">
            Real-Time Execution Logs
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleRunWorkflow}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-sans text-[10px] font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
            title="Trigger Workflow Execution"
          >
            <FaPlay className="w-2.5 h-2.5" />
            Run
          </button>

          <button
            onClick={handleCopyLogs}
            disabled={executionLogs.length === 0}
            className={clsx(
              'p-1.5 rounded-lg transition-colors border border-gray-700/50',
              isCopied
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : 'text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed',
            )}
            title="Copy Logs"
          >
            <FaCopy className="w-3 h-3" />
          </button>

          <button
            onClick={handleClearLogs}
            disabled={executionLogs.length === 0}
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-gray-800 transition-colors border border-gray-700/50 disabled:opacity-30 disabled:cursor-not-allowed"
            title="Clear Logs"
          >
            <FaTrash className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Control Bar (Filter & Auto-scroll) */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-900/50 border-b border-gray-800/80 text-[10px]">
        {/* Filter Pills */}
        <div className="flex items-center gap-1 font-sans">
          <FaFilter className="text-gray-500 mr-1 w-2.5 h-2.5" />
          {(['all', 'info', 'success', 'error'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setFilterLevel(level)}
              className={clsx(
                'px-2 py-0.5 rounded-md font-bold uppercase tracking-wider transition-all',
                filterLevel === level
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60',
              )}
            >
              {level}
            </button>
          ))}
        </div>

        {/* Auto Scroll & QA Report Export */}
        <div className="flex items-center gap-1.5">
          {executionLogs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                exportExecutionReport(
                  executionLogs,
                  workflow?.name || 'qa-run',
                  'csv',
                );
                toast.success('Exported QA Execution Report (CSV)');
              }}
              className="flex items-center gap-1 font-sans font-bold uppercase tracking-wider text-[9px] px-2 py-0.5 rounded-md border bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 transition-all cursor-pointer"
              title="Export QA Test Report (CSV)"
            >
              <FaDownload className="w-2.5 h-2.5" />
              Report
            </button>
          )}
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={clsx(
              'flex items-center gap-1 font-sans font-bold uppercase tracking-wider text-[9px] px-2 py-0.5 rounded-md border transition-all',
              autoScroll
                ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                : 'bg-gray-800/40 border-gray-700 text-gray-500',
            )}
            title="Toggle Auto-Scroll"
          >
            <FaArrowDown className={clsx('w-2.5 h-2.5', autoScroll && 'animate-bounce')} />
            Auto-scroll
          </button>
        </div>
      </div>

      {/* Scraped Data & Export Files */}
      {executionArtifacts.length > 0 && (
        <div className="border-b border-gray-800 bg-emerald-950/20 px-3 py-2.5 space-y-2 max-h-56 overflow-y-auto">
          <div className="flex items-center justify-between text-[10px] font-sans font-bold uppercase tracking-wider text-emerald-300">
            <span className="flex items-center gap-1.5">
              <FaDownload className="w-2.5 h-2.5" />
              Scraped Files Ready ({executionArtifacts.length})
            </span>
          </div>
          {executionArtifacts.map((artifact) => {
            const previewRows = Array.isArray(artifact.rows)
              ? (artifact.rows as Record<string, unknown>[]).slice(0, 5)
              : [];
            const isExpanded = expandedArtifactId === artifact.id;
            return (
              <div
                key={artifact.id}
                className="rounded-xl border border-emerald-500/30 bg-gray-900/80 p-2.5 space-y-2 font-sans">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate">
                      {artifact.filename}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {artifact.rowCount} {artifact.rowCount === 1 ? 'row' : 'rows'}
                      {artifact.stepTitle ? ` • ${artifact.stepTitle}` : ''}
                    </div>
                  </div>
                  {previewRows.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedArtifactId(isExpanded ? null : artifact.id)
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-gray-800 hover:bg-gray-700 text-gray-200 cursor-pointer">
                      <FaTable className="w-2.5 h-2.5 text-cyan-400" />
                      {isExpanded ? 'Hide' : 'Preview'}
                    </button>
                  )}
                </div>

                {artifact.localPath && (
                  <div className="text-[9px] text-emerald-400/80 font-mono truncate" title={artifact.localPath}>
                    Saved on runner: {artifact.localPath}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerArtifactDownload(artifact, 'csv')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer">
                    <FaDownload className="w-2.5 h-2.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerArtifactDownload(artifact, 'xls')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-[10px] font-bold cursor-pointer">
                    <FaDownload className="w-2.5 h-2.5" /> Excel (.xls)
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerArtifactDownload(artifact, 'json')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-[10px] font-bold cursor-pointer">
                    <FaDownload className="w-2.5 h-2.5" /> JSON
                  </button>
                </div>

                {isExpanded && previewRows.length > 0 && (
                  <pre className="mt-1 max-h-28 overflow-auto rounded-lg bg-black/50 p-2 text-[10px] font-mono text-gray-300 border border-gray-800">
                    {JSON.stringify(previewRows, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Log Feed */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-3 font-mono scrollbar-thin scrollbar-thumb-gray-800"
      >
        {filteredLogs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500">
            <div className="w-12 h-12 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center mb-3">
              <FaTerminal className="w-5 h-5 text-gray-600 animate-pulse" />
            </div>
            <p className="font-sans text-xs font-bold text-gray-400">
              No Execution Logs Yet
            </p>
            <p className="font-sans text-[11px] text-gray-600 mt-1 max-w-[200px] leading-relaxed">
              Click <span className="text-cyan-400 font-bold">"Run"</span> to execute the workflow and stream live execution logs.
            </p>
          </div>
        ) : (
          filteredLogs.map((log, idx) => {
            const isLatest = idx === filteredLogs.length - 1;
            return (
              <div
                key={log.id}
                className={clsx(
                  'group flex flex-col gap-1 p-2.5 rounded-xl border transition-all duration-200',
                  log.level === 'error'
                    ? 'bg-rose-950/20 border-rose-900/40 text-rose-200'
                    : log.level === 'success'
                      ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-200'
                      : 'bg-gray-900/40 border-gray-800/80 text-gray-200 hover:border-cyan-500/30 hover:bg-gray-900/80',
                )}
              >
                <div className="flex items-center justify-between gap-2 font-sans">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-500 font-mono">
                      [{log.timestamp}]
                    </span>
                    {getLevelBadge(log.level)}
                  </div>
                  {log.stepTitle && (
                    <span className="text-[9px] font-bold text-cyan-400/80 bg-cyan-950/50 px-2 py-0.5 rounded-full border border-cyan-800/40 truncate max-w-[140px]">
                      {log.stepTitle}
                    </span>
                  )}
                </div>

                <div className="mt-1 leading-relaxed text-[11px] text-gray-300 break-words font-mono">
                  {isLatest ? (
                    <TypewriterText text={log.message} speed={10} />
                  ) : (
                    log.message
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer info line */}
      <div className="px-4 py-2 bg-gray-900/80 border-t border-gray-800 flex items-center justify-between text-[10px] text-gray-500 font-sans">
        <span>Total Logs: {executionLogs.length}</span>
        <span className="flex items-center gap-1.5">
          <span
            className={clsx(
              'w-1.5 h-1.5 rounded-full',
              streamStatus === 'connected'
                ? 'bg-emerald-400 animate-ping'
                : streamStatus === 'polling'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-cyan-400 animate-pulse',
            )}
          />
          {streamStatus === 'connected'
            ? 'Live Stream Active'
            : streamStatus === 'polling'
              ? 'Status Polling Fallback'
              : 'Connecting Stream...'}
        </span>
      </div>
    </div>
  );
};

export default ExecutionLogSidebar;
