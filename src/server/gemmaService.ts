/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from '@google/genai';
import { runDeterministicChecks } from './fraudRules.ts';

// Initialize Gemini/Gemma client according to AI Studio skill standards
const apiKey = process.env.GEMINI_API_KEY || '';

let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function logModelFallback(context: string, error: unknown): void {
  console.error(context, {
    errorName: error instanceof Error ? error.name : 'UnknownError',
  });
}

export interface ScanRequest {
  text?: string;
  sender?: string;
  imageBase64?: string;
  mimeType?: string;
  language?: 'fr' | 'ee' | 'kbp';
}

export interface ScanResult {
  verdict: 'Aucun indice suspect détecté' | 'Message suspect' | 'Fraude probable' | 'Analyse impossible / incomplète';
  verdictLevel: 'safe' | 'warning' | 'danger' | 'unknown';
  operator: string;
  riskScore: number; // 0 (sûr) à 100 (danger critique)
  extractedInfo: {
    sender: string;
    amount: string;
    date: string;
    reference: string;
    operationType: string;
    refundRequested: boolean;
    pinRequested: boolean;
    hasLink: boolean;
  };
  suspiciousIndices: string[];
  reassuringIndices: string[];
  explanation: string;
  advice: string;
  confidenceDisclaimer: string;
  language: 'fr' | 'ee' | 'kbp';
}

