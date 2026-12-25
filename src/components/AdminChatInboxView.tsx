import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  deleteChatThread,
  fetchChatMessages,
  fetchChatThreads,
  markChatThreadRead,
  sendChatMessage,
  subscribeChatUpdates,
  updateChatThreadStatus,
  type ChatMessage,
  type ChatThread,
} from '../services/chatService';
import { DEFAULT_CHAT_SETTINGS, useSiteConfig } from '../services/siteConfig';
import type { UserSession } from '../types/license';

interface AdminChatInboxViewProps {
  session: UserSession;
  onToast: (type: 'success' | 'error', text: string) => void;
  canReplyChat?: boolean;
  canDeleteChat?: boolean;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const AdminChatInboxView: React.FC<AdminChatInboxViewProps> = ({
  session,
  onToast,
  canReplyChat = true,
  canDeleteChat = true,
}) => {
  const siteConfig = useSiteConfig();
  const adminDisplayName =
    siteConfig.chatSettings?.adminDisplayName?.trim() || DEFAULT_CHAT_SETTINGS.adminDisplayName;
  const thankYouMessage =
    siteConfig.chatSettings?.thankYouClosingMessage?.trim() ||
    DEFAULT_CHAT_SETTINGS.thankYouClosingMessage;
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [search, setSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [endingChat, setEndingChat] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadThreads = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const list = await fetchChatThreads({
        username: session.username,
        role: session.role,
      });
      setThreads(list);
      if (!selectedThreadId && list.length > 0) {
        setSelectedThreadId(list[0].threadId);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadMessages = async (tid: string) => {
    if (!tid) {
      setMessages([]);
      return;
    }
    const list = await fetchChatMessages(tid);
    setMessages(list);
    await markChatThreadRead(tid, 'admin');
  };

  useEffect(() => {
    void loadThreads();
    const unsub = subscribeChatUpdates(() => {
      void loadThreads(true);
      if (selectedThreadId) {
        void loadMessages(selectedThreadId);
      }
    });
    const timer = window.setInterval(() => {
      void loadThreads(true);
      if (selectedThreadId) {
        void loadMessages(selectedThreadId);
      }
    }, 8000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedThreadId]);

  useEffect(() => {
    setConfirmDelete(false);
    if (selectedThreadId) {
      void loadMessages(selectedThreadId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedThreadId]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.visitorName.toLowerCase().includes(q) ||
        (t.visitorEmail || '').toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q) ||
        t.threadId.toLowerCase().includes(q)
    );
  }, [threads, search]);

  const activeThread = threads.find((t) => t.threadId === selectedThreadId) || null;
  const totalUnread = threads.reduce((acc, t) => acc + (t.unreadCountAdmin || 0), 0);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim() || sending) return;
    const text = replyText.trim();
    setSending(true);
    try {
      setReplyText('');
      await sendChatMessage({
        threadId: activeThread.threadId,
        senderRole: 'admin',
        senderName: adminDisplayName,
        visitorName: activeThread.visitorName,
        visitorEmail: activeThread.visitorEmail,
        visitorWhatsapp: activeThread.visitorWhatsapp,
        adminUsername: session.username,
        adminRole: session.role,
        text,
      });
      await loadMessages(activeThread.threadId);
      await loadThreads(true);
    } catch {
      onToast('error', 'Gagal mengirim balasan chat.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!activeThread) return;
    const nextStatus = activeThread.status === 'resolved' ? 'open' : 'resolved';
    await updateChatThreadStatus(activeThread.threadId, nextStatus);
    onToast(
      'success',
      nextStatus === 'resolved' ? 'Percakapan ditandai selesai.' : 'Percakapan dibuka kembali.'
    );
    await loadThreads(true);
  };

  const handleEndChatWithThankYou = async () => {
    if (!activeThread || endingChat) return;
    setEndingChat(true);
    try {
      await sendChatMessage({
        threadId: activeThread.threadId,
        senderRole: 'admin',
        senderName: adminDisplayName,
        visitorName: activeThread.visitorName,
        visitorEmail: activeThread.visitorEmail,
        visitorWhatsapp: activeThread.visitorWhatsapp,
        adminUsername: session.username,
        adminRole: session.role,
        text: thankYouMessage,
      });
      await updateChatThreadStatus(activeThread.threadId, 'resolved');
      await loadMessages(activeThread.threadId);
      await loadThreads(true);
      onToast('success', 'Ucapan terima kasih terkirim dan percakapan diakhiri.');
    } catch {
      onToast('error', 'Gagal mengakhiri percakapan chat.');
    } finally {
      setEndingChat(false);
    }
  };

  const handleDelete = async () => {
    if (!activeThread) return;
    await deleteChatThread(activeThread.threadId, {
      username: session.username,
      role: session.role,
    });
    setConfirmDelete(false);
    setSelectedThreadId('');
    setMessages([]);
    onToast('success', 'Percakapan pengunjung berhasil dihapus.');
    await loadThreads(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/90 bg-white p-4 dark:border-emerald-800/80 dark:bg-[#062117]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Inbox Chat Pengunjung AHA-MathLab
            </h2>
            <p className="text-xs text-slate-500 dark:text-emerald-200/70">
              {threads.length} percakapan • {totalUnread} pesan belum dibaca • Tersinkron dengan tab <code>Chat_Pesan</code> Spreadsheet
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadThreads()}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      <div className="grid h-[560px] min-h-0 gap-4 lg:grid-cols-12">
        {/* Daftar Percakapan */}
        <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-4 dark:border-emerald-800/80 dark:bg-[#062117]">
          <div className="shrink-0 border-b border-slate-200 p-3 dark:border-emerald-900">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, email, atau pesan..."
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#041F15] dark:focus:text-white"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain dark:divide-emerald-900/60">
            {filteredThreads.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-emerald-200/60">
                Belum ada pesan masuk dari pengunjung.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const selected = t.threadId === selectedThreadId;
                return (
                  <button
                    key={t.threadId}
                    type="button"
                    onClick={() => setSelectedThreadId(t.threadId)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      selected
                        ? 'bg-emerald-50 dark:bg-[#092C1F]'
                        : 'hover:bg-slate-50 dark:hover:bg-emerald-950/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {t.visitorName}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {t.unreadCountAdmin > 0 && (
                          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                            {t.unreadCountAdmin}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400">
                          {formatDateTime(t.updatedAt)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-slate-600 dark:text-emerald-100/75">
                      {t.lastSenderRole === 'admin' ? 'Anda: ' : ''}
                      {t.lastMessage}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          t.status === 'resolved'
                            ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                        }`}
                      >
                        {t.status === 'resolved' ? 'Selesai' : 'Aktif'}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">{t.threadId}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Area Percakapan */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-8 dark:border-emerald-800/80 dark:bg-[#062117]">
          {!activeThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageCircle className="h-10 w-10 text-emerald-200 dark:text-emerald-800" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-emerald-100">
                Pilih percakapan untuk mulai membalas
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/60">
                Semua pesan dari widget <strong>Chat Admin</strong> di beranda toko akan masuk ke sini.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-emerald-900">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeThread.visitorName}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    {activeThread.visitorEmail && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {activeThread.visitorEmail}
                      </span>
                    )}
                    {activeThread.visitorWhatsapp && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {activeThread.visitorWhatsapp}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canReplyChat && activeThread.status !== 'resolved' && (
                    <button
                      type="button"
                      disabled={endingChat}
                      onClick={() => void handleEndChatWithThankYou()}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/60"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{endingChat ? 'Mengakhiri...' : 'Sudahi Chat'}</span>
                    </button>
                  )}
                  {canReplyChat && (
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus()}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{activeThread.status === 'resolved' ? 'Buka Lagi' : 'Tandai Selesai'}</span>
                    </button>
                  )}
                  {canDeleteChat &&
                    (confirmDelete ? (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                        <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-200">
                          Hapus chat ini?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDelete()}
                          className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label="Hapus percakapan"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus Chat</span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#F4F9F6] p-4 dark:bg-[#031A12]">
                {messages.map((m) => {
                  const isAdmin = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                          isAdmin
                            ? 'rounded-br-sm bg-[#064E3B] text-white'
                            : 'rounded-bl-sm border border-emerald-200 bg-white text-slate-800 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-50'
                        }`}
                      >
                        <p
                          className={`mb-0.5 text-[10px] font-bold ${
                            isAdmin ? 'text-emerald-200' : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {m.senderName}
                        </p>
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      </div>
                      <span className="mt-0.5 px-1 text-[10px] text-slate-400">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {canReplyChat ? (
                <form
                  onSubmit={handleReply}
                  className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-emerald-900 dark:bg-[#062117]"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Balas sebagai ${adminDisplayName}...`}
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#041F15] dark:focus:text-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#064E3B] px-4 text-xs font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Kirim</span>
                  </button>
                </form>
              ) : (
                <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-[11px] text-slate-500 dark:border-emerald-900 dark:bg-[#031A12] dark:text-emerald-200/60">
                  Mode baca saja — role Anda tidak memiliki izin membalas chat pengunjung.
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
