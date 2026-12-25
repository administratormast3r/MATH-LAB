import { getSavedGasUrl, getSavedSpreadsheetUrl } from './licenseApi';

export type ChatSenderRole = 'visitor' | 'admin';
export type ChatThreadStatus = 'open' | 'resolved';

export interface ChatMessage {
  id: string;
  threadId: string;
  senderRole: ChatSenderRole;
  senderName: string;
  text: string;
  createdAt: string;
  readByAdmin: boolean;
  readByVisitor: boolean;
}

export interface ChatThread {
  threadId: string;
  visitorName: string;
  visitorEmail?: string;
  visitorWhatsapp?: string;
  status: ChatThreadStatus;
  lastMessage: string;
  lastSenderRole: ChatSenderRole;
  updatedAt: string;
  createdAt: string;
  unreadCountAdmin: number;
  unreadCountVisitor: number;
}

const STORAGE_THREADS_KEY = 'aha_math_lab_chat_threads_v1';
const STORAGE_MESSAGES_KEY = 'aha_math_lab_chat_messages_v1';
const VISITOR_SESSION_KEY = 'aha_math_lab_visitor_chat_session_v1';
const CHAT_UPDATE_EVENT = 'aha_math_lab_chat_updated';

function emitChatUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHAT_UPDATE_EVENT));
}

