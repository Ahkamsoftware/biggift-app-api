import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import {
  fetchSettings,
  updateSetting,
  clearSettingsError,
  clearSuccessMessage,
} from '@/lib/features/settingsSlice';
import { SystemSettingResponse } from '@/api/settingsApi';

/**
 * The API sends UTC timestamps. Older responses had no zone suffix, which
 * browsers read as local time, so treat a bare timestamp as UTC too.
 */
function formatUpdatedAt(value: string | null | undefined, style: 'short' | 'full' = 'short'): string {
  if (!value) return '—';
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  if (Number.isNaN(date.getTime())) return '—';
  if (style === 'full') return date.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' });
  // Date and time formatted separately so every browser reads "11 Dec 2026, 12:53 pm".
  const day = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const GROUP_ICONS: Record<string, string> = {
  SMTP: '📧',
  SECURITY: '🔒',
  PAYMENT: '💳',
  GENERAL: '⚙️',
  SEO: '🔍',
  NOTIFICATION: '🔔',
  STORAGE: '🗄️',
  ANALYTICS: '📊',
};

function groupIcon(group: string) {
  return GROUP_ICONS[group.toUpperCase()] ?? '🔧';
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
}

function parseValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== '') return num;
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

// ─── Setting Row ─────────────────────────────────────────────────────────────

interface SettingRowProps {
  setting: SystemSettingResponse;
  saving: boolean;
  onSave: (key: string, value: unknown, description: string | null, is_secret: boolean) => void;
}

