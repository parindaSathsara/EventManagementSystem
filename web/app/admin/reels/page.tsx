'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, Clapperboard, Eye, Heart, Play, Plus, Search } from 'lucide-react';
import { type ReelList, type ReelStatus, REEL_STATUS_LABEL, adminApi, compact, full, timeAgo } from '@/lib/admin';
import { mediaUrl } from '@/lib/format';
import { AdminAvatar, Empty, Pager, VerifiedMark, useToast } from '@/components/admin/ui';
import { ReelStatusBadge, useReelActions } from '@/components/admin/reel-actions';

const TAKE = 24;
const TABS: Array<{ value: ReelStatus | ''; label: string }> = [
  { value: 'pending_approval', label: REEL_STATUS_LABEL.pending_approval },
  { value: 'published', label: 'Published' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Drafts' },
  { value: '', label: 'All reels' },
];

const src = (url?: string | null) => (url ? mediaUrl(url) || url : '');

export default function AdminReelsPage() {
  const toast = useToast();
  const [status, setStatus] = useState<ReelStatus | ''>('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [skip, setSkip] = useState(0);
  const [data, setData] = useState<ReelList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const firstLoad = useRef(true);

  useEffect(() => { const t = setTimeout(() => setQuery(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setSkip(0); }, [status, query]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminApi.reels({ status, q: query, take: TAKE, skip });
      // Open on the approval queue when something is waiting in it.
      if (firstLoad.current) {
        firstLoad.current = false;
        if (!status && (result.counts.pending_approval || 0) > 0) { setStatus('pending_approval'); return; }
      }
      setData(result);
      setError('');
    } catch (err) { setError((err as Error).message); }
    finally { setLoading(false); }
  }, [status, query, skip]);
  useEffect(() => { load(); }, [load]);

  const actions = useReelActions({ onChanged: () => { load(); window.dispatchEvent(new Event('adm:reels-changed')); }, notify: toast.show });
  const all = data ? Object.values(data.counts).reduce((s, n) => s + (n || 0), 0) : 0;
  const pending = data?.counts.pending_approval || 0;

  return (
    <div className="adm-page">
      <div className="adm-head">
        <div>
          <div className="adm-eyebrow">Content</div>
          <h1>Reels</h1>
          <p>Approve or reject reels from organizers who aren&apos;t pre-approved, take reels down, edit them, or post one for any organizer.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => actions.create()}><Plus size={16} />Post a reel</button>
        </div>
      </div>

      <div className="adm-chips" role="group" aria-label="Filter by status">
        {TABS.map((t) => {
          const count = data ? (t.value ? data.counts[t.value] || 0 : all) : null;
          return (
            <button key={t.label} type="button" className={`adm-chip${t.value === 'pending_approval' && pending ? ' adm-chip-alert' : ''}`} aria-pressed={status === t.value} onClick={() => setStatus(t.value)}>
              {t.label}<em>{count === null ? '–' : full(count)}</em>
            </button>
          );
        })}
      </div>

      <section className="adm-card adm-card-flush">
        <div className="adm-toolbar" style={{ padding: 16, borderBottom: '1px solid var(--adm-line)' }}>
          <div className="adm-search"><Search size={16} /><input className="adm-input" placeholder="Search caption, organizer or #tag" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search reels" /></div>
          <span className="adm-muted" style={{ marginLeft: 'auto', fontSize: 12.5 }}>{data ? `${full(data.total)} reels` : ''}</span>
        </div>
        {error && <div style={{ padding: 16 }}><div className="adm-notice">{error}</div></div>}

        <div className="adm-reel-grid" style={{ opacity: loading && data ? 0.55 : 1 }}>
          {!data && loading && Array.from({ length: 8 }, (_, i) => <div key={i} className="adm-skel" style={{ aspectRatio: '9 / 16' }} />)}
          {data?.items.map((r) => (
            <article className="adm-reel" key={r.id}>
              <button type="button" className="adm-reel-media" onClick={() => actions.preview(r)} aria-label={`Play reel: ${r.caption}`} style={{ background: r.coverColor }}>
                {r.coverImageUrl
                  ? <img src={src(r.coverImageUrl)} alt="" loading="lazy" />
                  : r.videoUrl ? <video src={`${src(r.videoUrl)}#t=0.5`} muted playsInline preload="metadata" /> : <span className="adm-reel-novideo"><Clapperboard /></span>}
                <span className="adm-reel-shade" />
                <span className="adm-reel-badge"><ReelStatusBadge status={r.status} /></span>
                <span className="adm-reel-play"><Play size={20} fill="currentColor" /></span>
                <span className="adm-reel-stats"><Eye size={13} />{compact(r.views)}<Heart size={13} />{compact(r.reactions)}</span>
              </button>
              <div className="adm-reel-body">
                {r.artist && (
                  <div className="adm-reel-org">
                    <AdminAvatar name={r.artist.name} src={r.artist.avatarUrl} size="sm" />
                    <span className="adm-cell-copy"><strong style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{r.artist.name}{r.artist.isVerified && <VerifiedMark />}</strong><span>{timeAgo(r.createdAt)}</span></span>
                  </div>
                )}
                <p className="adm-reel-caption" title={r.caption}>{r.caption}</p>
                {r.linkedEvent && <span className="adm-reel-meta"><CalendarDays size={13} />{r.linkedEvent.title}</span>}
                {r.status === 'rejected' && r.rejectionReason && <span className="adm-reel-reason">“{r.rejectionReason}”</span>}
                <div className="adm-reel-actions">{actions.buttons(r, { compact: true })}</div>
              </div>
            </article>
          ))}
        </div>
        {data && data.items.length === 0 && (
          <Empty icon={<Clapperboard />} title={status === 'pending_approval' ? 'Nothing waiting for approval' : 'No reels here'} copy={status === 'pending_approval' ? 'New reels from organizers who need review will show up here.' : 'Try another tab or search.'} />
        )}
        {data && <Pager skip={skip} take={TAKE} total={data.total} onPage={setSkip} />}
      </section>
      {actions.node}
      {toast.node}
    </div>
  );
}
