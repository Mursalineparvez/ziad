import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import type { WorkspaceRole } from '@/src/types/crm';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  return `${prefix}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'workspace'
  );
}

export function truncate(value: string | undefined | null, maxLen: number): string {
  if (!value) return '';
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

export function sanitizeUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function formatCurrency(amount: number, currency = 'BDT'): string {
  const code = currency || 'BDT';
  if (code === 'BDT') {
    try {
      return `৳${Math.round(amount || 0).toLocaleString('en-BD')}`;
    } catch {
      return `৳${Math.round(amount || 0).toLocaleString()}`;
    }
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  } catch {
    return `৳${Math.round(amount || 0).toLocaleString()}`;
  }
}

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value);
    return isValid(d) ? d : null;
  }
  if (typeof value === 'string') {
    const d = parseISO(value);
    if (isValid(d)) return d;
    const fallback = new Date(value);
    return isValid(fallback) ? fallback : null;
  }
  if (typeof value === 'object' && value !== null) {
    if ('toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      const d = (value as { toDate: () => Date }).toDate();
      return isValid(d) ? d : null;
    }
    if ('seconds' in value && typeof (value as { seconds: unknown }).seconds === 'number') {
      const d = new Date((value as { seconds: number }).seconds * 1000);
      return isValid(d) ? d : null;
    }
  }
  return null;
}

export function getFriendlyErrorMessage(err: unknown, fallback = 'An unexpected error occurred.'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!raw) return fallback;
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      // Ignore invalid JSON
    }
  }
  return raw;
}

export function formatShortDate(value: unknown): string {
  const d = toDate(value);
  return d ? format(d, 'MMM d, yyyy') : '—';
}

export function formatRelativeTime(value: unknown): string {
  const d = toDate(value);
  return d ? formatDistanceToNow(d, { addSuffix: true }) : 'just now';
}

export function getInitials(name: string | undefined | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  member: 'Member',
  viewer: 'Viewer',
};

export function canWrite(role?: WorkspaceRole | null): boolean {
  return role === 'owner' || role === 'admin' || role === 'manager' || role === 'member';
}

export function canManage(role?: WorkspaceRole | null): boolean {
  return role === 'owner' || role === 'admin' || role === 'manager';
}

export function isAdminRole(role?: WorkspaceRole | null): boolean {
  return role === 'owner' || role === 'admin';
}

export function exportToCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );
  const escapeCell = (val: unknown) => {
    const str = val === null || val === undefined ? '' : Array.isArray(val) ? val.join('; ') : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const parseLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };
  const headers = parseLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = values[idx] ?? '';
    });
    return obj;
  });
}