const SettingRow: React.FC<SettingRowProps> = ({ setting, saving, onSave }) => {
  const [editValue, setEditValue] = useState(formatValue(setting.value));
  const [editDesc, setEditDesc] = useState(setting.description ?? '');
  const [isSecret, setIsSecret] = useState(setting.is_secret);
  const [showSecret, setShowSecret] = useState(false);
  const [dirty, setDirty] = useState(false);

  // keep local state in sync if Redux updates the setting
  useEffect(() => {
    setEditValue(formatValue(setting.value));
    setEditDesc(setting.description ?? '');
    setIsSecret(setting.is_secret);
    setDirty(false);
  }, [setting]);

  const handleValueChange = (v: string) => {
    setEditValue(v);
    setDirty(true);
  };
  const handleDescChange = (v: string) => {
    setEditDesc(v);
    setDirty(true);
  };
  const handleSecretToggle = () => {
    setIsSecret((p) => !p);
    setDirty(true);
  };

  const handleSave = () => {
    onSave(setting.key, parseValue(editValue), editDesc || null, isSecret);
    setDirty(false);
  };

  const handleReset = () => {
    setEditValue(formatValue(setting.value));
    setEditDesc(setting.description ?? '');
    setIsSecret(setting.is_secret);
    setDirty(false);
  };

  const isMultiline =
    typeof setting.value === 'object' ||
    (typeof setting.value === 'string' && setting.value.length > 80);

  const maskedValue = '••••••••••••••••';

  return (
    <div className="settings-row">
      <div className="settings-row-header">
        <div className="settings-key-group">
          <code className="settings-key">{setting.key}</code>
          {isSecret && (
            <span className="badge badge-secret">
              🔒 Secret
            </span>
          )}
        </div>
        {setting.description && (
          <p className="settings-description">{setting.description}</p>
        )}
      </div>

      <div className="settings-row-body">
        {/* Value editor */}
        <div className="settings-field">
          <label className="settings-label">Value</label>
          {isMultiline ? (
            <textarea
              className="settings-input settings-textarea"
              value={isSecret && !showSecret ? maskedValue : editValue}
              onChange={(e) =>
                !(isSecret && !showSecret) && handleValueChange(e.target.value)
              }
              rows={4}
              placeholder="Setting value..."
            />
          ) : (
            <input
              type={isSecret && !showSecret ? 'password' : 'text'}
              className="settings-input"
              value={isSecret && !showSecret ? maskedValue : editValue}
              onChange={(e) =>
                !(isSecret && !showSecret) && handleValueChange(e.target.value)
              }
              placeholder="Setting value..."
            />
          )}
          {isSecret && (
            <button
              type="button"
              className="settings-reveal-btn"
              onClick={() => setShowSecret((p) => !p)}
            >
              {showSecret ? '🙈 Hide' : '👁️ Reveal'}
            </button>
          )}
        </div>

        {/* Description editor */}
        <div className="settings-field">
          <label className="settings-label">Description</label>
          <input
            type="text"
            className="settings-input"
            value={editDesc}
            onChange={(e) => handleDescChange(e.target.value)}
            placeholder="Optional description..."
          />
        </div>

        {/* Toggles + Actions */}
        <div className="settings-row-footer">
          <label className="settings-toggle-label">
            <input
              type="checkbox"
              className="settings-toggle"
              checked={isSecret}
              onChange={handleSecretToggle}
            />
            <span className="settings-toggle-text">Mark as Secret</span>
          </label>

          <div className="settings-actions">
            {dirty && (
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={handleReset}
                disabled={saving}
              >
                Reset
              </button>
            )}
            <button
              type="button"
              className={`btn-save-sm ${dirty ? 'btn-save-active' : ''}`}
              onClick={handleSave}
              disabled={saving || !dirty}
            >
              {saving ? (
                <span className="spinner-tiny" />
              ) : (
                '💾 Save'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="settings-meta">
        <span>ID: {setting.id}</span>
        <span>
          Updated:{' '}
          <time dateTime={setting.updated_at} title={formatUpdatedAt(setting.updated_at, 'full')}>
            {formatUpdatedAt(setting.updated_at)}
          </time>
        </span>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const SettingsPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { settings, loading, actionLoading, error, successMessage } = useSelector(
    (state: RootState) => state.settings,
  );

  const [activeGroup, setActiveGroup] = useState<string>('ALL');
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  // Auto-dismiss success/error toasts
  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => dispatch(clearSuccessMessage()), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage, dispatch]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => dispatch(clearSettingsError()), 5000);
      return () => clearTimeout(t);
    }
  }, [error, dispatch]);

  // Derive unique groups from the settings list
  const groups = useMemo(() => {
    const g = Array.from(new Set(settings.map((s) => s.group))).sort();
    return ['ALL', ...g];
  }, [settings]);

  const filtered = useMemo(() => {
    let list = settings;
    if (activeGroup !== 'ALL') {
      list = list.filter((s) => s.group === activeGroup);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          s.key.toLowerCase().includes(q) ||
          (s.description ?? '').toLowerCase().includes(q) ||
          s.group.toLowerCase().includes(q),
      );
    }
    return list;
  }, [settings, activeGroup, search]);

  const handleSave = useCallback(
    (key: string, value: unknown, description: string | null, is_secret: boolean) => {
      setSavingKey(key);
      dispatch(updateSetting({ key, data: { value, description, is_secret } })).finally(
        () => setSavingKey(null),
      );
    },
    [dispatch],
  );

  return (
    <AdminLayout>
      <div className="settings-page">
        {/* ── Header ── */}
        <div className="settings-page-header">
          <div>
            <h1 className="settings-page-title">⚙️ Platform Settings</h1>
            <p className="settings-page-subtitle">
              Manage global configuration for the BigGift platform.
            </p>
          </div>
          <button
            type="button"
            className="btn-refresh"
            onClick={() => dispatch(fetchSettings())}
            disabled={loading}
          >
            {loading ? <span className="spinner-tiny" /> : '🔄'} Refresh
          </button>
        </div>

        {/* ── Toast Notifications ── */}
        {successMessage && (
          <div className="toast toast-success">
            <span>✅ {successMessage}</span>
            <button onClick={() => dispatch(clearSuccessMessage())}>✕</button>
          </div>
        )}
        {error && (
          <div className="toast toast-error">
            <span>❌ {error}</span>
            <button onClick={() => dispatch(clearSettingsError())}>✕</button>
          </div>
        )}

        {/* ── Search ── */}
        <div className="settings-search-bar">
          <span className="settings-search-icon">🔍</span>
          <input
            type="text"
            className="settings-search-input"
            placeholder="Search settings by key, description or group…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className="settings-search-clear" onClick={() => setSearch('')}>
              ✕
            </button>
          )}
        </div>

        {/* ── Group Tabs ── */}
        <div className="settings-tabs">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              className={`settings-tab ${activeGroup === g ? 'settings-tab-active' : ''}`}
              onClick={() => setActiveGroup(g)}
            >
              {g !== 'ALL' && groupIcon(g)} {g}
              <span className="settings-tab-count">
                {g === 'ALL'
                  ? settings.length
                  : settings.filter((s) => s.group === g).length}
              </span>
            </button>
          ))}
        </div>

        {/* ── Settings List ── */}
        {loading && settings.length === 0 ? (
          <div className="settings-loading">
            <div className="spinner" />
            <p>Loading settings…</p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            mood={search ? 'thinking' : 'idle'}
            title={search ? `No settings match "${search}"` : 'No settings yet'}
            description={search ? 'Try a different keyword.' : 'Platform settings will appear here once they are configured.'}
          />
        ) : (
          <div className="settings-list">
            {filtered.map((setting) => (
              <SettingRow
                key={setting.key}
                setting={setting}
                saving={savingKey === setting.key && actionLoading}
                onSave={handleSave}
              />
            ))}
          </div>
        )}

        {/* ── Legend ── */}
        <div className="settings-legend">
          <span>
            <strong>{filtered.length}</strong> setting{filtered.length !== 1 ? 's' : ''}{' '}
            {activeGroup !== 'ALL' ? `in group "${activeGroup}"` : 'total'}
          </span>
          {search && (
            <span>
              &nbsp;· filtered by <em>"{search}"</em>
            </span>
          )}
        </div>
      </div>

      <style>{`
        /* ── Page Layout ─────────────────────────────────────── */
        .settings-page {
          padding: 1.5rem 2rem 3rem;
          max-width: 960px;
          margin: 0 auto;
          font-family: 'Inter', system-ui, sans-serif;
        }

        .settings-page-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }

        .settings-page-title {
          font-size: 1.6rem;
          font-weight: 700;
          color: #111827;
          margin: 0 0 0.25rem;
        }

        .settings-page-subtitle {
          color: #6b7280;
          font-size: 0.875rem;
          margin: 0;
        }

        .btn-refresh {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.45rem 1rem;
          border-radius: 8px;
          border: 1.5px solid #d1d5db;
          background: #fff;
          color: #374151;
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .btn-refresh:hover:not(:disabled) {
          background: #f3f4f6;
          border-color: #9ca3af;
        }
        .btn-refresh:disabled { opacity: 0.6; cursor: not-allowed; }

        /* ── Toasts ──────────────────────────────────────────── */
        .toast {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          border-radius: 10px;
          margin-bottom: 1rem;
          font-size: 0.875rem;
          font-weight: 500;
          animation: slideDown 0.25s ease;
        }
        .toast button {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 1rem;
          opacity: 0.6;
          transition: opacity 0.15s;
        }
        .toast button:hover { opacity: 1; }
        .toast-success {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #15803d;
        }
        .toast-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #b91c1c;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Search ──────────────────────────────────────────── */
        .settings-search-bar {
          position: relative;
          display: flex;
          align-items: center;
          margin-bottom: 1rem;
        }
        .settings-search-icon {
          position: absolute;
          left: 0.75rem;
          font-size: 1rem;
          pointer-events: none;
        }
        .settings-search-input {
          width: 100%;
          padding: 0.55rem 2.5rem 0.55rem 2.2rem;
          border: 1.5px solid #e5e7eb;
          border-radius: 10px;
          font-size: 0.875rem;
          color: #1f2937;
          background: #f9fafb;
          outline: none;
          transition: border-color 0.15s;
        }
        .settings-search-input:focus {
          border-color: #DA251C;
          background: #fff;
        }
        .settings-search-clear {
          position: absolute;
          right: 0.75rem;
          background: none;
          border: none;
          cursor: pointer;
          color: #9ca3af;
          font-size: 0.85rem;
          line-height: 1;
        }
        .settings-search-clear:hover { color: #4b5563; }

        /* ── Tabs ────────────────────────────────────────────── */
        .settings-tabs {
          display: flex;
          gap: 0.4rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
          padding-bottom: 0.75rem;
          border-bottom: 2px solid #f3f4f6;
        }
        .settings-tab {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.4rem 0.85rem;
          border-radius: 20px;
          border: 1.5px solid #e5e7eb;
          background: #fff;
          color: #4b5563;
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
        }
        .settings-tab:hover {
          background: #f3f4f6;
          border-color: #9ca3af;
        }
        .settings-tab-active {
          background: #DA251C;
          border-color: #DA251C;
          color: #fff;
        }
        .settings-tab-count {
          background: rgba(0,0,0,0.12);
          border-radius: 20px;
          padding: 0 0.4rem;
          font-size: 0.7rem;
          font-weight: 600;
        }
        .settings-tab-active .settings-tab-count {
          background: rgba(255,255,255,0.25);
        }

        /* ── Loading / Empty ─────────────────────────────────── */
        .settings-loading,
        .settings-empty {
          text-align: center;
          padding: 4rem 1rem;
          color: #6b7280;
        }
        .spinner {
          width: 36px;
          height: 36px;
          border: 3px solid #e5e7eb;
          border-top-color: #DA251C;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          margin: 0 auto 1rem;
        }
        .spinner-tiny {
          display: inline-block;
          width: 14px;
          height: 14px;
          border: 2px solid rgba(255,255,255,0.4);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          vertical-align: middle;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Settings List ───────────────────────────────────── */
        .settings-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        /* ── Setting Row ─────────────────────────────────────── */
        .settings-row {
          background: #fff;
          border: 1.5px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.1rem 1.25rem 0.9rem;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .settings-row:hover {
          border-color: #F3A39E;
          box-shadow: 0 2px 12px rgba(218,37,28,0.08);
        }

        .settings-row-header {
          margin-bottom: 0.9rem;
        }
        .settings-key-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
          margin-bottom: 0.3rem;
        }
        .settings-key {
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 0.82rem;
          color: #B51E17;
          background: #FEF3F2;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
          font-weight: 600;
        }
        .badge {
          font-size: 0.7rem;
          padding: 0.15rem 0.5rem;
          border-radius: 20px;
          font-weight: 600;
        }
        .badge-secret {
          background: #fff7ed;
          color: #c2410c;
          border: 1px solid #fed7aa;
        }
        .settings-description {
          font-size: 0.8rem;
          color: #6b7280;
          margin: 0;
        }

        .settings-row-body {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .settings-field {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
          position: relative;
        }
        .settings-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .settings-input {
          padding: 0.5rem 0.75rem;
          border: 1.5px solid #e5e7eb;
          border-radius: 8px;
          font-size: 0.875rem;
          color: #1f2937;
          background: #f9fafb;
          outline: none;
          transition: border-color 0.15s;
          font-family: inherit;
        }
        .settings-input:focus {
          border-color: #DA251C;
          background: #fff;
        }
        .settings-textarea {
          resize: vertical;
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 0.8rem;
        }
        .settings-reveal-btn {
          position: absolute;
          right: 0.6rem;
          bottom: 0.55rem;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 0.75rem;
          color: #DA251C;
          font-weight: 600;
        }
        .settings-reveal-btn:hover { text-decoration: underline; }

        .settings-row-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.5rem;
          padding-top: 0.25rem;
        }
        .settings-toggle-label {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          cursor: pointer;
          user-select: none;
        }
        .settings-toggle {
          accent-color: #DA251C;
          width: 14px;
          height: 14px;
        }
        .settings-toggle-text {
          font-size: 0.8rem;
          color: #4b5563;
          font-weight: 500;
        }

        .settings-actions {
          display: flex;
          gap: 0.5rem;
          align-items: center;
        }
        .btn-ghost-sm {
          padding: 0.35rem 0.8rem;
          border-radius: 6px;
          border: 1.5px solid #e5e7eb;
          background: #fff;
          color: #6b7280;
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
        }
        .btn-ghost-sm:hover { background: #f3f4f6; }
        .btn-save-sm {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.35rem 0.9rem;
          border-radius: 6px;
          border: 1.5px solid #e5e7eb;
          background: #f3f4f6;
          color: #9ca3af;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: not-allowed;
          transition: all 0.15s;
        }
        .btn-save-active {
          background: #DA251C;
          border-color: #DA251C;
          color: #fff;
          cursor: pointer;
        }
        .btn-save-active:hover:not(:disabled) {
          background: #B51E17;
          border-color: #B51E17;
        }
        .btn-save-sm:disabled { opacity: 0.7; cursor: not-allowed; }

        /* ── Meta ────────────────────────────────────────────── */
        .settings-meta {
          display: flex;
          gap: 1.25rem;
          margin-top: 0.75rem;
          font-size: 0.72rem;
          color: #6b7280;
          border-top: 1px solid #f3f4f6;
          padding-top: 0.5rem;
        }

        /* ── Legend ──────────────────────────────────────────── */
        .settings-legend {
          margin-top: 1.5rem;
          font-size: 0.8rem;
          color: #6b7280;
          text-align: right;
        }

        /* ── Dark theme (html.dark on admin routes) — same palette as tailwind/darkRemapPlugin.ts ── */
        .dark .settings-page-title { color: #f4f4f5; }
        .dark .settings-page-subtitle,
        .dark .settings-description { color: #a0a0a9; }
        .dark .btn-refresh { background: #17171b; border-color: #3a3a43; color: #d1d1d6; }
        .dark .btn-refresh:hover:not(:disabled) { background: #202026; border-color: #52525c; }
        .dark .toast-success { background: rgb(34 197 94 / 0.12); border-color: rgb(34 197 94 / 0.35); color: #86efac; }
        .dark .toast-error { background: rgb(239 68 68 / 0.12); border-color: rgb(239 68 68 / 0.35); color: #fca5a5; }
        .dark .settings-search-input,
        .dark .settings-input { background: #0e0e11; border-color: #2c2c33; color: #e7e7ea; }
        .dark .settings-search-input:focus,
        .dark .settings-input:focus { background: #17171b; border-color: #DA251C; }
        .dark .settings-search-clear { color: #8e8e98; }
        .dark .settings-search-clear:hover { color: #d1d1d6; }
        .dark .settings-tabs { border-bottom-color: #222228; }
        .dark .settings-tab { background: #17171b; border-color: #2c2c33; color: #b4b4bc; }
        .dark .settings-tab:hover { background: #202026; border-color: #52525c; }
        .dark .settings-tab-active,
        .dark .settings-tab-active:hover { background: #DA251C; border-color: #DA251C; color: #fff; }
        .dark .settings-tab-count { background: rgba(255,255,255,0.1); }
        .dark .settings-empty,
        .dark .settings-label,
        .dark .settings-meta,
        .dark .settings-legend { color: #8e8e98; }
        .dark .settings-meta { border-top-color: #222228; }
        .dark .spinner { border-color: #2c2c33; border-top-color: #DA251C; }
        .dark .settings-row { background: #17171b; border-color: #2c2c33; }
        .dark .settings-row:hover { border-color: rgb(218 37 28 / 0.5); box-shadow: 0 2px 12px rgba(0,0,0,0.4); }
        .dark .settings-key { color: #f79a94; background: rgb(218 37 28 / 0.15); }
        .dark .badge-secret { background: rgb(249 115 22 / 0.12); color: #fdba74; border-color: rgb(249 115 22 / 0.35); }
        .dark .settings-reveal-btn { color: #f2675f; }
        .dark .settings-toggle-text { color: #b4b4bc; }
        .dark .btn-ghost-sm { background: #17171b; border-color: #2c2c33; color: #b4b4bc; }
        .dark .btn-ghost-sm:hover { background: #202026; }
        .dark .btn-save-sm { background: #202026; border-color: #2c2c33; color: #8e8e98; }
        .dark .btn-save-active { background: #DA251C; border-color: #DA251C; color: #fff; }
        .dark .btn-save-active:hover:not(:disabled) { background: #B51E17; border-color: #B51E17; }
      `}</style>
    </AdminLayout>
  );
};

export default SettingsPage;