export async function analyzeSmsWithGemma(req: ScanRequest): Promise<ScanResult> {
  const lang = req.language || 'fr';
  const rawText = (req.text || '').trim();
  const rawSender = (req.sender || '').trim();

  // Run deterministic rules first to ensure Togolese ground truths are anchored
  const deterministic = runDeterministicChecks(rawText, rawSender);

  // If Gemini API is not configured or fails, provide a rich deterministic fallback
  if (!aiClient) {
    return buildDeterministicFallback(rawText, rawSender, deterministic, lang);
  }

  try {
    const promptInstructions = `
Tu es l'assistant de sécurité Mobile Money de référence au Togo (T-Money Togocom et Moov Money).
Tu as été développé pour le Hackathon "Build with Gemma" à Lomé pour protéger les populations (vendeurs de marché, artisans, étudiants, zémidjans) contre les arnaques financières courantes :
1. Faux dépôts par erreur réclamant un renvoi d'argent immédiat ("Pardon j'ai envoyé par erreur...").
2. Fausses tombolas / concours réclamant des frais d'enregistrement ou de retrait.
3. Fausses tontines en ligne promettant des gains démesurés en 24h.
4. Vol de code secret PIN ou OTP sous prétexte de compte bloqué.
5. SMS envoyé depuis un numéro personnel togolais (8 chiffres 90/91/92/93/70 ou 96/97/98/99) au lieu du vrai nom d'émetteur ("TMoney" ou "MoovMoney").

RÈGLE D'OR DE PRUDENCE : Une ressemblance avec un format officiel ne prouve pas l'authenticité d'un SMS. Sans vérification du solde via *145# ou *155#, ne JAMAIS garantir à 100% qu'un message est authentique.

Langue demandée pour l'explication et le conseil : ${lang === 'ee' ? "Éwé (Eʋegbe parlé au Sud Togo, tout en gardant les montants et codes clairs)" : lang === 'kbp' ? "Kabiyè (parlé au Nord Togo)" : "Français simple, direct, populaire et bienveillant"}.

Voici les données fournies par l'utilisateur :
- Expéditeur déclaré : ${rawSender || 'Non spécifié ou dans la capture/texte'}
- Texte du SMS : "${rawText}"
${req.imageBase64 ? "- Une capture d'écran de SMS est également jointe pour lecture OCR." : ""}

Analyse en profondeur le texte et l'image (si fournie).
Extraits précisément les informations sans inventer ce qui manque.
Évalue le niveau de risque parmi ces 4 catégories strictes :
- "Aucun indice suspect détecté" (si le message respecte scrupuleusement la syntaxe officielle et n'a aucun piège)
- "Message suspect" (si certains éléments clochent ou sont inhabituels)
- "Fraude probable" (si un piège manifeste, un faux expéditeur, une demande de renvoi ou un vol de code PIN est présent)
- "Analyse impossible / incomplète" (si le message est trop court, illisible, incomplet ou hors sujet)

Réponds STRICTEMENT sous format JSON.
`;

    const parts: any[] = [];
    if (req.imageBase64) {
      parts.push({
        inlineData: {
          mimeType: req.mimeType || 'image/jpeg',
          data: req.imageBase64,
        },
      });
    }
    parts.push({ text: promptInstructions });

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: {
              type: Type.STRING,
              description: "Strictement l'un des 4 verdicts : 'Aucun indice suspect détecté', 'Message suspect', 'Fraude probable', 'Analyse impossible / incomplète'",
            },
            operator: {
              type: Type.STRING,
              description: "T-Money (Togocom), Moov Money (Moov Africa), ou Inconnu",
            },
            riskScore: {
              type: Type.INTEGER,
              description: "Score de risque de 0 à 100",
            },
            senderExtracted: {
              type: Type.STRING,
              description: "Nom ou numéro de l'expéditeur détecté",
            },
            amountExtracted: {
              type: Type.STRING,
              description: "Montant extrait en FCFA",
            },
            dateExtracted: {
              type: Type.STRING,
              description: "Date et heure extraites",
            },
            referenceExtracted: {
              type: Type.STRING,
              description: "Référence ou ID de transaction",
            },
            operationType: {
              type: Type.STRING,
              description: "Dépôt, Retrait, Transfert, Tombola, Autre",
            },
            refundRequested: {
              type: Type.BOOLEAN,
              description: "L'expéditeur demande-t-il de renvoyer de l'argent ?",
            },
            pinRequested: {
              type: Type.BOOLEAN,
              description: "Demande-t-on le code PIN ou un code secret ?",
            },
            hasLink: {
              type: Type.BOOLEAN,
              description: "Contient un lien web ?",
            },
            suspiciousIndices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Liste des indices suspects repérés",
            },
            reassuringIndices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Liste des indices rassurants",
            },
            explanation: {
              type: Type.STRING,
              description: "Explication claire et percutante dans la langue choisie",
            },
            advice: {
              type: Type.STRING,
              description: "Conseil pratique immédiat pour l'utilisateur",
            },
          },
          required: [
            'verdict',
            'operator',
            'riskScore',
            'suspiciousIndices',
            'reassuringIndices',
            'explanation',
            'advice',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');

    // Cross-fuse with deterministic safety: if deterministic spotted severe fraud (phone sender, pin demand, refund demand), upgrade verdict to Fraude probable
    let finalVerdict = parsed.verdict || deterministic.recommendedVerdict;
    if (deterministic.hasPhoneSenderFlag || deterministic.hasPinDemandFlag || deterministic.hasRefundDemandFlag) {
      finalVerdict = 'Fraude probable';
    }

    const mergedSuspicious = Array.from(new Set([...(parsed.suspiciousIndices || []), ...deterministic.ruleViolations]));
    const mergedReassuring = Array.from(new Set([...(parsed.reassuringIndices || []), ...deterministic.reassuringFactors]));

    let verdictLevel: 'safe' | 'warning' | 'danger' | 'unknown' = 'warning';
    if (finalVerdict === 'Fraude probable') {
      verdictLevel = 'danger';
    } else if (finalVerdict === 'Aucun indice suspect détecté') {
      verdictLevel = 'safe';
    } else if (finalVerdict === 'Analyse impossible / incomplète') {
      verdictLevel = 'unknown';
    }

    return {
      verdict: finalVerdict,
      verdictLevel,
      operator: parsed.operator || deterministic.operatorDetected,
      riskScore: finalVerdict === 'Fraude probable' ? Math.max(parsed.riskScore || 85, 85) : parsed.riskScore || 20,
      extractedInfo: {
        sender: parsed.senderExtracted || rawSender || 'Non identifié',
        amount: parsed.amountExtracted || 'Non mentionné',
        date: parsed.dateExtracted || 'Non mentionnée',
        reference: parsed.referenceExtracted || 'Aucune référence',
        operationType: parsed.operationType || 'Transaction standard',
        refundRequested: Boolean(parsed.refundRequested || deterministic.hasRefundDemandFlag),
        pinRequested: Boolean(parsed.pinRequested || deterministic.hasPinDemandFlag),
        hasLink: Boolean(parsed.hasLink || deterministic.hasLinkFlag),
      },
      suspiciousIndices: mergedSuspicious,
      reassuringIndices: mergedReassuring,
      explanation: parsed.explanation || formatFallbackExplanation(finalVerdict, lang),
      advice: parsed.advice || formatFallbackAdvice(finalVerdict, parsed.operator || deterministic.operatorDetected, lang),
      confidenceDisclaimer: "Limite de confiance : Une ressemblance avec un format officiel ne garantit pas l'authenticité d'un SMS. Vérifiez toujours votre solde réel via le code USSD officiel (*145# pour T-Money, *155# pour Moov Money).",
      language: lang,
    };
  } catch (err: any) {
    logModelFallback('Gemma scan error; using deterministic engine fallback', err);
    return buildDeterministicFallback(rawText, rawSender, deterministic, lang);
  }
}

