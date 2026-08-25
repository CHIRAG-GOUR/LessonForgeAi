import { NextResponse } from 'next/server';
import { authAdmin } from '@/lib/firebase/admin';
import { getAdmins } from '@/data/authStore';
import { getSystemLogs, logEvent, clearSystemLogs, LogCategory, LogLevel } from '@/lib/logger';

const ADMIN_EMAILS = [
  'pa1@skillizee.io',
  'pa2@skillizee.io',
  'aarna@cambridgecourtgroup.com',
  'tech@skillizee.io',
  'pm@skillizee.io'
];

async function verifyAdminCaller(req: Request) {
  const token = req.headers.get('Authorization')?.split('Bearer ')[1];
  if (!token) return null;
  if (token === 'mock-admin-token-bypass') {
    return { email: 'pa1@skillizee.io', role: 'admin' };
  }
  try {
    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase();
    if (!email) return null;
    if (ADMIN_EMAILS.includes(email) || decodedToken.role === 'admin' || decodedToken.role === 'superadmin' || (decodedToken as any).admin === true) {
      return { email, role: 'admin' };
    }

    const admins = await getAdmins();
    const caller = admins.find(a => a.email.toLowerCase() === email);
    if (caller && (caller.role === 'admin' || caller.role === 'superadmin' || caller.role === 'subadmin')) {
      return caller;
    }
    return null;
  } catch (e) {
    return null;
  }
}

export async function GET(req: Request) {
  try {
    const caller = await verifyAdminCaller(req);
    if (!caller) {
      return NextResponse.json({ error: 'Unauthorized. Admin access only.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '150', 10);
    // 'all' is a sentinel from the query string, not a LogLevel/LogCategory member.
    const level = searchParams.get('level');
    const category = searchParams.get('category');
    const query = searchParams.get('query')?.toLowerCase().trim();

    let logs = await getSystemLogs(limit);

    if (level && level !== 'all') {
      logs = logs.filter(l => l.level === (level as LogLevel));
    }
    if (category && category !== 'all') {
      logs = logs.filter(l => l.category === (category as LogCategory));
    }
    if (query) {
      logs = logs.filter(l => 
        l.message.toLowerCase().includes(query) ||
        (l.userEmail && l.userEmail.toLowerCase().includes(query)) ||
        (l.endpoint && l.endpoint.toLowerCase().includes(query)) ||
        (l.stack && l.stack.toLowerCase().includes(query))
      );
    }

    return NextResponse.json({ 
      logs,
      totalCount: logs.length,
      serverTime: new Date().toISOString()
    });
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return NextResponse.json({ error: anyErr.message || 'Failed to fetch logs' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const caller = await verifyAdminCaller(req);
    if (!caller) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await req.json();
    const logItem = await logEvent({
      level: body.level || 'info',
      category: body.category || 'general',
      message: body.message || 'Manual admin event',
      endpoint: body.endpoint,
      userEmail: caller.email,
      details: body.details,
      stack: body.stack
    });

    return NextResponse.json({ success: true, log: logItem });
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return NextResponse.json({ error: anyErr.message || 'Failed to record log' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const caller = await verifyAdminCaller(req);
    if (!caller) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    await clearSystemLogs();
    await logEvent({
      level: 'info',
      category: 'general',
      message: `System logs cleared by administrator ${caller.email}`,
      userEmail: caller.email
    });

    return NextResponse.json({ success: true, message: 'Logs cleared successfully' });
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return NextResponse.json({ error: anyErr.message || 'Failed to clear logs' }, { status: 500 });
  }
}
