/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, ShieldCheck, AlertTriangle, PhoneCall, Terminal, Lock, HeartHandshake } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="sticky top-0 bg-[#14243A] text-white px-6 py-4 flex items-center justify-between border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="font-extrabold text-base">
              Guide & Règles d'Or Mobile Money au Togo
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 text-xs text-slate-700">
          {/* Important Privacy Warning */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm text-amber-900 mb-1">
                Protection des données et confidentialité
              </h4>
              <p className="leading-relaxed">
                Ne partagez <strong>JAMAIS</strong> de vraies données personnelles, mots de passe, numéros confidentiels ou codes secrets PIN. Pour vos tests et démonstrations, utilisez exclusivement les exemples fictifs fournis ou des données anonymisées.
              </p>
            </div>
          </div>

          {/* Golden Rules Togo */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-[#14243A] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#D6A84F]" />
              Les 4 Règles d'Or Anti-Arnaque au Togo
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block mb-1">1. L'Expéditeur Officiel</span>
                <p className="text-slate-600 leading-snug">
                  Un vrai SMS de notification émane de <strong>TMoney</strong> ou <strong>MoovMoney</strong>. Jamais d'un numéro ordinaire à 8 chiffres (90xxxxxx, 96xxxxxx).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block mb-1">2. Secret Absolu du PIN</span>
                <p className="text-slate-600 leading-snug">
                  Ni Togocom ni Moov Africa ne vous demandera votre code secret ou code OTP. Si quelqu'un vous le demande, c'est un voleur !
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block mb-1">3. Le Faux Dépôt par Erreur</span>
                <p className="text-slate-600 leading-snug">
                  Si un inconnu vous appelle pour réclamer un remboursement d'erreur, ne faites rien ! Vérifiez votre solde via <strong>*145#</strong> ou <strong>*155#</strong>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block mb-1">4. Tombolas et Tontines VIP</span>
                <p className="text-slate-600 leading-snug">
                  Aucun gain réel n'exige de payer des frais d'enregistrement préalables. Les tontines miracles sur WhatsApp ou liens web sont des pièges.
                </p>
              </div>
            </div>
          </div>

          {/* Numéros d'urgence Togo */}
          <div className="p-4 rounded-xl bg-[#0F766E]/10 border border-[#0F766E]/30 space-y-2">
            <h4 className="font-extrabold text-sm text-[#0F766E] flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4" />
              Numéros et Codes Officiels au Togo
            </h4>
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <span className="font-bold text-slate-900">T-Money (Togocom)</span>
                <p className="text-slate-600">Solde USSD : <code className="font-bold text-slate-900">*145#</code></p>
                <p className="text-slate-600">Service client : <code className="font-bold text-slate-900">888</code> ou <code className="font-bold text-slate-900">777</code></p>
              </div>
              <div>
                <span className="font-bold text-slate-900">Moov Money (Moov Africa)</span>
                <p className="text-slate-600">Solde USSD : <code className="font-bold text-slate-900">*155#</code></p>
                <p className="text-slate-600">Service client : <code className="font-bold text-slate-900">8000</code></p>
              </div>
            </div>
          </div>

          {/* Mode Apprendre Guide */}
          <div className="space-y-2">
            <h4 className="font-extrabold text-sm text-[#14243A] flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-amber-600" />
              Commandes du Volet Complémentaire « Apprendre »
            </h4>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="p-2.5 flex items-center justify-between">
                <code className="font-mono font-bold text-[#0F766E]">/apprendre</code>
                <span className="text-slate-600 text-right">Active le mode apprentissage avec support de cours</span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <code className="font-mono font-bold text-[#0F766E]">/plan</code>
                <span className="text-slate-600 text-right">Génère un plan de révision jusqu'à la date d'examen</span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <code className="font-mono font-bold text-[#0F766E]">/quiz</code>
                <span className="text-slate-600 text-right">QCM interactif avec correction adaptative</span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <code className="font-mono font-bold text-[#0F766E]">/resume</code>
                <span className="text-slate-600 text-right">Synthèse et fiches mémo des notions fondamentales</span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <code className="font-mono font-bold text-red-600">/stop</code>
                <span className="text-slate-600 text-right">Quitte l'apprentissage et revient au scanner</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#14243A] text-white font-bold text-xs hover:bg-slate-800 transition"
          >
            Fermer le guide
          </button>
        </div>
      </div>
    </div>
  );
};
