"use client";

import { useCallback, useEffect, useState } from 'react';
import { Search, Images, Copy, Check, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api-client';
import ProtectedRoute from '@/components/layout/ProtectedRoute';

interface VaultAsset {
  id: string;
  storageUrl: string;
  prompt: string;
  primaryTopic?: string;
  educationalDomain?: string;
  reuseCount: number;
  createdAt: number;
  lastUsedAt: number;
}

/**
 * The shared diagram library.
 *
 * Every diagram generated across the school is already stored, indexed and counted — this is the
 * first thing that lets a teacher actually look through it. Searching uses the same tokens the
 * automatic matcher uses, so what is findable here is exactly what a new generation would reuse.
 */
function VaultView() {
  const [assets, setAssets] = useState<VaultAsset[]>([]);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async (search: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/vault?q=${encodeURIComponent(search)}`);

      // A server-side failure comes back as Next's HTML error page, not JSON. Parsing it blindly
      // surfaced "Unexpected token '<'" to the teacher, which says nothing about what went wrong.
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          res.ok ? 'The vault returned an unexpected response.' : 'The vault is unavailable right now.'
        );
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load the vault');
      setAssets(data.assets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the vault');
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetching from the server on mount and whenever the query changes is exactly the
    // external-system synchronisation an effect is for; `load` flips the loading flag before it
    // awaits, which is what the rule sees.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(submitted);
  }, [load, submitted]);

  const copy = async (asset: VaultAsset) => {
    try {
      await navigator.clipboard.writeText(asset.storageUrl);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard access can be denied; the URL is visible on the card either way.
    }
  };

  const reused = assets.filter(asset => asset.reuseCount > 1).length;

  return (
    <div className="h-screen w-full overflow-y-auto bg-slate-50/50 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8">
        <header className="mb-6">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-50 p-2 dark:bg-indigo-950/40">
              <Images className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Shared Diagram Vault
              </h1>
              <p className="text-xs text-slate-400">
                Every diagram your school has generated. Reusing one costs nothing.
              </p>
            </div>
          </div>
        </header>

        <form
          onSubmit={event => {
            event.preventDefault();
            setSubmitted(query.trim());
          }}
          className="mb-6 flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search by topic — photosynthesis, water cycle, quadrilaterals…"
              className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-xs text-slate-800 shadow-2xs outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-2xl bg-[var(--lf-primary)] px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-teal-700"
          >
            Search
          </button>
          {submitted && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSubmitted('');
              }}
              className="shrink-0 rounded-2xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-500 transition-colors hover:text-slate-800 dark:border-slate-800"
            >
              Clear
            </button>
          )}
        </form>

        {!loading && !error && assets.length > 0 && (
          <p className="mb-3 text-[11px] font-medium text-slate-400">
            {assets.length} diagram{assets.length === 1 ? '' : 's'}
            {reused > 0 && ` · ${reused} already reused across documents`}
          </p>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-2 py-24 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading the vault…
          </div>
        )}

        {error && !loading && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-xs dark:border-amber-800 dark:bg-amber-950/40">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="flex-1">
              <p className="font-bold text-amber-900 dark:text-amber-200">{error}</p>
              <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                The vault needs the Firebase service account to be configured for this environment.
              </p>
            </div>
            <button
              type="button"
              onClick={() => load(submitted)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && assets.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-300 py-20 text-center dark:border-slate-700">
            <Images className="mx-auto mb-3 h-8 w-8 text-slate-300 dark:text-slate-700" />
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
              {submitted ? `Nothing matches “${submitted}” yet` : 'The vault is empty so far'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Diagrams are added automatically every time a document is illustrated.
            </p>
          </div>
        )}

        {!loading && assets.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map(asset => (
              <li
                key={asset.id}
                className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="overflow-hidden bg-slate-100 dark:bg-slate-800" style={{ aspectRatio: '4 / 3' }}>
                  {/* Plain <img>: these are Firebase Storage URLs, outside the Next image loader. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.storageUrl}
                    alt={asset.prompt.slice(0, 200)}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="space-y-2 p-3">
                  <p
                    className="line-clamp-2 text-xs font-bold text-slate-800 dark:text-slate-100"
                    title={asset.prompt}
                  >
                    {asset.primaryTopic || asset.prompt.slice(0, 70)}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {asset.educationalDomain && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {asset.educationalDomain}
                      </span>
                    )}
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                      used {asset.reuseCount}×
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(asset)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-[11px] font-bold text-slate-600 transition-colors hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {copiedId === asset.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> Link copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy image link
                      </>
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function VaultPage() {
  return (
    <ProtectedRoute>
      <VaultView />
    </ProtectedRoute>
  );
}
