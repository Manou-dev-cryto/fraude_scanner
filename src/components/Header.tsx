/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, GraduationCap, Globe, HelpCircle, Sparkles } from 'lucide-react';
import { Language, AppMode } from '../types.ts';

interface HeaderProps {
  mode: AppMode;
  onModeToggle: (mode: AppMode) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenHelp: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  onModeToggle,
  language,
  onLanguageChange,
  onOpenHelp,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#14243A] text-white shadow-md border-b border-slate-700/60">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand & Context */}
        <div className="flex items-center space-x-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#0F766E] to-[#14243A] border border-[#0F766E]/50 shadow-inner">
            <ShieldCheck className="w-6 h-6 text-emerald-300" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight text-white flex items-center gap-1.5">
                Moov / T-Money Assistant
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#0F766E] text-emerald-100 font-semibold uppercase tracking-wider">
                  TG 🇹🇬
                </span>
              </h1>
            </div>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <span>Fraude Scanner & Assistant Éducatif</span>
              <span className="inline-block w-1 h-1 rounded-full bg-slate-500"></span>
              <span className="text-[#D6A84F] font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Propulsé par Gemma
              </span>
            </p>
          </div>
        </div>

        {/* Status Indicator & Action Badges */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Explicit mode selection */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 p-1">
            <button
              type="button"
              onClick={() => onModeToggle('scanner')}
              aria-pressed={mode === 'scanner'}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'scanner'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Scanner
            </button>
            <button
              type="button"
              onClick={() => onModeToggle('learning')}
              aria-pressed={mode === 'learning'}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'learning'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Apprendre
            </button>
          </div>

          {/* Language Selector */}
          <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700">
            <div className="flex items-center px-2 py-1 text-xs text-slate-300">
              <Globe className="w-3.5 h-3.5 mr-1 text-[#D6A84F]" />
              <span className="hidden sm:inline">Langue :</span>
            </div>
            <button
              onClick={() => onLanguageChange('fr')}
              className={`px-2 py-1 text-xs font-medium rounded transition ${
                language === 'fr'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Français simple (par défaut)"
            >
              Français
            </button>
            <button
              onClick={() => onLanguageChange('ee')}
              className={`px-2 py-1 text-xs font-medium rounded transition ${
                language === 'ee'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Éwé (Sud Togo)"
            >
              Éwé
            </button>
            <button
              onClick={() => onLanguageChange('kbp')}
              className={`px-2 py-1 text-xs font-medium rounded transition ${
                language === 'kbp'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Kabiyè (Nord Togo)"
            >
              Kabiyè
            </button>
          </div>

          {/* Help Button */}
          <button
            onClick={onOpenHelp}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title="Guide d'utilisation, numéros d'urgence et règles d'or"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
