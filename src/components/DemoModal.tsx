/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Play, Pause, RotateCcw, Clock, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react';
import { SmsExample } from '../types.ts';

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectExample: (ex: SmsExample) => void;
  onRunLearningCommand: (cmd: string) => void;
  examples: SmsExample[];
}

export const DemoModal: React.FC<DemoModalProps> = ({
  isOpen,
  onClose,
  onSelectExample,
  onRunLearningCommand,
  examples,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(180); // 3 minutes = 180 seconds
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let timer: any = null;
    if (isRunning && secondsLeft > 0) {
      timer = setInterval(() => {
        setSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (secondsLeft === 0) {
      setIsRunning(false);
    }
    return () => clearInterval(timer);
  }, [isRunning, secondsLeft]);

  if (!isOpen) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const demoSteps = [
    {
      timeRange: '0:00 - 0:30',
      title: '1. Introduction & Contexte Togo',
      desc: 'Présentez le problème réel au Togo : omniprésence du Mobile Money, arnaques touchant le secteur informel (marché d\'Adawlato, zémidjans), et la mission du bot.',
      actionLabel: null,
      action: null,
    },
    {
      timeRange: '0:30 - 1:15',
      title: '2. Cas SMS Légitime T-Money',
      desc: 'Soumettez un SMS officiel : montrez l\'expéditeur "TMoney", la présence de solde et de référence, et le verdict "Aucun indice suspect détecté" avec la limite de confiance.',
      actionLabel: 'Injecter SMS Légitime T-Money',
      action: () => {
        const ex = examples.find((e) => e.id === 'legit_tmoney') || examples[0];
        if (ex) {
          onSelectExample(ex);
          onClose();
        }
      },
    },
    {
      timeRange: '1:15 - 2:00',
      title: '3. Cas Fraude Arnaque Lomé (Faux Dépôt)',
      desc: 'Soumettez le SMS envoyé depuis un numéro perso (+228 92...) réclamant un renvoi d\'argent suite à une fausse erreur. Montrez l\'alerte rouge "Fraude probable".',
      actionLabel: 'Injecter Faux Dépôt (+228 92...)',
      action: () => {
        const ex = examples.find((e) => e.id === 'fraud_fake_deposit') || examples[2];
        if (ex) {
          onSelectExample(ex);
          onClose();
        }
      },
    },
    {
      timeRange: '2:00 - 2:35',
      title: '4. Gemma & Langues Locales (Éwé / Kabiyè)',
      desc: 'Expliquez comment Gemma extrait les entités sans inventer, synthétise l\'explication en français simple et traduit le conseil en Éwé ou Kabiyè avec audio.',
      actionLabel: 'Tester Tombola ou Code PIN',
      action: () => {
        const ex = examples.find((e) => e.id === 'fraud_pin_phishing') || examples[3];
        if (ex) {
          onSelectExample(ex);
          onClose();
        }
      },
    },
    {
      timeRange: '2:35 - 3:00',
      title: '5. Volet Complémentaire « Apprendre »',
      desc: 'Activez le mode avec /apprendre, puis /quiz ou /resume. Démontrez que le bot bascule de manière sous contrôle uniquement sur commande « / ».',
      actionLabel: 'Lancer /apprendre puis /quiz',
      action: () => {
        onRunLearningCommand('/apprendre');
        onClose();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="sticky top-0 bg-[#14243A] text-white px-6 py-4 flex items-center justify-between border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#D6A84F]" />
            <div>
              <h3 className="font-extrabold text-base">
                Guide Démo Direct • 3 Minutes Hackathon LBS
              </h3>
              <p className="text-xs text-slate-300">
                Chronomètre officiel et fil conducteur conforme au cahier des charges
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chrono Bar */}
        <div className="bg-amber-500/10 border-b border-amber-200/60 p-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-3xl font-black ${
                secondsLeft < 30 ? 'text-red-600 animate-pulse' : 'text-slate-900'
              }`}
            >
              {formattedTime}
            </span>
            <div className="text-xs text-slate-600">
              {secondsLeft === 0 ? (
                <span className="font-bold text-red-600">Temps écoulé (3:00) !</span>
              ) : isRunning ? (
                <span className="text-emerald-700 font-semibold">Chrono en cours...</span>
              ) : (
                <span>Chrono en pause</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isRunning ? (
              <button
                onClick={() => setIsRunning(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F766E] text-white text-xs font-bold hover:bg-[#0D625C] shadow-sm transition"
              >
                <Play className="w-3.5 h-3.5" /> Démarrer
              </button>
            ) : (
              <button
                onClick={() => setIsRunning(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-500 shadow-sm transition"
              >
                <Pause className="w-3.5 h-3.5" /> Pause
              </button>
            )}

            <button
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(180);
              }}
              className="p-1.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 transition"
              title="Réinitialiser à 3:00"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Steps Timeline */}
        <div className="p-6 space-y-4">
          {demoSteps.map((step, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200 hover:border-[#0F766E] bg-white shadow-xs transition space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full bg-[#14243A] text-[#D6A84F] font-mono text-xs font-bold">
                  {step.timeRange}
                </span>
                <span className="text-xs font-bold text-slate-800">{step.title}</span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>

              {step.action && (
                <div className="pt-1">
                  <button
                    onClick={step.action}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D625C] text-white text-xs font-bold shadow-sm transition"
                  >
                    <span>{step.actionLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <span className="text-xs text-slate-500 italic">
            Astuce : Testez au moins 1 SMS légitime et 1 arnaque pour marquer le maximum de points.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