function buildDeterministicFallback(
  rawText: string,
  rawSender: string,
  det: ReturnType<typeof runDeterministicChecks>,
  lang: 'fr' | 'ee' | 'kbp'
): ScanResult {
  const verdict = det.recommendedVerdict;
  let verdictLevel: 'safe' | 'warning' | 'danger' | 'unknown' = 'warning';
  let riskScore = 40;

  if (verdict === 'Fraude probable') {
    verdictLevel = 'danger';
    riskScore = 90;
  } else if (verdict === 'Aucun indice suspect détecté') {
    verdictLevel = 'safe';
    riskScore = 15;
  } else if (verdict === 'Analyse impossible / incomplète') {
    verdictLevel = 'unknown';
    riskScore = 50;
  }

  return {
    verdict,
    verdictLevel,
    operator: det.operatorDetected,
    riskScore,
    extractedInfo: {
      sender: rawSender || (det.hasPhoneSenderFlag ? 'Numéro mobile personnel' : 'Opérateur officiel'),
      amount: rawText.match(/\d+(?:[.,\s]\d+)?\s*(?:FCFA|F\s*CFA|F)/i)?.[0] || 'Non identifié',
      date: new Date().toLocaleDateString('fr-TG'),
      reference: rawText.match(/(?:ref|id)\s*:\s*([a-z0-9-]+)/i)?.[1] || 'Non trouvée',
      operationType: det.hasRefundDemandFlag ? "Demande d'erreur de renvoi" : det.hasPrizeScamFlag ? 'Fausse tombola' : 'Dépôt / Transfert',
      refundRequested: det.hasRefundDemandFlag,
      pinRequested: det.hasPinDemandFlag,
      hasLink: det.hasLinkFlag,
    },
    suspiciousIndices: det.ruleViolations.length ? det.ruleViolations : ['Aucun indice frauduleux flagrant décelé'],
    reassuringIndices: det.reassuringFactors.length ? det.reassuringFactors : ['Structure semblable aux messages de notification'],
    explanation: formatFallbackExplanation(verdict, lang),
    advice: formatFallbackAdvice(verdict, det.operatorDetected, lang),
    confidenceDisclaimer: "Limite de confiance : Une ressemblance avec un format officiel ne garantit pas l'authenticité d'un SMS. Vérifiez toujours votre solde réel via le code USSD officiel (*145# pour T-Money, *155# pour Moov Money).",
    language: lang,
  };
}

