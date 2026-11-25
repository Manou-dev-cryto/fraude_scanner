/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  PhoneCall,
  Volume2,
  VolumeX,
  ExternalLink,
  Lock,
  ArrowRightLeft,
  Calendar,
  CreditCard,
  Hash,
  AlertOctagon,
  CheckCircle2,
  Info
} from 'lucide-react';
import { ScanResult } from '../types.ts';

interface ScanResultCardProps {
  result: ScanResult;
}

export const ScanResultCard: React.FC<ScanResultCardProps> = ({ result }) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const isDanger = result.verdict === 'Fraude probable';
  const isSafe = result.verdict === 'Aucun indice suspect détecté';
  const isWarning = result.verdict === 'Message suspect';
  const isUnknown = result.verdict === 'Analyse impossible / incomplète';

  // Audio Speech Synthesis for accessibility (market sellers, informal sector)
  const handleToggleVoice = () => {
    if (!('speechSynthesis' in window)) {
      alert("La synthèse vocale n'est pas disponible sur ce navigateur.");
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    const speechText = `Verdict de l'assistant : ${result.verdict}. ${result.explanation}. Conseil immédiat : ${result.advice}`;
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = result.language === 'ee' || result.language === 'kbp' ? 'fr-FR' : 'fr-FR';
    utterance.rate = 0.95;

    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);

    window.speechSynthesis.speak(utterance);
    setIsPlayingAudio(true);
  };

  // Color themes per guide
  let headerBg = 'bg-slate-700 text-white';
  let badgeBorder = 'border-slate-300 bg-slate-50 text-slate-800';
  let icon = <HelpCircle className="w-6 h-6 text-slate-300" />;

  if (isDanger) {
    headerBg = 'bg-[#A63D40] text-white'; // Rouge prudent
    badgeBorder = 'border-red-200 bg-red-50 text-red-900';
    icon = <ShieldAlert className="w-6 h-6 text-red-200 animate-pulse" />;
  } else if (isSafe) {
    headerBg = 'bg-[#0F766E] text-white'; // Vert canard
    badgeBorder = 'border-emerald-200 bg-emerald-50 text-emerald-900';
    icon = <ShieldCheck className="w-6 h-6 text-emerald-200" />;
  } else if (isWarning) {
    headerBg = 'bg-[#D6A84F] text-slate-900'; // Or doux
    badgeBorder = 'border-amber-200 bg-amber-50 text-amber-950';
    icon = <AlertTriangle className="w-6 h-6 text-slate-900" />;
  }

  const isTMoney = result.operator.toLowerCase().includes('t-money') || result.operator.toLowerCase().includes('togo');
  const ussdCode = isTMoney ? '*145#' : '*155#';
  const supportNumber = isTMoney ? '888' : '8000';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden transition-all duration-200 hover:shadow-xl mt-3">
      {/* Top Verdict Header */}
      <div className={`${headerBg} px-5 py-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-black/15 backdrop-blur-sm">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-extrabold tracking-wider opacity-85">
                Verdict de Sécurité
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-black/20">
                Opérateur : {result.operator}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              {result.verdict}
            </h2>
          </div>
        </div>

        {/* Risk meter & Audio Listen Button */}
        <div className="flex items-center gap-2">
          {/* Audio voice readout button */}
          <button
            onClick={handleToggleVoice}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold backdrop-blur-sm border transition shadow-sm ${
              isPlayingAudio
                ? 'bg-white text-slate-900 border-white animate-pulse'
                : 'bg-black/20 hover:bg-black/30 border-white/20 text-white'
            }`}
            title="Écouter le verdict en audio (idéal pour le marché)"
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-500" />
                <span>Arrêter</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Écouter</span>
              </>
            )}
          </button>

          {/* Risk Score Pill */}
          <div className="px-3 py-1 rounded-xl bg-black/25 text-xs font-mono font-bold flex items-center gap-1.5">
            <span>Indice de risque :</span>
            <span
              className={`font-black ${
                result.riskScore > 70
                  ? 'text-red-300'
                  : result.riskScore > 30
                  ? 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {result.riskScore}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Analysis Body */}
      <div className="p-5 space-y-5">
        {/* Extracted Key Information Grid */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-slate-500" />
            Informations extraites du SMS
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
            {/* Sender */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] flex items-center gap-1">
                <PhoneCall className="w-3 h-3" /> Expéditeur :
              </span>
              <span
                className={`font-bold mt-1 break-all ${
                  result.extractedInfo.sender.startsWith('+228') || /^\d{8}$/.test(result.extractedInfo.sender)
                    ? 'text-red-700 bg-red-100/60 px-1 py-0.5 rounded'
                    : 'text-slate-800'
                }`}
              >
                {result.extractedInfo.sender}
              </span>
            </div>

            {/* Amount */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] flex items-center gap-1">
                <CreditCard className="w-3 h-3" /> Montant :
              </span>
              <span className="font-extrabold text-[#0F766E] text-sm mt-1">
                {result.extractedInfo.amount}
              </span>
            </div>

            {/* Date */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Date / Heure :
              </span>
              <span className="font-medium text-slate-800 mt-1">
                {result.extractedInfo.date}
              </span>
            </div>

            {/* Reference */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] flex items-center gap-1">
                <Hash className="w-3 h-3" /> Réf / ID :
              </span>
              <span className="font-mono text-[11px] font-semibold text-slate-700 mt-1 truncate">
                {result.extractedInfo.reference}
              </span>
            </div>
          </div>

          {/* Critical Red Flag Tags */}
          <div className="flex flex-wrap gap-2 mt-2.5">
            {result.extractedInfo.refundRequested && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                <ArrowRightLeft className="w-3.5 h-3.5 text-rose-600" />
                Demande de renvoi d'argent détectée (Arnaque fréquente au Togo)
              </span>
            )}
            {result.extractedInfo.pinRequested && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-red-600 text-white animate-pulse">
                <Lock className="w-3.5 h-3.5" />
                ALERTE : Demande de code PIN / OTP (Vol de compte imminent)
              </span>
            )}
            {result.extractedInfo.hasLink && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                <ExternalLink className="w-3.5 h-3.5 text-amber-700" />
                Lien web externe présent dans le SMS
              </span>
            )}
          </div>
        </div>

        {/* Indices Comparatifs : Suspects vs Rassurants */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Indices Suspects */}
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200/80">
            <div className="flex items-center gap-1.5 font-bold text-rose-900 text-xs uppercase tracking-wider mb-2">
              <AlertOctagon className="w-4 h-4 text-rose-600" />
              Indices suspects observés ({result.suspiciousIndices.length})
            </div>
            {result.suspiciousIndices.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-rose-900">
                {result.suspiciousIndices.map((idx, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-rose-500 font-bold shrink-0">•</span>
                    <span>{idx}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">Aucune anomalie flagrante repérée.</p>
            )}
          </div>

          {/* Indices Rassurants */}
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <div className="flex items-center gap-1.5 font-bold text-emerald-900 text-xs uppercase tracking-wider mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Éléments conformes aux opérateurs ({result.reassuringIndices.length})
            </div>
            {result.reassuringIndices.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-emerald-900">
                {result.reassuringIndices.map((idx, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    <span>{idx}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">Peu d'éléments officiels identifiables.</p>
            )}
          </div>
        </div>

        {/* Clear Explanation Box */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#0F766E]" />
              Explication claire
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              Langue : {result.language === 'ee' ? 'Éwé 🇹🇬' : result.language === 'kbp' ? 'Kabiyè 🇹🇬' : 'Français simple'}
            </span>
          </div>
          <p className="text-sm text-slate-800 leading-relaxed font-medium">
            {result.explanation}
          </p>
        </div>

        {/* Immediate Practical Action Advice */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-900/5 to-teal-900/10 border border-emerald-300">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4 text-[#0F766E]" />
              Conseils d'action immédiate
            </h4>

            {/* Quick dial actions */}
            <div className="flex items-center gap-2">
              <a
                href={`tel:${ussdCode.replace('#', '%23')}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F766E] text-white font-mono text-xs font-bold hover:bg-[#0D625C] shadow-sm transition"
              >
                Composer {ussdCode}
              </a>
              <a
                href={`tel:${supportNumber}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 shadow-sm transition"
              >
                Service client ({supportNumber})
              </a>
            </div>
          </div>

          <div className="text-xs text-slate-800 whitespace-pre-line leading-relaxed font-medium">
            {result.advice}
          </div>
        </div>

        {/* Prudence Disclaimer (Required by subject & guide) */}
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>Limite de confiance :</strong> Une ressemblance avec un format officiel ne garantit pas l'authenticité d'un SMS. Les escrocs peuvent imiter la syntaxe. Seule la vérification de votre solde réel via le menu USSD officiel ({ussdCode}) fait foi.
          </span>
        </div>
      </div>
    </div>
  );
};
