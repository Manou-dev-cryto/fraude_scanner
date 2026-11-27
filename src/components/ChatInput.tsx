/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Image as ImageIcon,
  X,
  PhoneCall,
  Terminal,
  Loader2,
  FileUp,
  FileText
} from 'lucide-react';
import { VERCEL_UPLOAD_LIMIT_BYTES } from '../uploadLimits.ts';

interface ChatInputProps {
  onSend: (data: { text: string; sender?: string; imageBase64?: string; mimeType?: string }) => void;
  isLoading: boolean;
  isUploadingCourse: boolean;
  isLearningMode: boolean;
  uploadedCourseName: string | null;
  onUploadLearningFile: (file: File) => void;
  onRemoveLearningFile: () => void;
  onRunCommand: (cmd: string) => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  isLoading,
  isUploadingCourse,
  isLearningMode,
  uploadedCourseName,
  onUploadLearningFile,
  onRemoveLearningFile,
  onRunCommand,
}) => {
  const [text, setText] = useState('');
  const [sender, setSender] = useState('');
  const [showSenderField, setShowSenderField] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [imageError, setImageError] = useState('');
  const [showSlashMenu, setShowSlashMenu] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const learningFileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const slashCommands = [
    { cmd: '/apprendre', desc: 'Activer le mode apprentissage avec un cours' },
    { cmd: '/plan', desc: 'Générer un plan de révision jusqu\'à l\'examen' },
    { cmd: '/quiz', desc: 'Lancer un QCM avec correction et feedback' },
    { cmd: '/resume', desc: 'Produire un résumé et des fiches mémo' },
    { cmd: '/stop', desc: 'Quitter et revenir au scanner d\'arnaques' },
  ];

  // Detect slash typing
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);
    if (val.startsWith('/') && !val.includes(' ')) {
      setShowSlashMenu(true);
    } else {
      setShowSlashMenu(false);
    }
  };

  const handleSelectSlashCommand = (cmd: string) => {
    setShowSlashMenu(false);
    setText('');
    onRunCommand(cmd);
  };

  // Handle image upload & base64 conversion
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner un fichier image valide (capture d\'écran PNG ou JPG).');
      return;
    }

    if (import.meta.env.PROD && file.size > VERCEL_UPLOAD_LIMIT_BYTES) {
      setImageError('La capture dépasse la limite autorisée de 3 MiB en production.');
      e.target.value = '';
      return;
    }

    setImageError('');
    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleLearningFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onUploadLearningFile(file);
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setImageError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;

    const trimmed = text.trim();
    if (!trimmed && !imagePreview) return;

    // Check if user submitted a slash command via text
    if (trimmed.startsWith('/')) {
      const command = trimmed.split(' ')[0].toLowerCase();
      onRunCommand(command);
      setText('');
      return;
    }

    let base64Clean: string | undefined = undefined;
    if (imagePreview) {
      base64Clean = imagePreview.split(',')[1];
    }

    onSend({
      text: trimmed,
      sender: sender.trim() || undefined,
      imageBase64: base64Clean,
      mimeType: imageMime,
    });

    setText('');
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="relative bg-white border-t border-slate-200 shadow-xl p-3 sm:p-4">
      <div className="max-w-4xl mx-auto space-y-2">
        {/* Slash Command Autocomplete Drawer */}
        {showSlashMenu && (
          <div className="absolute bottom-full mb-2 left-4 right-4 sm:left-auto sm:w-96 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden z-20">
            <div className="px-3 py-2 bg-[#14243A] text-white text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[#D6A84F]" />
              Commandes « / » disponibles
            </div>
            <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {slashCommands.map((sc) => (
                <button
                  key={sc.cmd}
                  onClick={() => handleSelectSlashCommand(sc.cmd)}
                  className="w-full text-left px-3 py-2 hover:bg-amber-50 flex items-center justify-between text-xs transition"
                >
                  <span className="font-mono font-bold text-[#0F766E]">{sc.cmd}</span>
                  <span className="text-slate-500 text-[11px]">{sc.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Learning Mode Course Upload */}
        {isLearningMode && (
          <div className="flex items-center justify-between flex-wrap gap-2 px-3 py-2 bg-amber-50/80 border border-amber-200 rounded-xl text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="w-4 h-4 shrink-0 text-amber-600" />
              {uploadedCourseName ? (
                <span className="truncate font-semibold text-amber-900" title={uploadedCourseName}>
                  {uploadedCourseName}
                </span>
              ) : (
                <span className="text-amber-900">
                  Importez votre cours (PDF, TXT ou MD) pour créer un résumé, un quiz ou un plan.
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {uploadedCourseName && (
                <button
                  type="button"
                  onClick={onRemoveLearningFile}
                  disabled={isLoading}
                  className="rounded-lg px-2 py-1 font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
                >
                  Retirer
                </button>
              )}
              <input
                ref={learningFileInputRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                onChange={handleLearningFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => learningFileInputRef.current?.click()}
                disabled={isUploadingCourse || isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-2.5 py-1.5 font-semibold text-white transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploadingCourse ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                {uploadedCourseName ? 'Remplacer' : 'Importer un fichier'}
              </button>
            </div>
          </div>
        )}

        {/* Sender field toggle row */}
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => setShowSenderField(!showSenderField)}
            className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium transition"
          >
            <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {showSenderField
                ? 'Masquer le champ expéditeur'
                : 'Spécifier l\'expéditeur (ex: +228 92... ou TMoney)'}
            </span>
          </button>

          <span className="text-[11px] text-slate-400">
            Tapez <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-700">/</code> pour les commandes
          </span>
        </div>

        {/* Sender Input Field (Optional) */}
        {showSenderField && (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 font-medium shrink-0">Expéditeur du SMS :</span>
            <input
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="Ex: TMoney, MoovMoney ou +228 90 12 34 56"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1 text-xs text-slate-800 focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        )}

        {/* Image Attachment Preview */}
        {imagePreview && (
          <div className="relative inline-block border-2 border-emerald-400 rounded-xl p-1 bg-emerald-50">
            <img
              src={imagePreview}
              alt="Capture d'écran SMS"
              className="h-20 w-auto rounded-lg object-contain shadow-xs"
            />
            <button
              onClick={handleRemoveImage}
              className="absolute -top-2 -right-2 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition"
              title="Supprimer la capture"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="text-[10px] text-emerald-800 font-bold px-1 text-center">
              Capture prête pour analyse OCR
            </div>
          </div>
        )}
        {imageError && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {imageError}
          </p>
        )}

        {/* Input & Action Bar */}
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          {/* File Upload Hidden Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Attach Screenshot Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition flex items-center justify-center shrink-0 shadow-xs"
            title="Joindre une capture d'écran de SMS Mobile Money"
          >
            <ImageIcon className="w-5 h-5 text-[#0F766E]" />
          </button>

          {/* Textarea */}
          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              rows={2}
              value={text}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              placeholder={
                isLearningMode
                  ? "Posez une question sur le cours ou tapez /plan, /quiz, /resume, /stop..."
                  : "Collez ici le texte du SMS Mobile Money suspect à analyser..."
              }
              className="w-full resize-none p-3 rounded-xl border border-slate-300 focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 text-slate-800 text-xs sm:text-sm placeholder:text-slate-400 outline-none leading-relaxed"
            />
          </div>

          {/* Send Button */}
          <button
            type="submit"
            disabled={isLoading || (!text.trim() && !imagePreview)}
            className={`p-3 rounded-xl flex items-center justify-center font-bold text-white transition shrink-0 shadow-md ${
              isLoading || (!text.trim() && !imagePreview)
                ? 'bg-slate-300 cursor-not-allowed'
                : 'bg-[#0F766E] hover:bg-[#0D625C] active:scale-95'
            }`}
            title="Envoyer pour analyse"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