function formatFallbackExplanation(verdict: string, lang: 'fr' | 'ee' | 'kbp'): string {
  if (lang === 'ee') {
    if (verdict === 'Fraude probable') {
      return "Kpɔ nyuie ! Akayo le eme. Ame aɖe le agbagba dzem be yeable wò bene nàɖo ga ɖee. Mègawɔ naneke o !";
    }
    if (verdict === 'Message suspect') {
      return "Dzesi aɖewo me sɔ tututu o. Kpɔ nyuie eye nàkpɔ wò ga le fon me kaba gbɔxɔ nàwɔ naneke.";
    }
    return "Míekpɔ akayo kpeɖii aɖeke le SMS sia me o, gake gbeɖe mègaka ɖe edzi blibo o va se ɖe esime nèkpɔ wò ga tututu.";
  }
  if (lang === 'kbp') {
    if (verdict === 'Fraude probable') {
      return "Cɔna camɩyɛ ! Pɩkɛ kʊmɛlɛmɩŋ tɔm. Pɔsɔɔlɩ se pɛcɛbɩ-ŋ nɛ ŋtɩyɩ-wɛ liidiye. Taañɔ tɔm ndʊ !";
    }
    return "Tɔm ndʊ tɩwɛ camɩyɛ pazɩ gba, ɛlɛ cɔna ña-liidiye nɛ pʊcɔ ŋtɩyɩ-ɩ nabʊyʊ.";
  }

  // French default
  if (verdict === 'Fraude probable') {
    return "Attention ! Plusieurs signaux concordants indiquent une tentative d'arnaque (smishing). L'expéditeur usurpe l'identité de l'opérateur ou vous presse de renvoyer de l'argent suite à une prétendue 'erreur'.";
  }
  if (verdict === 'Message suspect') {
    return "Ce message présente des anomalies (absence de nouveau solde, lien web suspect ou expéditeur douteux). Une vérification manuelle auprès de votre opérateur est indispensable.";
  }
  if (verdict === 'Analyse impossible / incomplète') {
    return "Le texte fourni est trop court, incomplet ou illisible pour identifier l'opérateur et valider la transaction.";
  }
  return "Le message semble respecter le format habituel de notification. Cependant, les fraudeurs peuvent copier la syntaxe : votre solde réel USSD est le seul juge d'authenticité.";
}

function formatFallbackAdvice(verdict: string, operator: string, lang: 'fr' | 'ee' | 'kbp'): string {
  const code = operator.includes('Moov') ? '*155#' : '*145#';
  const call = operator.includes('Moov') ? '8000' : '888';

  if (lang === 'ee') {
    return `Tee ${code} le wò fon dzi kaba nàkpɔ wò ga tututu. Mègagblɔ wò PIN na ame aɖeke gbeɖe o ! Ne kuxu le eme la, yɔ ${call}.`;
  }
  if (lang === 'kbp') {
    return `Maa ${code} nɛ ŋna ña-liidiye maɣmaɣ. Taaheyi nɔɔyʊ ña-koodi PIN ! Yaa ${call}.`;
  }

  if (verdict === 'Fraude probable') {
    return `1. NE RENVOYEZ AUCUN ARGENT et ne cliquez sur aucun lien.\n2. Ne communiquez JAMAIS votre code secret PIN.\n3. Tapez immédiatement ${code} sur votre téléphone pour vérifier si votre solde a réellement augmenté.\n4. Si l'individu insiste par appel, bloquez son numéro et signalez-le au service client (${call}).`;
  }
  return `Vérifiez systématiquement votre solde réel en tapant ${code} sur votre clavier d'appel avant toute action. Service client officiel : ${call}.`;
}

// -------------------------------------------------------------
// MODE APPRENDRE (/apprendre, /plan, /quiz, /resume, /stop)
// -------------------------------------------------------------

export interface LearningRequest {
  command: '/apprendre' | '/plan' | '/quiz' | '/resume' | '/stop' | string;
  courseText?: string;
  courseTitle?: string;
  examDate?: string;
  studentAnswer?: string;
  currentQuestionIndex?: number;
  history?: any[];
}

export interface LearningResponse {
  command: string;
  status: 'active' | 'stopped' | 'info';
  message: string;
  payload?: {
    type: 'course_loaded' | 'study_plan' | 'quiz' | 'quiz_correction' | 'summary' | 'stopped';
    data: any;
  };
}

