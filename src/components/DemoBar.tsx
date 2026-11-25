/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp, AlertTriangle, CheckCircle, HelpCircle, GraduationCap } from 'lucide-react';
import { SmsExample } from '../types.ts';

interface DemoBarProps {
  examples: SmsExample[];
  onSelectExample: (example: SmsExample) => void;
  onRunLearningCommand: (cmd: string) => void;
  isLearningMode: boolean;
}

export const DemoBar: React.FC<DemoBarProps> = ({
  examples,
  onSelectExample,
  onRunLearningCommand,
  isLearningMode,
}) => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="bg-[#14243A]/90 border-b border-slate-700/80 backdrop-blur-sm px-4 py-2 text-xs">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-bold text-[#D6A84F] uppercase tracking-wider text-[11px]">
              <Sparkles className="w-3.5 h-3.5" />
              Exemples Fictifs de Démo (Hackathon Togo) :
            </span>
            <span className="hidden md:inline text-slate-300 text-[11px]">
              Cliquez pour injecter et tester instantanément en conditions réelles
            </span>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-1 text-slate-300 hover:text-white font-medium"
          >
            <span>{isOpen ? 'Masquer' : 'Afficher'}</span>
            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {isOpen && (
          <div className="pt-1.5 pb-1 flex flex-wrap gap-2 items-center">
            {/* SMS Examples */}
            {examples.map((ex) => {
              const isLegit = ex.category === 'Légitime';
              const isFraud = ex.category === 'Fraude probable';

              return (
                <button
                  key={ex.id}
                  onClick={() => onSelectExample(ex)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition font-medium text-[11px] shadow-sm ${
                    isLegit
                      ? 'bg-emerald-950/60 border-emerald-600/40 text-emerald-200 hover:bg-emerald-900/80'
                      : isFraud
                      ? 'bg-rose-950/60 border-rose-600/40 text-rose-200 hover:bg-rose-900/80'
                      : 'bg-slate-800/80 border-slate-600/60 text-slate-200 hover:bg-slate-700'
                  }`}
                  title={`${ex.title} : ${ex.description}`}
                >
                  {isLegit ? (
                    <CheckCircle className="w-3 h-3 text-emerald-400" />
                  ) : isFraud ? (
                    <AlertTriangle className="w-3 h-3 text-rose-400" />
                  ) : (
                    <HelpCircle className="w-3 h-3 text-slate-400" />
                  )}
                  <span>{ex.title}</span>
                </button>
              );
            })}

            {/* Separator */}
            <div className="h-5 w-px bg-slate-700 hidden lg:block mx-1"></div>

            {/* Learning commands shortcuts */}
            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-slate-300 text-[10px] hidden sm:inline flex items-center gap-1 font-semibold text-amber-300">
                <GraduationCap className="w-3 h-3" /> Commandes « / » :
              </span>
              {!isLearningMode ? (
                <button
                  onClick={() => onRunLearningCommand('/apprendre')}
                  className="px-2 py-1 rounded bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-[11px] font-mono font-semibold transition"
                >
                  /apprendre
                </button>
              ) : (
                <>
                  <button
                    onClick={() => onRunLearningCommand('/plan')}
                    className="px-2 py-1 rounded bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-[11px] font-mono transition"
                  >
                    /plan
                  </button>
                  <button
                    onClick={() => onRunLearningCommand('/quiz')}
                    className="px-2 py-1 rounded bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-[11px] font-mono transition"
                  >
                    /quiz
                  </button>
                  <button
                    onClick={() => onRunLearningCommand('/resume')}
                    className="px-2 py-1 rounded bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-[11px] font-mono transition"
                  >
                    /resume
                  </button>
                  <button
                    onClick={() => onRunLearningCommand('/stop')}
                    className="px-2 py-1 rounded bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-200 text-[11px] font-mono transition"
                  >
                    /stop
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
