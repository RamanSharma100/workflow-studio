import type { RefObject } from 'react';
import { motion } from 'framer-motion';
import {
  FaRobot,
  FaArrowRight,
  FaMagic,
  FaPause,
  FaPlay,
  FaCheckCircle,
  FaSync,
} from 'react-icons/fa';
import clsx from 'clsx';
import type { Scenario, NodeSim } from './types';
import useAuth from '@/hooks/useAuth';
import { Button } from '@/shared/ui';

interface WorkflowDemoCanvasProps {
  canvasRef: RefObject<HTMLDivElement | null>;
  scenarios: Scenario[];
  activeScenario: Scenario;
  activePresetIndex: number;
  activeStepIndex: number;
  isSimulating: boolean;
  onSelectPreset: (index: number) => void;
  onToggleSimulating: () => void;
}

export const WorkflowDemoCanvas = ({
  canvasRef,
  scenarios,
  activeScenario,
  activePresetIndex,
  activeStepIndex,
  isSimulating,
  onSelectPreset,
  onToggleSimulating,
}: WorkflowDemoCanvasProps) => {
  const { user } = useAuth();

  return (
    <div id="demo" ref={canvasRef} className="scroll-mt-20 px-4 sm:px-6">
      <div className="relative rounded-2xl border border-white/10 bg-[#0d1017]/95 p-3.5 sm:p-5 shadow-2xl shadow-violet-500/10 backdrop-blur-2xl max-w-5xl mx-auto text-left">
        {/* Custom Generated Indicator Banner */}
        {activeScenario.isCustom && (
          <div className="mb-3 px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600/20 via-indigo-600/20 to-cyan-500/20 border border-violet-500/40 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-violet-200 font-medium truncate">
              <FaRobot className="text-violet-400 flex-shrink-0 animate-pulse" />
              <span className="truncate">Built custom {activeScenario.nodes.length}-step automation for your task!</span>
            </div>
            <Button
              href={user ? '/dashboard/studio/new' : '/signup'}
              variant="primary"
              className="!px-3 !py-1 !text-[11px] !font-bold !rounded-lg !bg-violet-600 hover:!bg-violet-500 flex-shrink-0 flex items-center gap-1">
              <span>Open in Studio</span>
              <FaArrowRight className="w-2.5 h-2.5" />
            </Button>
          </div>
        )}

        {/* Window Frame Bar */}
        <div className="flex flex-wrap items-center justify-between border-b border-white/[0.08] pb-3 mb-3 sm:mb-4 gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-red-500/80" />
              <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-yellow-500/80" />
              <span className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-green-500/80" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-gray-300">
              Visual Workflow Flow <span className="text-violet-400">• Live Simulation</span>
            </span>
          </div>

          {/* Scenario Switcher Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 -mx-1 px-1">
            {scenarios.map((preset, idx) => (
              <button
                key={preset.id}
                onClick={() => onSelectPreset(idx)}
                className={clsx(
                  'flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap border flex-shrink-0',
                  activePresetIndex === idx
                    ? 'bg-violet-600/20 border-violet-500/40 text-white shadow-sm'
                    : 'bg-white/[0.02] border-white/5 text-gray-400 hover:text-gray-200',
                )}>
                {preset.icon}
                <span>{preset.badge}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scenario Header Info */}
        <div className="bg-[#121622] rounded-xl border border-white/5 px-3 sm:px-4 py-2 sm:py-2.5 mb-3 sm:mb-4 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-gray-300 min-w-0">
            <FaMagic className="text-violet-400 flex-shrink-0 text-xs" />
            <span className="text-gray-200 font-semibold flex-shrink-0">{activeScenario.name}:</span>
            <span className="truncate max-w-md hidden md:inline text-gray-400">{activeScenario.prompt}</span>
          </div>

          <button
            onClick={onToggleSimulating}
            className={clsx(
              'px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-semibold border flex items-center gap-1.5 flex-shrink-0 transition-colors',
              isSimulating
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-white/5 border-white/10 text-gray-400',
            )}>
            {isSimulating ? <FaPause className="w-2.5 h-2.5" /> : <FaPlay className="w-2.5 h-2.5" />}
            <span>{isSimulating ? 'Playing' : 'Paused'}</span>
          </button>
        </div>

        {/* Canvas Node Flow Visualization */}
        <div className="relative rounded-xl border border-white/5 bg-[#080b11] p-4 sm:p-6 overflow-x-auto">
          <div className="flex items-center justify-start lg:justify-center gap-2.5 sm:gap-3 min-w-max">
            {activeScenario.nodes.map((node: NodeSim, index: number) => {
              const isActive = activeStepIndex === index;
              const isPassed = activeStepIndex > index;

              return (
                <div key={node.id} className="flex items-center">
                  {/* Node Card */}
                  <motion.div
                    animate={
                      isActive
                        ? {
                            scale: [1, 1.03, 1],
                            borderColor: ['rgba(139,92,246,0.6)', 'rgba(167,139,250,1)', 'rgba(139,92,246,0.6)'],
                            boxShadow: ['0 0 10px rgba(139,92,246,0.2)', '0 0 25px rgba(139,92,246,0.5)', '0 0 10px rgba(139,92,246,0.2)'],
                          }
                        : {}
                    }
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    className={clsx(
                      'w-[170px] sm:w-[190px] p-2.5 sm:p-3 rounded-xl border transition-all text-left select-none flex-shrink-0',
                      isActive
                        ? 'bg-violet-950/40 border-violet-500 shadow-lg'
                        : isPassed
                          ? 'bg-[#0e121a] border-emerald-500/30'
                          : 'bg-[#0e121a]/60 border-white/[0.06] opacity-70',
                    )}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={clsx(
                          'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
                          node.domain === 'web'
                            ? 'bg-violet-500/15 text-violet-300'
                            : node.domain === 'os'
                              ? 'bg-cyan-500/15 text-cyan-300'
                              : node.domain === 'ai'
                                ? 'bg-fuchsia-500/15 text-fuchsia-300'
                                : 'bg-emerald-500/15 text-emerald-300',
                        )}>
                        {node.domain === 'web' ? 'Browser' : node.domain === 'os' ? 'Computer' : node.domain === 'ai' ? 'AI' : 'Check'}
                      </span>
                      {isPassed ? (
                        <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                          <FaCheckCircle className="text-[10px]" /> Done
                        </span>
                      ) : isActive ? (
                        <span className="flex items-center gap-1 text-[10px] text-violet-400 font-semibold">
                          <FaSync className="text-[10px] animate-spin" /> Working
                        </span>
                      ) : (
                        <span className="text-[9px] text-gray-500">Waiting</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-gray-100 truncate">{node.title}</div>
                    <div className="text-[10px] text-gray-400 truncate mt-0.5">{node.action}</div>
                    {node.output && isActive && (
                      <div className="mt-1.5 pt-1.5 border-t border-violet-500/20 text-[9px] text-violet-300 font-medium truncate">
                        {node.output}
                      </div>
                    )}
                  </motion.div>

                  {/* Edge Line */}
                  {index < activeScenario.nodes.length - 1 && (
                    <div className="w-4 sm:w-6 h-0.5 bg-white/10 mx-1 relative flex-shrink-0">
                      {activeStepIndex > index && (
                        <motion.div
                          className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400 -top-0.5"
                          initial={{ left: 0 }}
                          animate={{ left: '100%' }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
