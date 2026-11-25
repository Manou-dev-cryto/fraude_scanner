/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Language = 'fr' | 'ee' | 'kbp';

export type AppMode = 'scanner' | 'learning';

export type VerdictType =
  | 'Aucun indice suspect détecté'
  | 'Message suspect'
  | 'Fraude probable'
  | 'Analyse impossible / incomplète';

export type VerdictLevel = 'safe' | 'warning' | 'danger' | 'unknown';

export interface ExtractedInfo {
  sender: string;
  amount: string;
  date: string;
  reference: string;
  operationType: string;
  refundRequested: boolean;
  pinRequested: boolean;
  hasLink: boolean;
}

export interface ScanResult {
  verdict: VerdictType;
  verdictLevel: VerdictLevel;
  operator: string;
  riskScore: number;
  extractedInfo: ExtractedInfo;
  suspiciousIndices: string[];
  reassuringIndices: string[];
  explanation: string;
  advice: string;
  confidenceDisclaimer: string;
  language: Language;
}

export interface SmsExample {
  id: string;
  title: string;
  category: string;
  operator: string;
  description: string;
  sender: string;
  text: string;
}

export interface SampleCourse {
  id: string;
  title: string;
  subject: string;
  summary: string;
  content: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  remedialTip?: string;
}

export interface StudyPlanDay {
  day: number;
  title: string;
  goal: string;
  tasks: string[];
  keyReviewPoint: string;
}

export interface StudyPlanData {
  totalDays: number;
  dailyTarget: string;
  schedule: StudyPlanDay[];
  mentorTip: string;
}

export interface SummaryData {
  keyConcepts: Array<{ term: string; definition: string }>;
  goldenRules: string[];
  examTraps: string[];
  quickRecap: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot' | 'system';
  timestamp: string;
  text?: string;
  image?: string; // base64 data url
  scanResult?: ScanResult;
  learningPayload?: {
    command: string;
    type: 'course_loaded' | 'study_plan' | 'quiz' | 'summary' | 'stopped';
    data: any;
  };
}
