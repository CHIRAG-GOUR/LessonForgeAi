import { db } from '@/lib/firebase/admin';

export type LogLevel = 'info' | 'warn' | 'error' | 'fatal';
export type LogCategory = 'general' | 'api' | 'auth' | 'generation' | 'firebase' | 'gemini' | 'smtp';

export interface SystemLogEntry {
  id: string;
  timestamp: number;
  level: LogLevel;
  category: LogCategory;
  message: string;
  endpoint?: string;
  userEmail?: string;
  userId?: string;
  statusCode?: number;
  durationMs?: number;
  details?: Record<string, unknown> | string | null;
  stack?: string;
}

// In-memory ring buffer (retains last 300 logs for high-speed queries)
const MAX_IN_MEMORY_LOGS = 300;
const memoryLogs: SystemLogEntry[] = [];

export async function logEvent(entry: Omit<SystemLogEntry, 'id' | 'timestamp'> & { timestamp?: number }): Promise<SystemLogEntry> {
  const logItem: SystemLogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: entry.timestamp || Date.now(),
    level: entry.level,
    category: entry.category,
    message: entry.message,
    endpoint: entry.endpoint,
    userEmail: entry.userEmail,
    userId: entry.userId,
    statusCode: entry.statusCode,
    durationMs: entry.durationMs,
    details: entry.details || null,
    stack: entry.stack
  };

  // Add to in-memory ring buffer
  memoryLogs.unshift(logItem);
  if (memoryLogs.length > MAX_IN_MEMORY_LOGS) {
    memoryLogs.pop();
  }

  // Print to stdout
  const prefix = `[${new Date(logItem.timestamp).toISOString()}] [${logItem.level.toUpperCase()}] [${logItem.category}]`;
  if (logItem.level === 'error' || logItem.level === 'fatal') {
    console.error(prefix, logItem.message, logItem.details || '', logItem.stack || '');
  } else if (logItem.level === 'warn') {
    console.warn(prefix, logItem.message, logItem.details || '');
  } else {
    console.log(prefix, logItem.message);
  }

  // Persist critical/error logs or write to Firestore asynchronously in background
  try {
    if (logItem.level === 'error' || logItem.level === 'fatal' || logItem.level === 'warn') {
      db.collection('system_logs').doc(logItem.id).set(logItem).catch(() => {});
    }
  } catch {}

  return logItem;
}

export async function getSystemLogs(limitCount = 150): Promise<SystemLogEntry[]> {
  try {
    // If in-memory has plenty of logs, return them
    if (memoryLogs.length >= 10) {
      return memoryLogs.slice(0, limitCount);
    }

    // Otherwise load from Firestore
    const snapshot = await db.collection('system_logs')
      .orderBy('timestamp', 'desc')
      .limit(limitCount)
      .get();

    const dbLogs: SystemLogEntry[] = [];
    snapshot.forEach(doc => {
      dbLogs.push(doc.data() as SystemLogEntry);
    });

    // Merge in-memory and dbLogs
    const combined = [...memoryLogs];
    for (const log of dbLogs) {
      if (!combined.some(l => l.id === log.id)) {
        combined.push(log);
      }
    }

    combined.sort((a, b) => b.timestamp - a.timestamp);
    return combined.slice(0, limitCount);
  } catch (e) {
    return memoryLogs.slice(0, limitCount);
  }
}

export async function clearSystemLogs(): Promise<void> {
  memoryLogs.length = 0;
  try {
    const snapshot = await db.collection('system_logs').limit(100).get();
    const batch = db.batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  } catch {}
}
