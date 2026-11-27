/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header.tsx';
import { ScanResultCard } from './components/ScanResultCard.tsx';
import { LearningCard } from './components/LearningCard.tsx';
import { ChatInput } from './components/ChatInput.tsx';
import { HelpModal } from './components/HelpModal.tsx';
import { LOCAL_UPLOAD_LIMIT_BYTES, VERCEL_UPLOAD_LIMIT_BYTES } from './uploadLimits.ts';
import {
  ChatMessage,
  Language,
  AppMode,
  ScanResult
} from './types.ts';
import {
  ShieldCheck,
  Bot,
  User,
  Sparkles,
  RotateCcw,
  GraduationCap,
  AlertCircle,
  HelpCircle,
  MessageSquare,
  ArrowRight
} from 'lucide-react';

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [mode, setMode] = useState<AppMode>('scanner');
  const [language, setLanguage] = useState<Language>('fr');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingCourse, setIsUploadingCourse] = useState(false);
  const [uploadedCourse, setUploadedCourse] = useState<{ title: string; content: string } | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial greeting message
    const initialGreeting: ChatMessage = {
      id: 'msg-welcome',
      sender: 'bot',
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      text: "👋 Miawoé zɔ ! Bienvenue sur l'Assistant Mobile Money & Fraude Scanner (Togo 🇹🇬), propulsé par Gemma.\n\n🛡️ **Mode Scanner d'arnaques (Actif par défaut) :**\nCollez un SMS suspect ou ajoutez une capture d'écran pour vérifier en quelques secondes s'il s'agit d'un vrai dépôt ou d'une tentative d'escroquerie (faux transfert, fausse tombola, fausse tontine).\n\n🎓 **Volet Complémentaire « Apprendre » :**\nTapez la commande `/apprendre` pour activer le mode révision de cours, `/plan` pour un planning d'étude, `/quiz` pour tester vos connaissances, ou `/stop` pour revenir au scanner.",
    };
    setMessages([initialGreeting]);
  }, []);

  const handleUploadLearningFile = async (file: File) => {
    const uploadLimitBytes = import.meta.env.DEV
      ? LOCAL_UPLOAD_LIMIT_BYTES
      : VERCEL_UPLOAD_LIMIT_BYTES;
    if (file.size > uploadLimitBytes) {
      const uploadLimitMiB = uploadLimitBytes / (1024 * 1024);
      setMessages((prev) => [...prev, {
        id: `upload-err-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: `Le fichier dépasse la limite autorisée de ${uploadLimitMiB} MiB${import.meta.env.DEV ? ' en local' : ' en production'}.`,
      }]);
      return;
    }

    setIsUploadingCourse(true);
    setIsLoading(true);
    try {
      const fileDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string'
          ? resolve(reader.result)
          : reject(new Error('Lecture du fichier impossible.'));
        reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
        reader.readAsDataURL(file);
      });
      const fileBase64 = fileDataUrl.split(',')[1];
      if (!fileBase64) {
        throw new Error('Le contenu du fichier est vide.');
      }

      const response = await fetch('/api/learning/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, fileBase64 }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || `Erreur serveur (${response.status})`);
      }

      setUploadedCourse({ title: result.title, content: result.content });
      setMode('learning');
      setMessages((prev) => [...prev, {
        id: `upload-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: `Le support « ${file.name} » est prêt (${result.wordCount} mots extraits). Vous pouvez maintenant demander /resume, /quiz ou /plan.`,
      }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.';
      console.error('Learning file upload error:', error);
      setMessages((prev) => [...prev, {
        id: `upload-err-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: `Impossible d’importer le support : ${message}`,
      }]);
    } finally {
      setIsUploadingCourse(false);
      setIsLoading(false);
    }
  };

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Handle Scanning an SMS
  const handleSendScan = async (data: {
    text: string;
    sender?: string;
    imageBase64?: string;
    mimeType?: string;
  }) => {
    const userMsgId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      text: data.text || "Analyse d'une capture d'écran SMS",
      image: data.imageBase64 ? `data:${data.mimeType || 'image/jpeg'};base64,${data.imageBase64}` : undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: data.text,
          sender: data.sender,
          imageBase64: data.imageBase64,
          mimeType: data.mimeType,
          language,
        }),
      });

      if (!response.ok) {
        throw new Error(`Erreur serveur (${response.status})`);
      }

      const scanResult: ScanResult = await response.json();

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        scanResult,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error('Scan error:', err);
      const errorMsg: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: `⚠️ Désolé, une erreur est survenue lors de l'analyse : ${err.message || 'Veuillez réessayer'}.`,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Learning Mode Commands (/apprendre, /plan, /quiz, /resume, /stop)
  const handleRunCommand = async (commandString: string) => {
    const cmd = commandString.trim().toLowerCase();

    // Display user command in chat
    const userMsg: ChatMessage = {
      id: `user-cmd-${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      text: cmd,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: cmd,
          courseText: uploadedCourse?.content || '',
          courseTitle: uploadedCourse?.title || '',
          examDate: 'dans 7 jours',
        }),
      });

      if (!response.ok) {
        throw new Error(`Erreur traitement commande (${response.status})`);
      }

      const result = await response.json();

      // Update app mode based on response
      if (cmd === '/stop') {
        setMode('scanner');
      } else if (['/apprendre', '/plan', '/quiz', '/resume'].includes(cmd)) {
        setMode('learning');
      }

      const botMsg: ChatMessage = {
        id: `bot-cmd-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: result.message,
        learningPayload: result.payload
          ? {
              command: result.command,
              type: result.payload.type,
              data: result.payload.data,
            }
          : undefined,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error('Command error:', err);
      const errorMsg: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: `⚠️ Erreur lors de l'exécution de la commande ${cmd} : ${err.message}`,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset conversation
  const handleResetConversation = () => {
    setMessages([
      {
        id: `msg-reset-${Date.now()}`,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        text: "🔄 Nouvelle session démarrée. Vous êtes en mode **Scanner d'arnaques Mobile Money** (T-Money & Moov Money).\n\nCollez un SMS ou envoyez une capture pour analyse immédiate.",
      },
    ]);
    setMode('scanner');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      {/* Header */}
      <Header
        mode={mode}
        onModeToggle={(nextMode) => {
          if (nextMode === 'learning' && mode === 'scanner') {
            void handleRunCommand('/apprendre');
          } else if (nextMode === 'scanner' && mode === 'learning') {
            void handleRunCommand('/stop');
          }
        }}
        language={language}
        onLanguageChange={setLanguage}
        onOpenHelp={() => setIsHelpOpen(true)}
      />

      {/* Main Chat Stream Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 overflow-y-auto space-y-5">
        {/* Reset session button pill */}
        <div className="flex justify-center">
          <button
            onClick={handleResetConversation}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 text-[11px] font-semibold shadow-xs hover:shadow transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Réinitialiser la conversation</span>
          </button>
        </div>

        {/* Message List */}
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                  isUser
                    ? 'bg-[#0F766E] text-white'
                    : mode === 'learning'
                    ? 'bg-amber-600 text-white'
                    : 'bg-[#14243A] text-white'
                }`}
              >
                {isUser ? (
                  <User className="w-4 h-4" />
                ) : mode === 'learning' ? (
                  <GraduationCap className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4 text-emerald-300" />
                )}
              </div>

              {/* Message Bubble Container */}
              <div className={`max-w-3xl space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                {/* User/Bot label and timestamp */}
                <div
                  className={`flex items-center gap-2 text-[10px] text-slate-600 px-1 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="font-semibold text-slate-700">
                    {isUser ? 'Vous' : mode === 'learning' ? 'Assistant Gemma (Étude)' : 'Assistant Sécurité Gemma'}
                  </span>
                  <span>• {msg.timestamp}</span>
                </div>

                {/* Text Bubble */}
                {msg.text && (
                  <div
                    className={`rounded-2xl p-4 text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                      isUser
                        ? 'bg-[#14243A] text-white rounded-tr-xs'
                        : 'bg-white border border-slate-200/90 text-slate-800 rounded-tl-xs shadow-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                )}

                {/* Image Attachment (if user sent a screenshot) */}
                {msg.image && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm max-w-xs mt-1">
                    <img
                      src={msg.image}
                      alt="Capture envoyée"
                      className="w-full h-auto object-contain max-h-56 bg-black"
                    />
                  </div>
                )}

                {/* Rich Scan Result Card */}
                {msg.scanResult && <ScanResultCard result={msg.scanResult} />}

                {/* Rich Learning Payload Card */}
                {msg.learningPayload && (
                  <LearningCard
                    command={msg.learningPayload.command}
                    payloadType={msg.learningPayload.type}
                    data={msg.learningPayload.data}
                    onRunCommand={handleRunCommand}
                  />
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Bubble */}
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#14243A] text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-emerald-300 animate-pulse" />
            </div>
            <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-xs shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>
                  {isUploadingCourse
                    ? 'Lecture de votre support de cours...'
                    : mode === 'learning'
                    ? 'Gemma génère vos ressources pédagogiques...'
                    : 'Gemma analyse la syntaxe, l\'expéditeur et les formats officiels...'}
                </span>
              </div>
              <div className="flex space-x-1.5 pt-1">
                <span className="w-2 h-2 rounded-full bg-[#0F766E] animate-bounce"></span>
                <span
                  className="w-2 h-2 rounded-full bg-[#0F766E] animate-bounce"
                  style={{ animationDelay: '0.2s' }}
                ></span>
                <span
                  className="w-2 h-2 rounded-full bg-[#0F766E] animate-bounce"
                  style={{ animationDelay: '0.4s' }}
                ></span>
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </main>

      {/* Input Dock */}
      <ChatInput
        onSend={handleSendScan}
        isLoading={isLoading}
        isUploadingCourse={isUploadingCourse}
        isLearningMode={mode === 'learning'}
        uploadedCourseName={uploadedCourse?.title || null}
        onUploadLearningFile={handleUploadLearningFile}
        onRemoveLearningFile={() => setUploadedCourse(null)}
        onRunCommand={handleRunCommand}
      />

      {/* Help Modal */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
}
