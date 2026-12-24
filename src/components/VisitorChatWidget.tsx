import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, RotateCcw, Send, X } from 'lucide-react';
import {
  fetchChatMessages,
  getVisitorChatSession,
  markChatThreadRead,
  resetVisitorChatSession,
  saveVisitorChatSession,
  sendChatMessage,
  subscribeChatUpdates,
  type ChatMessage,
} from '../services/chatService';

interface VisitorChatWidgetProps {
  accentPrimary?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onUnreadCountChange?: (count: number) => void;
}

const FLOATING_DISMISSED_KEY = 'aha_math_chat_floating_dismissed';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const VisitorChatWidget: React.FC<VisitorChatWidgetProps> = ({
  accentPrimary = '#064E3B',
  open: controlledOpen,
  onOpenChange,
  onUnreadCountChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [floatingDismissed, setFloatingDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(FLOATING_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [session, setSession] = useState(() => getVisitorChatSession());
  const [name, setName] = useState(session.visitorName);
  const [email, setEmail] = useState(session.visitorEmail);
  const [whatsapp, setWhatsapp] = useState(session.visitorWhatsapp);
  const [identitySaved, setIdentitySaved] = useState(Boolean(session.visitorName.trim()));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const listEndRef = useRef<HTMLDivElement>(null);

  const handleDismissFloating = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFloatingDismissed(true);
    try {
      sessionStorage.setItem(FLOATING_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const loadMessages = async (tid: string) => {
    const list = await fetchChatMessages(tid);
    setMessages(list);
    if (open) {
      const hasUnread = list.some((m) => m.senderRole === 'admin' && !m.readByVisitor);
      if (hasUnread) {
        await markChatThreadRead(tid, 'visitor');
      }
      setUnreadCount(0);
      onUnreadCountChange?.(0);
    } else {
      const unread = list.filter((m) => m.senderRole === 'admin' && !m.readByVisitor).length;
      setUnreadCount(unread);
      onUnreadCountChange?.(unread);
    }
  };

  useEffect(() => {
    if (!session.threadId) return;
    void loadMessages(session.threadId);
    const unsub = subscribeChatUpdates(() => {
      void loadMessages(session.threadId);
    });
    const timer = window.setInterval(() => {
      void loadMessages(session.threadId);
    }, open ? 5000 : 12000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.threadId, open]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const next = {
      ...session,
      visitorName: cleanName,
      visitorEmail: email.trim(),
      visitorWhatsapp: whatsapp.trim(),
    };
    saveVisitorChatSession(next);
    setSession(next);
    setIdentitySaved(true);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftText.trim();
    if (!text || sending) return;
    const effectiveName = name.trim() || 'Pengunjung';
    setSending(true);
    try {
      const updatedSession = {
        ...session,
        visitorName: effectiveName,
        visitorEmail: email.trim(),
        visitorWhatsapp: whatsapp.trim(),
      };
      saveVisitorChatSession(updatedSession);
      setSession(updatedSession);
      setIdentitySaved(true);
      setDraftText('');
      await sendChatMessage({
        threadId: updatedSession.threadId,
        senderRole: 'visitor',
        senderName: effectiveName,
        visitorName: effectiveName,
        visitorEmail: email.trim(),
        visitorWhatsapp: whatsapp.trim(),
        text,
      });
      await loadMessages(updatedSession.threadId);
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    const next = resetVisitorChatSession();
    setSession(next);
    setMessages([]);
    setUnreadCount(0);
  };

  if (!open && floatingDismissed) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5">
      {open ? (
        <div
          role="dialog"
          aria-label="Chat Pengunjung ke Admin AHA-MathLab"
          className="flex h-[500px] max-h-[82vh] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl dark:border-emerald-800 dark:bg-[#062117]"
        >
          {/* Header */}
          <div
            className="flex items-center justify-between gap-2 px-4 py-3 text-white"
            style={{ backgroundColor: accentPrimary }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                <MessageCircle className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">Chat Admin AHA-MathLab</p>
                <p className="truncate text-[11px] text-emerald-100/90">
                  Tanya lisensi, modul, atau bantuan aktivasi
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="Mulai percakapan baru"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          {!identitySaved ? (
            <form onSubmit={handleSaveIdentity} className="flex flex-1 flex-col justify-between p-4">
              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  Halo! Silakan isi nama Anda untuk langsung terhubung dengan Admin AHA-MathLab.
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                    Nama Anda <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                    No. WhatsApp (Opsional)
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[42px] w-full rounded-lg text-xs font-bold text-white transition-opacity hover:opacity-95"
                style={{ backgroundColor: accentPrimary }}
              >
                Mulai Chat dengan Admin
              </button>
            </form>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#F4F9F6] p-3.5 dark:bg-[#031A12]">
                {messages.length === 0 ? (
                  <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5 text-center text-xs text-slate-600 dark:border-emerald-800/70 dark:bg-[#062117] dark:text-emerald-200/80">
                    Halo <strong>{name || 'Pengunjung'}</strong>! Ketik pertanyaan Anda di bawah. Tim Admin AHA-MathLab akan membalas secepatnya.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isVisitor = msg.senderRole === 'visitor';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                            isVisitor
                              ? 'rounded-br-sm text-white'
                              : 'rounded-bl-sm border border-emerald-200 bg-white text-slate-800 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-50'
                          }`}
                          style={isVisitor ? { backgroundColor: accentPrimary } : undefined}
                        >
                          {!isVisitor && (
                            <p className="mb-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              {msg.senderName}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        </div>
                        <span className="mt-0.5 px-1 text-[10px] text-slate-400">
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={listEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5 dark:border-emerald-900 dark:bg-[#062117]"
              >
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Tulis pesan untuk Admin..."
                  className="min-h-[40px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={sending || !draftText.trim()}
                  aria-label="Kirim pesan"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: accentPrimary }}
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      ) : (
        <div className="relative inline-flex items-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative inline-flex min-h-[52px] items-center gap-2.5 rounded-full px-5 pr-6 text-sm font-bold text-white shadow-xl transition-transform hover:scale-[1.03] active:scale-[0.98]"
            style={{ backgroundColor: accentPrimary }}
          >
            <MessageCircle className="h-5 w-5" />
            <span className="hidden sm:inline">Chat Admin</span>
            {unreadCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-400 px-1.5 text-[10px] font-extrabold text-slate-950">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={handleDismissFloating}
            title="Tutup tombol mengambang (bisa dibuka dari footer)"
            aria-label="Tutup tombol mengambang Chat Admin"
            className="absolute -right-1.5 -top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white bg-slate-800 text-white shadow-md transition-colors hover:bg-rose-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