export function subscribeChatUpdates(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(CHAT_UPDATE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHAT_UPDATE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now()}-${rand}`;
}

export function getVisitorChatSession(): {
  threadId: string;
  visitorName: string;
  visitorEmail: string;
  visitorWhatsapp: string;
} {
  if (typeof window === 'undefined') {
    return { threadId: '', visitorName: '', visitorEmail: '', visitorWhatsapp: '' };
  }
  try {
    const raw = window.localStorage.getItem(VISITOR_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{
        threadId: string;
        visitorName: string;
        visitorEmail: string;
        visitorWhatsapp: string;
      }>;
      if (parsed.threadId) {
        return {
          threadId: String(parsed.threadId),
          visitorName: String(parsed.visitorName || ''),
          visitorEmail: String(parsed.visitorEmail || ''),
          visitorWhatsapp: String(parsed.visitorWhatsapp || ''),
        };
      }
    }
  } catch {
    // Abaikan kesalahan parse localStorage
  }
  const newThreadId = generateId('CHT');
  const session = {
    threadId: newThreadId,
    visitorName: '',
    visitorEmail: '',
    visitorWhatsapp: '',
  };
  try {
    window.localStorage.setItem(VISITOR_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
  return session;
}

export function saveVisitorChatSession(session: {
  threadId: string;
  visitorName: string;
  visitorEmail: string;
  visitorWhatsapp: string;
}): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VISITOR_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Abaikan
  }
}

export function resetVisitorChatSession(): {
  threadId: string;
  visitorName: string;
  visitorEmail: string;
  visitorWhatsapp: string;
} {
  const prev = getVisitorChatSession();
  const next = {
    threadId: generateId('CHT'),
    visitorName: prev.visitorName,
    visitorEmail: prev.visitorEmail,
    visitorWhatsapp: prev.visitorWhatsapp,
  };
  saveVisitorChatSession(next);
  return next;
}

function loadLocalThreads(): ChatThread[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalThreads(threads: ChatThread[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(threads));
  } catch {
    // Abaikan
  }
}

function loadLocalMessages(): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalMessages(messages: ChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages));
  } catch {
    // Abaikan
  }
}

async function postChatGas<T>(payload: Record<string, unknown>): Promise<T | null> {
  const gasUrl = (getSavedGasUrl() || '').trim();
  if (!gasUrl || !/^https?:\/\//i.test(gasUrl)) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const res = await fetch(gasUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        spreadsheet_url: getSavedSpreadsheetUrl(),
        ...payload,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as T;
    return data;
  } catch {
    return null;
  }
}

function upsertLocalThreadAndMessage(
  msg: ChatMessage,
  meta: { visitorName?: string; visitorEmail?: string; visitorWhatsapp?: string }
): void {
  const messages = loadLocalMessages();
  if (!messages.some((m) => m.id === msg.id)) {
    messages.push(msg);
    saveLocalMessages(messages);
  }
  const threads = loadLocalThreads();
  const idx = threads.findIndex((t) => t.threadId === msg.threadId);
  if (idx >= 0) {
    const existing = threads[idx];
    threads[idx] = {
      ...existing,
      visitorName: meta.visitorName || existing.visitorName,
      visitorEmail: meta.visitorEmail ?? existing.visitorEmail,
      visitorWhatsapp: meta.visitorWhatsapp ?? existing.visitorWhatsapp,
      status: msg.senderRole === 'visitor' ? 'open' : existing.status,
      lastMessage: msg.text,
      lastSenderRole: msg.senderRole,
      updatedAt: msg.createdAt,
      unreadCountAdmin:
        msg.senderRole === 'visitor' ? existing.unreadCountAdmin + 1 : existing.unreadCountAdmin,
      unreadCountVisitor:
        msg.senderRole === 'admin' ? existing.unreadCountVisitor + 1 : existing.unreadCountVisitor,
    };
  } else {
    threads.push({
      threadId: msg.threadId,
      visitorName: meta.visitorName || msg.senderName || 'Pengunjung',
      visitorEmail: meta.visitorEmail || '',
      visitorWhatsapp: meta.visitorWhatsapp || '',
      status: 'open',
      lastMessage: msg.text,
      lastSenderRole: msg.senderRole,
      createdAt: msg.createdAt,
      updatedAt: msg.createdAt,
      unreadCountAdmin: msg.senderRole === 'visitor' ? 1 : 0,
      unreadCountVisitor: msg.senderRole === 'admin' ? 1 : 0,
    });
  }
  threads.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  saveLocalThreads(threads);
  emitChatUpdated();
}

export function getLocalChatThreads(): ChatThread[] {
  return loadLocalThreads().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getLocalUnreadAdminCount(): number {
  return loadLocalThreads().reduce((acc, t) => acc + (t.unreadCountAdmin || 0), 0);
}

export async function fetchChatThreads(adminAuth?: {
  username?: string;
  role?: string;
}): Promise<ChatThread[]> {
  const remote = await postChatGas<{ success?: boolean; threads?: ChatThread[] }>({
    action: 'get_chat_threads',
    admin_username: adminAuth?.username || '',
    admin_role: adminAuth?.role || '',
  });
  if (remote?.success && Array.isArray(remote.threads)) {
    const sorted = [...remote.threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    saveLocalThreads(sorted);
    return sorted;
  }
  return getLocalChatThreads();
}

export async function fetchChatMessages(threadId: string): Promise<ChatMessage[]> {
  if (!threadId) return [];
  const remote = await postChatGas<{ success?: boolean; messages?: ChatMessage[] }>({
    action: 'get_chat_messages',
    thread_id: threadId,
  });
  if (remote?.success && Array.isArray(remote.messages)) {
    const allLocal = loadLocalMessages().filter((m) => m.threadId !== threadId);
    const merged = [...allLocal, ...remote.messages];
    saveLocalMessages(merged);
    return remote.messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  return loadLocalMessages()
    .filter((m) => m.threadId === threadId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function sendChatMessage(input: {
  threadId: string;
  senderRole: ChatSenderRole;
  senderName: string;
  text: string;
  visitorName?: string;
  visitorEmail?: string;
  visitorWhatsapp?: string;
  adminUsername?: string;
  adminRole?: string;
}): Promise<ChatMessage> {
  const cleanText = String(input.text || '').trim().slice(0, 1500);
  const now = new Date().toISOString();
  const msg: ChatMessage = {
    id: generateId('MSG'),
    threadId: input.threadId,
    senderRole: input.senderRole,
    senderName: String(input.senderName || (input.senderRole === 'admin' ? 'Mas AHA (admin)' : 'Pengunjung')).trim(),
    text: cleanText,
    createdAt: now,
    readByAdmin: input.senderRole === 'admin',
    readByVisitor: input.senderRole === 'visitor',
  };

  upsertLocalThreadAndMessage(msg, {
    visitorName: input.visitorName,
    visitorEmail: input.visitorEmail,
    visitorWhatsapp: input.visitorWhatsapp,
  });

  await postChatGas<{ success?: boolean }>({
    action: 'send_chat_message',
    message_id: msg.id,
    thread_id: msg.threadId,
    sender_role: msg.senderRole,
    sender_name: msg.senderName,
    visitor_name: input.visitorName || '',
    visitor_email: input.visitorEmail || '',
    visitor_whatsapp: input.visitorWhatsapp || '',
    text: msg.text,
    created_at: msg.createdAt,
    admin_username: input.adminUsername || '',
    admin_role: input.adminRole || '',
  });

  return msg;
}

export async function markChatThreadRead(
  threadId: string,
  reader: ChatSenderRole
): Promise<void> {
  const threads = loadLocalThreads().map((t) =>
    t.threadId !== threadId
      ? t
      : {
          ...t,
          unreadCountAdmin: reader === 'admin' ? 0 : t.unreadCountAdmin,
          unreadCountVisitor: reader === 'visitor' ? 0 : t.unreadCountVisitor,
        }
  );
  saveLocalThreads(threads);
  const messages = loadLocalMessages().map((m) =>
    m.threadId !== threadId
      ? m
      : {
          ...m,
          readByAdmin: reader === 'admin' ? true : m.readByAdmin,
          readByVisitor: reader === 'visitor' ? true : m.readByVisitor,
        }
  );
  saveLocalMessages(messages);
  emitChatUpdated();

  await postChatGas<{ success?: boolean }>({
    action: 'mark_chat_read',
    thread_id: threadId,
    reader,
  });
}

export async function updateChatThreadStatus(
  threadId: string,
  status: ChatThreadStatus
): Promise<void> {
  const threads = loadLocalThreads().map((t) =>
    t.threadId === threadId ? { ...t, status } : t
  );
  saveLocalThreads(threads);
  emitChatUpdated();

  await postChatGas<{ success?: boolean }>({
    action: 'mark_chat_read',
    thread_id: threadId,
    reader: 'admin',
    status,
  });
}

export async function deleteChatThread(
  threadId: string,
  adminAuth?: { username?: string; role?: string }
): Promise<void> {
  saveLocalThreads(loadLocalThreads().filter((t) => t.threadId !== threadId));
  saveLocalMessages(loadLocalMessages().filter((m) => m.threadId !== threadId));
  emitChatUpdated();

  await postChatGas<{ success?: boolean }>({
    action: 'delete_chat_thread',
    thread_id: threadId,
    admin_username: adminAuth?.username || '',
    admin_role: adminAuth?.role || '',
  });
}
