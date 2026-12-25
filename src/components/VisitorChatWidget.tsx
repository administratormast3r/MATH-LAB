import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MessageCircle, Power, RotateCcw, Send, X } from 'lucide-react';
import {
  fetchChatMessages,
  getVisitorChatSession,
  markChatThreadRead,
  resetVisitorChatSession,
  saveVisitorChatSession,
  sendChatMessage,
  subscribeChatUpdates,
  updateChatThreadStatus,
  type ChatMessage,
} from '../services/chatService';
import { DEFAULT_CHAT_SETTINGS, useSiteConfig } from '../services/siteConfig';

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

function getSafeAccentColors(rawHex?: string): { bg: string; fg: string; isLight: boolean } {
  const clean = String(rawHex || '').trim();
  const hexMatch = clean.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!hexMatch) {
    return { bg: '#064E3B', fg: '#FFFFFF', isLight: false };
  }
  let hex = hexMatch[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const isLight = luminance > 0.62;
  return {
    bg: `#${hex.toUpperCase()}`,
    fg: isLight ? '#0F172A' : '#FFFFFF',
    isLight,
  };
}

export const VisitorChatWidget: React.FC<VisitorChatWidgetProps> = ({
  accentPrimary = '#064E3B',
  open: controlledOpen,
  onOpenChange,
  onUnreadCountChange,
}) => {
  const siteConfig = useSiteConfig();
  const chatCfg = siteConfig.chatSettings || DEFAULT_CHAT_SETTINGS;
  const adminDisplayName = chatCfg.adminDisplayName?.trim() || 'Mas AHA (admin)';
  const autoGreetingEnabled = chatCfg.autoGreetingEnabled !== false;
  const enableEndChatButton = chatCfg.enableEndChatButton !== false;

  const accentColors = useMemo(() => getSafeAccentColors(accentPrimary), [accentPrimary]);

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
  const [endingChat, setEndingChat] = useState(false);
  const [chatEnded, setChatEnded] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const listEndRef = useRef<HTMLDivElement>(null);

  const formattedGreeting = useMemo(() => {
    const raw = chatCfg.autoGreetingMessage?.trim() || DEFAULT_CHAT_SETTINGS.autoGreetingMessage;
    const visitorLabel = name.trim() || 'Sahabat AHA';
    return raw.replace(/\{nama\}/gi, visitorLabel);
  }, [chatCfg.autoGreetingMessage, name]);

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
  }, [messages, open, identitySaved, chatEnded]);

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
    setChatEnded(false);
    setIdentitySaved(true);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftText.trim();
    if (!text || sending || chatEnded) return;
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

  const handleEndChat = async () => {
    if (endingChat) return;
    setEndingChat(true);
    try {
      if (session.threadId && messages.length > 0) {
        await updateChatThreadStatus(session.threadId, 'resolved');
      }
      setChatEnded(true);
    } finally {
      setEndingChat(false);
    }
  };

  const handleNewChat = () => {
    const next = resetVisitorChatSession();
    setSession(next);
    setMessages([]);
    setUnreadCount(0);
    setChatEnded(false);
    setIdentitySaved(false);
  };

  if (!open && floatingDismissed) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 text-slate-900 dark:text-slate-100 sm:bottom-5 sm:right-5">
      {open ? (
        <div
          role="dialog"
          aria-label={`Chat Pengunjung dengan ${adminDisplayName}`}
          className="flex h-[520px] max-h-[82vh] w-[calc(100vw-2rem)] max-w-[372px] flex-col overflow-hidden rounded-2xl border border-emerald-200 bg-white text-slate-900 shadow-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-slate-100"
        >
          {/* Header */}
          <div
            className="flex shrink-0 items-center justify-between gap-2 px-4 py-3"
            style={{ backgroundColor: accentColors.bg, color: accentColors.fg }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  accentColors.isLight ? 'bg-slate-900/10' : 'bg-white/15'
                }`}
              >
                <MessageCircle className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{adminDisplayName}</p>
                <p
                  className={`truncate text-[11px] ${
                    accentColors.isLight ? 'text-slate-700' : 'text-emerald-100/90'
                  }`}
                >
                  Tanya lisensi, modul, promo, atau aktivasi
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {identitySaved && enableEndChatButton && !chatEnded && (
                <button
                  type="button"
                  onClick={() => void handleEndChat()}
                  disabled={endingChat}
                  title="Sudahi sesi chat"
                  className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                    accentColors.isLight
                      ? 'bg-slate-900/10 text-slate-900 hover:bg-slate-900/20'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <Power className="h-3 w-3" />
                  <span>Sudahi Chat</span>
                </button>
              )}
              {(messages.length > 0 || chatEnded) && (
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="Mulai percakapan baru"
                  aria-label="Mulai percakapan baru"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                    accentColors.isLight
                      ? 'text-slate-800 hover:bg-slate-900/10'
                      : 'text-white/90 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup chat"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  accentColors.isLight
                    ? 'text-slate-800 hover:bg-slate-900/10'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          {!identitySaved ? (
            <form
              onSubmit={handleSaveIdentity}
              className="flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto overscroll-contain bg-white p-4 text-slate-900 dark:bg-[#062117] dark:text-slate-100"
            >
              <div className="space-y-3">
                {autoGreetingEnabled && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                    <p className="mb-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                      {adminDisplayName}
                    </p>
                    <p className="whitespace-pre-wrap">{formattedGreeting}</p>
                  </div>
                )}
                <p className="text-[11px] font-medium text-slate-600 dark:text-emerald-200/80">
                  Isi identitas singkat Anda untuk memulai obrolan langsung:
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800 dark:text-emerald-200">
                    Nama Anda <span className="text-rose-600 dark:text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#041F15] dark:focus:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800 dark:text-emerald-200">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#041F15] dark:focus:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800 dark:text-emerald-200">
                    No. WhatsApp (Opsional)
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#041F15] dark:focus:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[42px] shrink-0 w-full rounded-lg text-xs font-bold transition-opacity hover:opacity-95"
                style={{ backgroundColor: accentColors.bg, color: accentColors.fg }}
              >
                Mulai Chat dengan {adminDisplayName}
              </button>
            </form>
          ) : (
            <>
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-[#F4F9F6] p-3.5 text-slate-900 dark:bg-[#031A12] dark:text-slate-100">
                {autoGreetingEnabled && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-emerald-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 shadow-xs dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-50">
                      <p className="mb-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                        {adminDisplayName}
                      </p>
                      <p className="whitespace-pre-wrap break-words">{formattedGreeting}</p>
                    </div>
                  </div>
                )}

                {messages.map((msg) => {
                  const isVisitor = msg.senderRole === 'visitor';
                  const senderLabel = isVisitor
                    ? msg.senderName
                    : msg.senderName && !/^admin\s*\(/i.test(msg.senderName) && !/^admin aha-mathlab$/i.test(msg.senderName)
                      ? msg.senderName
                      : adminDisplayName;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                          isVisitor
                            ? 'rounded-br-sm'
                            : 'rounded-bl-sm border border-emerald-200 bg-white text-slate-900 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-50'
                        }`}
                        style={
                          isVisitor
                            ? { backgroundColor: accentColors.bg, color: accentColors.fg }
                            : undefined
                        }
                      >
                        {!isVisitor && (
                          <p className="mb-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                            {senderLabel}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      </div>
                      <span className="mt-0.5 px-1 text-[10px] text-slate-500 dark:text-slate-400">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })}

                {chatEnded && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3 text-center text-xs text-slate-700 shadow-xs dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100">
                    <div className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Percakapan Diakhiri</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/75">
                      Terima kasih telah menghubungi {adminDisplayName}. Anda dapat memulai chat baru kapan saja.
                    </p>
                    <button
                      type="button"
                      onClick={handleNewChat}
                      className="mt-2.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-95"
                      style={{ backgroundColor: accentColors.bg, color: accentColors.fg }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Mulai Chat Baru</span>
                    </button>
                  </div>
                )}

                <div ref={listEndRef} />
              </div>

              {!chatEnded && (
                <form
                  onSubmit={handleSend}
                  className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-2.5 dark:border-emerald-900 dark:bg-[#062117]"
                >
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={`Tulis pesan ke ${adminDisplayName}...`}
                    className="min-h-[40px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#041F15] dark:focus:text-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draftText.trim()}
                    aria-label="Kirim pesan"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-opacity disabled:opacity-50"
                    style={{ backgroundColor: accentColors.bg, color: accentColors.fg }}
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="relative inline-flex items-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative inline-flex min-h-[52px] items-center gap-2.5 rounded-full px-5 pr-6 text-sm font-bold shadow-xl transition-transform hover:scale-[1.03] active:scale-[0.98]"
            style={{ backgroundColor: accentColors.bg, color: accentColors.fg }}
          >
            <MessageCircle className="h-5 w-5" />
            <span className="hidden sm:inline">Chat {adminDisplayName}</span>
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
