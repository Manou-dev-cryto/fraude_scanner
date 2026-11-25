/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  GraduationCap,
  Calendar,
  CheckCircle,
  HelpCircle,
  BookOpen,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Award,
  AlertCircle,
  Check,
  X
} from 'lucide-react';
import { QuizQuestion, StudyPlanData, SummaryData } from '../types.ts';

interface LearningCardProps {
  command: string;
  payloadType: 'course_loaded' | 'study_plan' | 'quiz' | 'summary' | 'stopped';
  data: any;
  onRunCommand: (cmd: string) => void;
}

export const LearningCard: React.FC<LearningCardProps> = ({
  command,
  payloadType,
  data,
  onRunCommand,
}) => {
  // Local state for interactive quiz answers
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [showExplanations, setShowExplanations] = useState<Record<number, boolean>>({});

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    setUserAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
    setShowExplanations((prev) => ({ ...prev, [questionId]: true }));
  };

  if (payloadType === 'stopped') {
    return (
      <div className="p-4 rounded-2xl bg-slate-100 border border-slate-300 text-slate-800 flex items-center justify-between gap-3 mt-3">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-5 h-5 text-slate-600" />
          <span className="font-semibold text-sm">
            Mode apprentissage fermé. Vous êtes de retour sur le Scanner d'arnaques Mobile Money.
          </span>
        </div>
        <button
          onClick={() => onRunCommand('/apprendre')}
          className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-bold hover:bg-[#0D625C] transition shrink-0"
        >
          Relancer /apprendre
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-300/80 bg-white shadow-lg overflow-hidden mt-3 transition-all">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-black/20">
            <GraduationCap className="w-5 h-5 text-amber-200" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
              Volet Apprentissage • Hackathon Togo
            </span>
            <h3 className="font-extrabold text-base tracking-tight">
              {payloadType === 'course_loaded' && 'Cours chargé & Prêt à réviser'}
              {payloadType === 'study_plan' && 'Plan de révision structuré'}
              {payloadType === 'quiz' && 'Quiz interactif de révision'}
              {payloadType === 'summary' && 'Fiches mémo & Résumé de cours'}
            </h3>
          </div>
        </div>

        <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-black/25 text-amber-100 font-bold border border-white/10">
          {command}
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* VIEW: COURSE LOADED */}
        {payloadType === 'course_loaded' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
              <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-amber-600" />
                Matière active : {data.title}
              </h4>
              <p className="text-xs text-slate-600 mb-2">
                Document indexé par Gemma ({data.wordCount || 150} mots). Extrait :
              </p>
              <div className="p-3 rounded-lg bg-white border border-amber-200 text-xs text-slate-700 italic font-mono-code leading-relaxed">
                "{data.preview}"
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => onRunCommand('/plan')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold hover:bg-[#0D625C] shadow-sm transition"
              >
                <Calendar className="w-3.5 h-3.5" />
                Générer mon plan (/plan)
              </button>
              <button
                onClick={() => onRunCommand('/quiz')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-500 shadow-sm transition"
              >
                <Award className="w-3.5 h-3.5" />
                Tester mes connaissances (/quiz)
              </button>
              <button
                onClick={() => onRunCommand('/resume')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 shadow-sm transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Fiches de synthèse (/resume)
              </button>
              <button
                onClick={() => onRunCommand('/stop')}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition ml-auto"
              >
                Quitter (/stop)
              </button>
            </div>
          </div>
        )}

        {/* VIEW: STUDY PLAN */}
        {payloadType === 'study_plan' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600 bg-amber-50/50 p-3 rounded-xl border border-amber-200">
              <span className="font-medium">
                Durée conseillée : <strong>{(data as StudyPlanData).totalDays || 5} jours</strong>
              </span>
              <span className="font-medium">
                Rythme recommandé : <strong>{(data as StudyPlanData).dailyTarget || '1h30 par jour'}</strong>
              </span>
            </div>

            <div className="space-y-2.5">
              {(data as StudyPlanData).schedule?.map((item) => (
                <div
                  key={item.day}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-amber-400 bg-white shadow-sm transition flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-md bg-[#14243A] text-white font-mono text-[11px] font-bold">
                      Jour {item.day}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Objectif :</strong> {item.goal}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {item.tasks?.map((t, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]"
                      >
                        <Check className="w-3 h-3 text-[#0F766E]" /> {t}
                      </span>
                    ))}
                  </div>
                  {item.keyReviewPoint && (
                    <div className="text-[11px] text-amber-900 bg-amber-50 px-2 py-1 rounded mt-1">
                      💡 <strong>Point clé :</strong> {item.keyReviewPoint}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {(data as StudyPlanData).mentorTip && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{(data as StudyPlanData).mentorTip}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => onRunCommand('/quiz')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold hover:bg-[#0D625C] shadow-sm transition"
              >
                Passer au Quiz du cours (/quiz)
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* VIEW: QUIZ INTERACTIF */}
        {payloadType === 'quiz' && (
          <div className="space-y-5">
            <p className="text-xs text-slate-600">
              Cliquez sur votre réponse pour obtenir une correction instantanée et des conseils de remédiation :
            </p>

            {data.questions?.map((q: QuizQuestion, qIndex: number) => {
              const selectedIdx = userAnswers[q.id];
              const isAnswered = selectedIdx !== undefined;
              const isCorrect = isAnswered && selectedIdx === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-extrabold text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                      Question {qIndex + 1}
                    </span>
                    {isAnswered && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Bonne réponse (+1)
                          </>
                        ) : (
                          <>
                            <X className="w-3.5 h-3.5" /> Réponse incorrecte
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                    {q.question}
                  </h4>

                  {/* Options */}
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, optIdx) => {
                      let btnStyle = 'bg-white border-slate-200 hover:border-amber-400 text-slate-800';

                      if (isAnswered) {
                        if (optIdx === q.correctIndex) {
                          btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                        } else if (optIdx === selectedIdx) {
                          btnStyle = 'bg-rose-50 border-rose-500 text-rose-950 line-through';
                        } else {
                          btnStyle = 'bg-white border-slate-200 text-slate-400 opacity-60';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          disabled={isAnswered}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`text-left p-3 rounded-xl border text-xs transition flex items-center justify-between gap-2 shadow-xs ${btnStyle}`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px] font-bold">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span>{opt}</span>
                          </span>

                          {isAnswered && optIdx === q.correctIndex && (
                            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          {isAnswered && optIdx === selectedIdx && optIdx !== q.correctIndex && (
                            <X className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation & Remediation */}
                  {showExplanations[q.id] && (
                    <div
                      className={`p-3 rounded-lg text-xs space-y-1 ${
                        isCorrect
                          ? 'bg-emerald-50/80 border border-emerald-200 text-emerald-950'
                          : 'bg-rose-50/80 border border-rose-200 text-rose-950'
                      }`}
                    >
                      <p>
                        <strong>Explication :</strong> {q.explanation}
                      </p>
                      {q.remedialTip && (
                        <p className="text-[11px] opacity-90 pt-0.5">
                          📌 <strong>Conseil révision :</strong> {q.remedialTip}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => onRunCommand('/resume')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 shadow-sm transition"
              >
                Consulter les fiches de révision (/resume)
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onRunCommand('/stop')}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition ml-auto"
              >
                Terminer la session (/stop)
              </button>
            </div>
          </div>
        )}

        {/* VIEW: SUMMARY / FLASHCARDS */}
        {payloadType === 'summary' && (
          <div className="space-y-4">
            {/* Quick Recap */}
            {(data as SummaryData).quickRecap && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-medium">
                🎯 <strong>Synthèse rapide :</strong> {(data as SummaryData).quickRecap}
              </div>
            )}

            {/* Key Concepts Grid */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Concepts & Définitions Clés
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(data as SummaryData).keyConcepts?.map((item, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl border border-slate-200 bg-white shadow-xs"
                  >
                    <span className="font-extrabold text-xs text-[#0F766E] block mb-0.5">
                      {item.term}
                    </span>
                    <p className="text-xs text-slate-700 leading-snug">{item.definition}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Golden Rules */}
            {(data as SummaryData).goldenRules && (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950">
                <span className="font-bold text-xs uppercase tracking-wider text-emerald-800 block mb-1.5">
                  ✓ Règles d'or à retenir
                </span>
                <ul className="space-y-1 list-disc list-inside">
                  {(data as SummaryData).goldenRules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Exam Traps */}
            {(data as SummaryData).examTraps && (
              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-950">
                <span className="font-bold text-xs uppercase tracking-wider text-rose-800 block mb-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  Pièges fréquents à l'examen
                </span>
                <ul className="space-y-1 list-disc list-inside">
                  {(data as SummaryData).examTraps.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => onRunCommand('/quiz')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold hover:bg-[#0D625C] shadow-sm transition"
              >
                Tester avec un Quiz (/quiz)
              </button>
              <button
                onClick={() => onRunCommand('/stop')}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition ml-auto"
              >
                Retour au Scanner (/stop)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
