/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import officialFormats from '../data/official_formats.json' with { type: 'json' };

export interface DeterministicScanResult {
  hasPhoneSenderFlag: boolean;
  hasRefundDemandFlag: boolean;
  hasPinDemandFlag: boolean;
  hasPrizeScamFlag: boolean;
  hasTontineScamFlag: boolean;
  hasLinkFlag: boolean;
  operatorDetected: 'T-Money' | 'Moov Money' | 'Inconnu';
  ruleViolations: string[];
  reassuringFactors: string[];
  recommendedVerdict: 'Aucun indice suspect détecté' | 'Message suspect' | 'Fraude probable' | 'Analyse impossible / incomplète';
}

export function runDeterministicChecks(text: string, senderInput?: string): DeterministicScanResult {
  const normalized = (text || '').toLowerCase();
  const violations: string[] = [];
  const reassuring: string[] = [];

  // 1. Check for standard Togolese personal mobile numbers in sender or text
  // Togo mobile numbers are 8 digits starting with 90, 91, 92, 93, 70, 71 (Togocom) or 96, 97, 98, 99 (Moov)
  const phonePattern = /(?:\+?228\s?)?(?:90|91|92|93|96|97|98|99|70|71)\d{6}/i;
  const isSenderPhone = Boolean(senderInput && phonePattern.test(senderInput.replace(/\s+/g, '')));

  // Check operator identification
  let operatorDetected: 'T-Money' | 'Moov Money' | 'Inconnu' = 'Inconnu';
  if (/t-?money|togocom/i.test(normalized)) {
    operatorDetected = 'T-Money';
  } else if (/moov|flooz/i.test(normalized)) {
    operatorDetected = 'Moov Money';
  }

  // SENDER VERIFICATION
  let hasPhoneSenderFlag = false;
  if (senderInput) {
    const cleanSender = senderInput.trim().toUpperCase();
    if (['TMONEY', 'T-MONEY', 'TOGOCOM'].includes(cleanSender)) {
      reassuring.push("Expéditeur conforme à l'identifiant officiel T-Money.");
    } else if (['MOOVMONEY', 'MOOV', 'MOOV_AFRICA'].includes(cleanSender)) {
      reassuring.push("Expéditeur conforme à l'identifiant officiel Moov Money.");
    } else if (isSenderPhone) {
      hasPhoneSenderFlag = true;
      violations.push(`Expéditeur suspect : émis depuis un numéro mobile personnel togolais (${senderInput}) alors que les SMS officiels utilisent uniquement 'TMoney' ou 'MoovMoney'.`);
    }
  }

  // 2. CHECK REFUND SCAM (Arnaque au faux dépôt / renvoi d'erreur)
  const refundPatterns = [
    /renvoy(er|ez|e)\b/i,
    /erreur\b.*(renvoi|rembours|transfert|argent)/i,
    /pardon.*(renvoy|erreur)/i,
    /medicament|hôpital|urgence/i,
    /envoie.*sur\s*(le)?\s*(9\d|7\d)/i,
    /transferer.*sur/i,
  ];
  const hasRefundDemandFlag = refundPatterns.some(p => p.test(normalized));
  if (hasRefundDemandFlag) {
    violations.push("Demande de renvoi d'argent ou appel pressant évoquant une 'erreur' : technique classique d'escroquerie au faux dépôt au Togo.");
  }

  // 3. CHECK PIN / OTP PHISHING
  const pinPatterns = [
    /code\s*(secret|pin|otp|confidentiel)/i,
    /mot\s*de\s*passe/i,
    /bloqu(er|é|e)\b.*(code|confir)/i,
    /reactiv(er|ation).*code/i,
  ];
  const hasPinDemandFlag = pinPatterns.some(p => p.test(normalized));
  if (hasPinDemandFlag) {
    violations.push("Tentative de vol de code secret : Ni Togocom ni Moov Africa ne demande JAMAIS votre code PIN ou code OTP !");
  }

  // 4. CHECK TOMBOLA / LOTTERY SCAM
  const prizePatterns = [
    /felicitation/i,
    /tire\s*au\s*sort/i,
    /gagn(e|é|ez|er)\b.*\d+/i,
    /tombola/i,
    /lot\b/i,
    /frais\s*d['’]?(enregistrement|dossier|recouvrement)/i,
  ];
  const hasPrizeScamFlag = prizePatterns.some(p => p.test(normalized));
  if (hasPrizeScamFlag) {
    violations.push("Promesse de gain ou fausse tombola exigeant un appel ou des frais préalables : arnaque avérée.");
  }

  // 5. CHECK TONTINE / PONZI SCAM
  const tontinePatterns = [
    /tontine\s*(solidaire|express|vip|rapide|en\s*ligne)/i,
    /misez\b.*\d+/i,
    /recevez\b.*\d+.*24h/i,
    /multipli(er|ez)/i,
  ];
  const hasTontineScamFlag = tontinePatterns.some(p => p.test(normalized));
  if (hasTontineScamFlag) {
    violations.push("Fausse tontine en ligne promettant des rendements irréalistes et rapides : escroquerie financière.");
  }

  // 6. CHECK SUSPICIOUS LINKS
  const linkPattern = /https?:\/\/[^\s]+|bit\.ly\/[^\s]+|tinyurl\.com\/[^\s]+/i;
  const hasLinkFlag = linkPattern.test(normalized);
  if (hasLinkFlag) {
    violations.push("Présence d'un lien web externe dans le SMS : les opérateurs togolais n'envoient pas de liens suspects raccourcis.");
  }

  // CHECK OFFICIAL REASSURING ELEMENTS
  if (/ref\s*:\s*[a-z0-9]+/i.test(normalized) || /id\s*:\s*[a-z0-9]+/i.test(normalized)) {
    reassuring.push("Présence d'une référence d'identification de transaction.");
  }
  if (/solde/i.test(normalized)) {
    reassuring.push("Mention d'un solde dans la formulation.");
  }

  // SYNTHESIS VERDICT
  let recommendedVerdict: 'Aucun indice suspect détecté' | 'Message suspect' | 'Fraude probable' | 'Analyse impossible / incomplète';

  if (!text || text.trim().length < 15) {
    recommendedVerdict = 'Analyse impossible / incomplète';
  } else if (hasPinDemandFlag || hasPhoneSenderFlag || (hasRefundDemandFlag && violations.length >= 1) || hasPrizeScamFlag || hasTontineScamFlag) {
    recommendedVerdict = 'Fraude probable';
  } else if (violations.length > 0 || hasLinkFlag) {
    recommendedVerdict = 'Message suspect';
  } else if (reassuring.length >= 2 && !hasPhoneSenderFlag) {
    recommendedVerdict = 'Aucun indice suspect détecté';
  } else {
    recommendedVerdict = 'Message suspect';
  }

  return {
    hasPhoneSenderFlag,
    hasRefundDemandFlag,
    hasPinDemandFlag,
    hasPrizeScamFlag,
    hasTontineScamFlag,
    hasLinkFlag,
    operatorDetected,
    ruleViolations: violations,
    reassuringFactors: reassuring,
    recommendedVerdict,
  };
}