function getCourseSections(course: string): string[] {
  const sections = course
    .split(/(?<=[.!?])\s+|\n+/)
    .map((section) => section.replace(/^[\s#>*\d.-]+/, '').trim())
    .filter((section) => section.length >= 20);

  if (sections.length >= 3) {
    return sections.slice(0, 20);
  }

  const words = course.split(/\s+/);
  const chunks: string[] = [];
  for (let index = 0; index < words.length; index += 24) {
    const chunk = words.slice(index, index + 24).join(' ').trim();
    if (chunk.length >= 35) chunks.push(chunk);
  }
  return chunks.slice(0, 20);
}

function buildCourseQuiz(course: string) {
  const sections = getCourseSections(course);
  const distractors = [
    "Cette information n'apparaît pas dans le support.",
    "Le support ne donne pas cette précision.",
    "Aucune de ces affirmations ne correspond au passage.",
  ];

  return {
    questions: sections.slice(0, 3).map((section, questionIndex) => {
      const options = [section.slice(0, 180)];
      for (const candidate of sections) {
        if (candidate !== section && options.length < 4) {
          options.push(candidate.slice(0, 180));
        }
      }
      for (const distractor of distractors) {
        if (options.length < 4) options.push(distractor);
      }

      const correctIndex = questionIndex % 4;
      const [correctOption] = options.splice(0, 1);
      options.splice(correctIndex, 0, correctOption);

      return {
        id: questionIndex + 1,
        question: `Quelle information suit le début de passage « ${section.split(/\s+/).slice(0, 4).join(' ')}… » ?`,
        options,
        correctIndex,
        explanation: `Cette affirmation reprend un passage du support : « ${section.slice(0, 240)} ».`,
        remedialTip: 'Relisez le passage correspondant dans votre document.',
      };
    }),
  };
}

function buildCourseSummary(course: string) {
  const sections = getCourseSections(course);
  return {
    keyConcepts: sections.slice(0, 5).map((section, index) => ({
      term: `Point clé ${index + 1}`,
      definition: section,
    })),
    goldenRules: sections.slice(0, 4),
    examTraps: [
      'Vérifiez les conditions, exceptions et définitions précises dans le support avant de répondre.',
    ],
    quickRecap: sections.slice(0, 3).join(' '),
  };
}

export async function handleLearningCommand(req: LearningRequest): Promise<LearningResponse> {
  const cmd = req.command.trim().toLowerCase();
  const course = req.courseText || '';
  const title = req.courseTitle || 'Cours importé';

  if (cmd === '/stop') {
    return {
      command: '/stop',
      status: 'stopped',
      message: "Mode apprentissage arrêté. Retour immédiat au Scanner d'arnaques Mobile Money.",
      payload: {
        type: 'stopped',
        data: {},
      },
    };
  }

  if (cmd === '/apprendre') {
    if (!course.trim()) {
      return {
        command: '/apprendre',
        status: 'active',
        message: 'Mode Apprendre activé. Importez votre cours en PDF, TXT ou MD avec le bouton prévu sous la conversation, puis utilisez /resume, /quiz ou /plan.',
      };
    }

    return {
      command: '/apprendre',
      status: 'active',
      message: `Mode Apprentissage activé avec succès pour « ${title} » ! Vous pouvez maintenant utiliser :\n• /plan : pour générer un plan de révision jusqu'à l'examen\n• /quiz : pour tester vos connaissances avec correction adaptative\n• /resume : pour synthétiser les fiches de révision essentielles\n• /stop : pour revenir au scanner d'arnaques à tout moment.`,
      payload: {
        type: 'course_loaded',
        data: {
          title,
          wordCount: course.split(/\s+/).length,
          preview: course.slice(0, 300) + '...',
        },
      },
    };
  }

  if (['/plan', '/quiz', '/resume'].includes(cmd) && !course.trim()) {
    return {
      command: cmd,
      status: 'info',
      message: 'Importez d’abord votre support de cours en PDF, TXT ou MD pour créer un plan, un quiz ou un résumé basé sur son contenu.',
    };
  }

  const learningMaterial = course.slice(0, 18000);

  if (cmd === '/plan') {
    const examDateStr = req.examDate || 'dans 7 jours';
    let planData: any;

    if (aiClient && course) {
      try {
        const response = await aiClient.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: `Génère un plan de révision complet et structuré pour un étudiant togolais préparant son examen prévu pour : "${examDateStr}".
Voici le cours :
${learningMaterial}

Retourne un JSON structuré avec :
{
  "totalDays": nombre de jours conseillé,
  "dailyTarget": "Recommandation d'heures par jour",
  "schedule": [
    { "day": 1, "title": "Thème du jour", "goal": "Objectif précis", "tasks": ["tâche 1", "tâche 2"], "keyReviewPoint": "Point clé à mémoriser" }
  ],
  "mentorTip": "Conseil méthodologique percutant"
}`,
          config: { responseMimeType: 'application/json' },
        });
        planData = JSON.parse(response.text || '{}');
      } catch (e) {
        logModelFallback('Plan generation fallback', e);
      }
    }

    if (!planData || !planData.schedule) {
      const sections = getCourseSections(course);
      const dayCount = Math.min(5, Math.max(1, sections.length));
      const schedule = Array.from({ length: dayCount }, (_, index) => {
        const content = sections.slice(
          Math.floor(index * sections.length / dayCount),
          Math.floor((index + 1) * sections.length / dayCount)
        );
        const topic = content.join(' ').slice(0, 220);
        return {
          day: index + 1,
          title: `Révision du support — partie ${index + 1}`,
          goal: topic || `Revoir et mémoriser les notions de la partie ${index + 1} du support.`,
          tasks: ['Lire activement cette partie', 'Noter les notions à retenir', 'Se tester avec /quiz'],
          keyReviewPoint: topic || 'Reprendre les définitions et exemples du cours.',
        };
      });
      planData = {
        totalDays: dayCount,
        dailyTarget: '1h30 par jour',
        schedule,
        mentorTip: 'Révisez par sessions courtes, puis utilisez /quiz pour vérifier ce que vous avez retenu du document.',
      };
    }

    return {
      command: '/plan',
      status: 'active',
      message: `Voici votre plan de révision personnalisé pour « ${title} » (Échéance : ${examDateStr}) :`,
      payload: {
        type: 'study_plan',
        data: planData,
      },
    };
  }

  if (cmd === '/quiz') {
    let quizData: any;
    if (aiClient && course) {
      try {
        const response = await aiClient.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: `À partir du cours ci-dessous, génère une série de 3 questions à choix multiples (QCM) adaptées à un examen académique.
Chaque question doit comporter 4 options, l'indice de la bonne réponse (0, 1, 2 ou 3), une explication claire et un conseil de révision si l'étudiant se trompe.

Cours :
${learningMaterial}

Format JSON requis :
{
  "questions": [
    {
      "id": 1,
      "question": "Énoncé précis de la question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Pourquoi cette réponse est correcte selon le cours",
      "remedialTip": "Point à relire en cas d'erreur"
    }
  ]
}`,
          config: { responseMimeType: 'application/json' },
        });
        quizData = JSON.parse(response.text || '{}');
      } catch (e) {
        logModelFallback('Quiz generation fallback', e);
      }
    }

    if (!quizData || !quizData.questions || quizData.questions.length === 0) {
      quizData = buildCourseQuiz(course);
    }

    return {
      command: '/quiz',
      status: 'active',
      message: `Quiz interactif de révision : ${quizData.questions.length} questions pour tester votre compréhension de « ${title} » !`,
      payload: {
        type: 'quiz',
        data: quizData,
      },
    };
  }

  if (cmd === '/resume') {
    let summaryData: any;
    if (aiClient && course) {
      try {
        const response = await aiClient.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: `Crée des fiches de révision et un résumé percutant pour ce cours :
          ${learningMaterial}

Format JSON :
{
  "keyConcepts": [
    { "term": "Concept ou terme clé", "definition": "Définition courte et claire" }
  ],
  "goldenRules": [
    "Règle incontournable 1",
    "Règle incontournable 2"
  ],
  "examTraps": [
    "Piège classique à éviter le jour de l'examen"
  ],
  "quickRecap": "Synthèse en 3 phrases simples pour mémorisation rapide"
}`,
          config: { responseMimeType: 'application/json' },
        });
        summaryData = JSON.parse(response.text || '{}');
      } catch (e) {
        logModelFallback('Summary generation fallback', e);
      }
    }

    if (!summaryData || !summaryData.keyConcepts) {
      summaryData = buildCourseSummary(course);
    }

    return {
      command: '/resume',
      status: 'active',
      message: `Fiche de révision et synthèse express pour « ${title} » :`,
      payload: {
        type: 'summary',
        data: summaryData,
      },
    };
  }

  return {
    command: cmd,
    status: 'info',
    message: `Commande non reconnue : "${cmd}". En mode Apprentissage, vous pouvez utiliser :/apprendre, /plan, /quiz, /resume, ou /stop pour revenir au scanner d'arnaques.`,
  };
}
