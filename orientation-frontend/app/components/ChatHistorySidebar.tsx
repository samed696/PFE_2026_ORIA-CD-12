'use client';

import { Plus, MessageCircle, Trash2, PanelLeftClose, PanelLeft, MessageSquare } from 'lucide-react';
import type { ChatMessage } from '@/lib/types/ai';

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  score?: string;
  bac?: string;
  language?: 'fr' | 'ar';
}

interface ChatHistorySidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  language: 'fr' | 'ar';
}

export default function ChatHistorySidebar({
  conversations,
  activeConversationId,
  onSelect,
  onNew,
  onDelete,
  isOpen,
  onToggle,
  language,
}: ChatHistorySidebarProps) {
  const isArabic = language === 'ar';

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      isArabic
        ? 'هل أنت متأكد من حذف هذه المحادثة؟'
        : 'Êtes-vous sûr de vouloir supprimer cette conversation ?'
    );
    if (!confirmed) return;
    onDelete(id);
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diff = now.getTime() - date.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));

      if (days === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (days === 1) return isArabic ? 'أمس' : 'Hier';
      if (days < 7) return isArabic ? `منذ ${days} أيام` : `Il y a ${days} jours`;
      return date.toLocaleDateString();
    } catch {
      return '';
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onToggle}
        />
      )}

      <aside
        className={`
          fixed lg:relative inset-y-0 left-0 z-50
          w-[280px]
          bg-white/95 dark:bg-slate-900/95
          backdrop-blur-xl
          border-r border-slate-200/60 dark:border-slate-800/60
          flex flex-col
          transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
          ${isOpen ? 'translate-x-0 shadow-2xl lg:shadow-xl' : '-translate-x-full lg:hidden'}
        `}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-3 h-12 border-b border-slate-200/60 dark:border-slate-800/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm">
              <MessageSquare className="h-3 w-3" />
            </div>
            <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
              {isArabic ? 'المحادثات' : 'Conversations'}
            </span>
          </div>
          <button
            onClick={onToggle}
            className="lg:flex hidden items-center justify-center w-6 h-6 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggle}
            className="lg:hidden flex items-center justify-center w-6 h-6 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close sidebar"
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* ── New Chat Button ── */}
        <div className="px-3 pt-3 pb-2 shrink-0">
          <button
            onClick={onNew}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-semibold shadow-md shadow-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/30 hover:from-indigo-600 hover:to-purple-700 active:scale-[0.97] transition-all duration-200"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isArabic ? 'محادثة جديدة' : 'Nouvelle discussion'}</span>
          </button>
        </div>

        {/* ── Conversations List ── */}
        <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <MessageCircle className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-xs text-slate-400 dark:text-slate-500">
                {isArabic ? 'لا توجد محادثات بعد' : 'Aucune conversation'}
              </p>
              <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-1">
                {isArabic ? 'ابدأ محادثة جديدة' : 'Commencez une nouvelle discussion'}
              </p>
            </div>
          ) : (
            [...conversations]
              .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
              .map((conv) => {
                const isActive = conv.id === activeConversationId;
                const displayTitle = conv.title || (isArabic ? 'محادثة جديدة' : 'Nouvelle discussion');
                return (
                  <div
                    key={conv.id}
                    tabIndex={0}
                    onClick={() => {
                      onSelect(conv.id);
                      if (window.innerWidth < 1024) onToggle();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(conv.id);
                        if (window.innerWidth < 1024) onToggle();
                      }
                    }}
                    className={`
                      cursor-pointer w-full text-left group relative
                      flex items-start gap-2.5 px-3 py-2.5 rounded-xl
                      text-sm transition-all duration-200
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900
                      ${isActive
                        ? 'bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 shadow-sm ring-1 ring-indigo-200 dark:ring-indigo-800'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-slate-800/50 hover:text-slate-800 dark:hover:text-slate-200 hover:shadow-sm'
                      }
                    `}
                  >
                    <div className={`
                      mt-0.5 shrink-0 flex items-center justify-center w-5 h-5 rounded-md
                      ${isActive
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 group-hover:bg-indigo-50 dark:group-hover:bg-slate-700 group-hover:text-indigo-500 dark:group-hover:text-indigo-400'
                      }
                      transition-colors duration-200
                    `}>
                      <MessageCircle className="h-3 w-3" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`truncate text-xs leading-relaxed ${isActive ? 'font-semibold' : 'font-medium'}`}>
                        {displayTitle}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {formatDate(conv.updatedAt)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDelete(e, conv.id)}
                      className={`
                        shrink-0 flex items-center justify-center
                        w-6 h-6 rounded-lg
                        transition-all duration-200
                        opacity-0 group-hover:opacity-100
                        ${isActive
                          ? 'text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
                          : 'text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
                        }
                      `}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-3 py-2.5 border-t border-slate-200/60 dark:border-slate-800/60 shrink-0">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center font-medium">
            ORIA — {isArabic ? 'محادثات ذكية' : 'Conversations intelligentes'}
          </p>
        </div>
      </aside>
    </>
  );
}
