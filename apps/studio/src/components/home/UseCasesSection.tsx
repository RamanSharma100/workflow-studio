import { useState } from 'react';
import { FaLightbulb } from 'react-icons/fa';
import clsx from 'clsx';
import { USE_CASE_CATEGORIES } from './constants';

export const UseCasesSection = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('shopping');

  return (
    <section id="use-cases" className="relative z-10 py-16 sm:py-20 border-t border-white/[0.08]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-medium text-emerald-300 mb-3">
            <FaLightbulb className="w-3 h-3" /> Real Life Scenarios
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            What Can Workflow Studio Do For You?
          </h2>
          <p className="text-gray-400 mt-2 text-xs sm:text-sm md:text-base">
            Explore how everyday people and teams save hours every week.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex justify-center mb-8 overflow-x-auto pb-1">
          <div className="inline-flex p-1 rounded-xl bg-[#0d1017] border border-white/10 gap-1 min-w-max">
            {USE_CASE_CATEGORIES.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-semibold transition-all',
                  selectedCategory === tab.id
                    ? 'bg-violet-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-white',
                )}>
                <span>{tab.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content Cards */}
        {USE_CASE_CATEGORIES.filter((t) => t.id === selectedCategory).map((tab) => (
          <div key={tab.id}>
            <p className="text-center text-gray-400 text-xs sm:text-sm max-w-2xl mx-auto mb-8">
              {tab.description}
            </p>

            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3 text-left">
              {tab.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90 hover:border-violet-500/30 transition-all flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center mb-3">
                      {item.icon}
                    </div>
                    <h4 className="text-sm font-bold text-gray-200 mb-1.5">{item.title}</h4>
                    <p className="text-xs text-gray-400 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
