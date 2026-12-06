'use client';

import { FormEvent, useEffect, useState } from 'react';
import { CalendarDays, Film, ImagePlus, LoaderCircle, Music2, PencilLine, Trash2, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { mediaUrl } from '@/lib/format';
import type { EventItem, Paginated } from '@/lib/types';
import { type AdminReel, type OrganizerOption, type ReelInput, type ReelStatus, REEL_STATUS_LABEL, adminApi, dateTime, full } from '@/lib/admin';
import { AdminAvatar, ConfirmDialog, Modal, VerifiedMark } from './ui';
import { OrganizerPicker } from './organizer-picker';

const src = (url?: string | null) => (url ? mediaUrl(url) || url : '');

export function ReelStatusBadge({ status }: { status: ReelStatus }) {
  const tone = status === 'published' ? 'adm-badge-good' : status === 'pending_approval' ? 'adm-badge-warning' : status === 'rejected' || status === 'removed' ? 'adm-badge-critical' : '';
  return <span className={`adm-badge ${tone}`}>{REEL_STATUS_LABEL[status]}</span>;
}

function organizerFromReel(reel: AdminReel): OrganizerOption | null {
  if (!reel.artist) return null;
  return { id: reel.artist.id, userId: reel.artist.userId, handle: reel.artist.handle, name: reel.artist.name, avatarUrl: reel.artist.avatarUrl, category: null, isVerified: reel.artist.isVerified, suspended: false, followerCount: 0, events: 0 };
}

// --- create / edit ----------------------------------------------------------------

export function ReelFormModal({ reel, initialOrganizer, onClose, onSaved }: {
  reel?: AdminReel;
  initialOrganizer?: OrganizerOption | null;
  onClose: () => void;
  onSaved: (reel: AdminReel, created: boolean) => void;
}) {
  const editing = !!reel;
  const [organizer, setOrganizer] = useState<OrganizerOption | null>(reel ? organizerFromReel(reel) : initialOrganizer || null);
  const [form, setForm] = useState({
    caption: reel?.caption || '',
    musicTrackTitle: reel?.musicTrackTitle || '',
    musicTrackArtistName: reel?.musicTrackArtistName || '',
    linkedEventId: reel?.linkedEventId || '',
    tags: (reel?.tags || []).join(', '),
    videoUrl: reel?.videoUrl || '',
    coverImageUrl: reel?.coverImageUrl || '',
    status: (reel?.status || 'published') as ReelStatus,
    rejectionReason: reel?.rejectionReason || '',
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [uploading, setUploading] = useState<'' | 'video' | 'image'>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  // The "link to an event" list follows the chosen organizer.
  useEffect(() => {
    if (!organizer) { setEvents([]); return; }
    api.get<Paginated<EventItem>>(`/events?organizerId=${organizer.id}&status=all&take=100`, false)
      .then((page) => setEvents(page.items))
      .catch(() => setEvents([]));
  }, [organizer]);

  async function upload(kind: 'video' | 'image', file?: File) {
    if (!file) return;
    setUploading(kind); setError('');
    try {
      const result = await api.upload<{ url: string }>(`/uploads/${kind}`, file);
      set(kind === 'video' ? { videoUrl: result.url } : { coverImageUrl: result.url });
    } catch (err) { setError((err as Error).message); }
    finally { setUploading(''); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!organizer) { setError('Choose which organizer this reel belongs to.'); return; }
    if (!form.videoUrl) { setError('Upload the video first.'); return; }
    setBusy(true); setError('');
    const linkedOk = !form.linkedEventId || events.some((ev) => ev.id === form.linkedEventId);
    const input: ReelInput = {
      artistId: organizer.id,
      caption: form.caption.trim(),
      musicTrackTitle: form.musicTrackTitle.trim() || null,
      musicTrackArtistName: form.musicTrackArtistName.trim() || null,
      linkedEventId: linkedOk && form.linkedEventId ? form.linkedEventId : null,
      coverImageUrl: form.coverImageUrl || null,
      videoUrl: form.videoUrl,
      tags: form.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
      status: form.status,
      ...(form.status === 'rejected' ? { rejectionReason: form.rejectionReason.trim() || null } : {}),
    };
    try {
      const saved = editing && reel ? await adminApi.updateReel(reel.id, input) : await adminApi.createReel(input);
      onSaved(saved, !editing);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <Modal
      title={editing ? 'Edit reel' : 'Post a reel'}
      subtitle={editing ? 'Changes are live in the app as soon as you save.' : 'Posted by you on behalf of the organizer. It skips the approval queue unless you choose otherwise.'}
      onClose={onClose}
      footer={<>
        <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
        <button type="submit" form="adm-reel-form" className="adm-btn adm-btn-primary" disabled={busy || !!uploading}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Post reel'}</button>
      </>}
    >
      <form id="adm-reel-form" onSubmit={submit} className="adm-reel-form">
        <div className="adm-reel-form-media">
          <label className={`adm-reel-drop${form.videoUrl ? ' has-video' : ''}`}>
            {form.videoUrl
              ? <video src={src(form.videoUrl)} controls playsInline preload="metadata" poster={src(form.coverImageUrl) || undefined} />
              : <span>{uploading === 'video' ? <LoaderCircle className="adm-spin" /> : <Film />}<strong>{uploading === 'video' ? 'Uploading video…' : 'Upload the video'}</strong><small>Vertical MP4 works best</small></span>}
            <input hidden type="file" accept="video/*" onChange={(e) => upload('video', e.target.files?.[0])} />
          </label>
          <div className="adm-reel-media-actions">
            {form.videoUrl && <label className="adm-btn adm-btn-sm" style={{ cursor: 'pointer' }}><Upload size={14} />{uploading === 'video' ? 'Uploading…' : 'Replace video'}<input hidden type="file" accept="video/*" onChange={(e) => upload('video', e.target.files?.[0])} /></label>}
            <label className="adm-btn adm-btn-sm" style={{ cursor: 'pointer' }}><ImagePlus size={14} />{uploading === 'image' ? 'Uploading…' : form.coverImageUrl ? 'Replace cover' : 'Add cover'}<input hidden type="file" accept="image/*" onChange={(e) => upload('image', e.target.files?.[0])} /></label>
            {form.coverImageUrl && <button type="button" className="adm-btn adm-btn-sm adm-btn-ghost" onClick={() => set({ coverImageUrl: '' })}><Trash2 size={14} />Cover</button>}
          </div>
        </div>

        <div className="adm-reel-form-fields">
          <OrganizerPicker value={organizer} onChange={(o) => { setOrganizer(o); set({ linkedEventId: '' }); }} />
          <div className="adm-field">
            <label htmlFor="r-caption">Caption</label>
            <textarea id="r-caption" className="adm-textarea" required maxLength={500} value={form.caption} onChange={(e) => set({ caption: e.target.value })} placeholder="Soundcheck at sunset before the gates opened…" />
            <span className="adm-field-hint">{form.caption.length}/500</span>
          </div>
          <div className="adm-form-grid">
            <div className="adm-field"><label htmlFor="r-track">Track title</label><input id="r-track" className="adm-input" maxLength={160} value={form.musicTrackTitle} onChange={(e) => set({ musicTrackTitle: e.target.value })} placeholder="Optional" /></div>
            <div className="adm-field"><label htmlFor="r-artist">Track artist</label><input id="r-artist" className="adm-input" maxLength={160} value={form.musicTrackArtistName} onChange={(e) => set({ musicTrackArtistName: e.target.value })} placeholder="Optional" /></div>
            <div className="adm-field"><label htmlFor="r-event">Linked event</label>
              <select id="r-event" className="adm-select" value={form.linkedEventId} onChange={(e) => set({ linkedEventId: e.target.value })} disabled={!organizer}>
                <option value="">{organizer ? 'No linked event' : 'Choose an organizer first'}</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                {reel?.linkedEvent && !events.some((ev) => ev.id === reel.linkedEventId) && form.linkedEventId === reel.linkedEventId && <option value={reel.linkedEvent.id}>{reel.linkedEvent.title}</option>}
              </select>
            </div>
            <div className="adm-field"><label htmlFor="r-tags">Tags</label><input id="r-tags" className="adm-input" value={form.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="house, colombo, live" /><span className="adm-field-hint">Separate with commas.</span></div>
            <div className="adm-field adm-span-2"><label htmlFor="r-status">Status</label>
              <select id="r-status" className="adm-select" value={form.status} onChange={(e) => set({ status: e.target.value as ReelStatus })}>
                <option value="published">Published: visible in the app</option>
                <option value="pending_approval">Waiting for approval</option>
                <option value="draft">Draft: hidden</option>
                {editing && <option value="hidden">Hidden: taken down, can be restored</option>}
                {editing && <option value="rejected">Rejected</option>}
              </select>
            </div>
            {form.status === 'rejected' && (
              <div className="adm-field adm-span-2"><label htmlFor="r-reason">Reason shown to the organizer</label><textarea id="r-reason" className="adm-textarea" maxLength={500} value={form.rejectionReason} onChange={(e) => set({ rejectionReason: e.target.value })} /></div>
            )}
          </div>
        </div>
        {error && <div className="adm-notice adm-span-2" role="alert">{error}</div>}
      </form>
    </Modal>
  );
}

// --- preview -------------------------------------------------------------------------

export function ReelPreviewModal({ reel, onClose, actions }: { reel: AdminReel; onClose: () => void; actions: React.ReactNode }) {
  return (
    <Modal title={reel.artist ? `${reel.artist.name}'s reel` : 'Reel'} subtitle={`Posted ${dateTime(reel.createdAt)}`} onClose={onClose} footer={actions}>
      <div className="adm-reel-preview">
        <div className="adm-reel-player">
          {reel.videoUrl
            ? <video src={src(reel.videoUrl)} poster={src(reel.coverImageUrl) || undefined} controls autoPlay playsInline />
            : <div className="adm-reel-novideo"><Film />No video attached</div>}
        </div>
        <div className="adm-reel-details">
          <ReelStatusBadge status={reel.status} />
          {reel.artist && (
            <div className="adm-reel-org">
              <AdminAvatar name={reel.artist.name} src={reel.artist.avatarUrl} size="sm" />
              <span className="adm-cell-copy"><strong style={{ display: 'flex', alignItems: 'center', gap: 5 }}>{reel.artist.name}{reel.artist.isVerified && <VerifiedMark />}</strong><span>@{reel.artist.handle}{reel.artist.isPreferred ? ' · preferred' : ''}</span></span>
            </div>
          )}
          <p className="adm-reel-fullcaption">{reel.caption}</p>
          {(reel.musicTrackTitle || reel.musicTrackArtistName) && <span className="adm-reel-meta"><Music2 size={14} />{reel.musicTrackTitle || 'Track'} · {reel.musicTrackArtistName || 'Artist'}</span>}
          {reel.linkedEvent && <span className="adm-reel-meta"><CalendarDays size={14} />{reel.linkedEvent.title}</span>}
          {reel.tags.length > 0 && <span className="adm-reel-meta">{reel.tags.map((t) => `#${t}`).join('  ')}</span>}
          <dl className="adm-dl" style={{ marginTop: 6 }}>
            <dt>Views</dt><dd>{full(reel.views)}</dd>
            <dt>Reactions</dt><dd>{full(reel.reactions)}</dd>
            <dt>Saves · reposts</dt><dd>{full(reel.saves)} · {full(reel.reposts)}</dd>
          </dl>
          {reel.status === 'rejected' && reel.rejectionReason && <div className="adm-notice adm-notice-info">Rejected: {reel.rejectionReason}</div>}
        </div>
      </div>
    </Modal>
  );
}

// --- one hook for every reel action ------------------------------------------------------

type Dialog =
  | { kind: 'create'; organizer?: OrganizerOption | null }
  | { kind: 'edit'; reel: AdminReel }
  | { kind: 'preview'; reel: AdminReel }
  | { kind: 'reject'; reel: AdminReel }
  | { kind: 'delete'; reel: AdminReel };

export function useReelActions({ onChanged, notify }: { onChanged: () => void; notify: (text: string, error?: boolean) => void }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const close = () => setDialog(null);
  const who = (r: AdminReel) => (r.artist ? `@${r.artist.handle}` : 'this');

  async function setStatus(reel: AdminReel, status: ReelStatus, message: string, extra: ReelInput = {}) {
    setBusy(true);
    try {
      await adminApi.updateReel(reel.id, { status, ...extra });
      notify(message);
      setDialog(null);
      onChanged();
    } catch (err) { notify((err as Error).message, true); }
    finally { setBusy(false); }
  }

  const approve = (r: AdminReel) => setStatus(r, 'published', `${who(r)}'s reel is live`);
  const hide = (r: AdminReel) => setStatus(r, 'hidden', `${who(r)}'s reel is hidden`);
  const restore = (r: AdminReel) => setStatus(r, 'published', `${who(r)}'s reel is back`);
  const reject = (r: AdminReel) => { setReason(''); setDialog({ kind: 'reject', reel: r }); };
  const remove = (r: AdminReel) => setDialog({ kind: 'delete', reel: r });
  const edit = (r: AdminReel) => setDialog({ kind: 'edit', reel: r });

  /** The context-aware buttons for a reel: queue triage first, then edit/delete. */
  function buttons(r: AdminReel, { compact = false, afterAction }: { compact?: boolean; afterAction?: () => void } = {}) {
    const sm = compact ? ' adm-btn-sm' : '';
    const wrap = (fn: (x: AdminReel) => void) => () => { afterAction?.(); fn(r); };
    return (
      <>
        {(r.status === 'pending_approval' || r.status === 'rejected' || r.status === 'draft') && <button type="button" className={`adm-btn adm-btn-primary${sm}`} disabled={busy} onClick={wrap(approve)}>Approve</button>}
        {r.status === 'pending_approval' && <button type="button" className={`adm-btn${sm}`} disabled={busy} onClick={wrap(reject)}>Reject</button>}
        {r.status === 'published' && <button type="button" className={`adm-btn${sm}`} disabled={busy} onClick={wrap(hide)}>Hide</button>}
        {r.status === 'hidden' && <button type="button" className={`adm-btn${sm}`} disabled={busy} onClick={wrap(restore)}>Restore</button>}
        {compact
          ? <button type="button" className={`adm-btn adm-icon-btn${sm}`} aria-label="Edit reel" title="Edit reel" onClick={wrap(edit)}><PencilLine size={14} /></button>
          : <button type="button" className={`adm-btn${sm}`} onClick={wrap(edit)}>Edit</button>}
        <button type="button" className={`adm-btn adm-btn-danger adm-icon-btn${sm}`} aria-label="Delete reel" title="Delete reel" onClick={wrap(remove)}><Trash2 size={14} /></button>
      </>
    );
  }

  let node: React.ReactNode = null;
  if (dialog?.kind === 'create' || dialog?.kind === 'edit') {
    node = (
      <ReelFormModal
        reel={dialog.kind === 'edit' ? dialog.reel : undefined}
        initialOrganizer={dialog.kind === 'create' ? dialog.organizer : undefined}
        onClose={close}
        onSaved={(saved, created) => { setDialog(null); notify(created ? 'Reel posted' : 'Reel saved'); onChanged(); void saved; }}
      />
    );
  } else if (dialog?.kind === 'preview') {
    node = <ReelPreviewModal reel={dialog.reel} onClose={close} actions={buttons(dialog.reel, { afterAction: () => setDialog(null) })} />;
  } else if (dialog?.kind === 'reject') {
    const r = dialog.reel;
    node = (
      <ConfirmDialog
        title={`Reject ${who(r)}'s reel?`}
        confirmLabel="Reject reel"
        danger
        busy={busy}
        onClose={close}
        onConfirm={() => setStatus(r, 'rejected', `${who(r)}'s reel rejected`, { rejectionReason: reason.trim() || null })}
        body={<div className="adm-field" style={{ marginTop: 2 }}>
          <span>It stays out of the app. Tell the organizer why so they can fix it and post again.</span>
          <textarea className="adm-textarea" style={{ marginTop: 10 }} maxLength={500} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Audio is copyrighted; please re-upload without the track." />
        </div>}
      />
    );
  } else if (dialog?.kind === 'delete') {
    const r = dialog.reel;
    node = (
      <ConfirmDialog
        title="Delete this reel?"
        confirmLabel="Delete permanently"
        danger
        busy={busy}
        onClose={close}
        onConfirm={async () => {
          setBusy(true);
          try { await adminApi.deleteReel(r.id); notify('Reel deleted'); setDialog(null); onChanged(); }
          catch (err) { notify((err as Error).message, true); }
          finally { setBusy(false); }
        }}
        body={<>The reel and its reactions are removed from the app for good. <strong>Hide</strong> takes it down reversibly instead.</>}
      />
    );
  }

  return {
    node,
    buttons,
    create: (organizer?: OrganizerOption | null) => setDialog({ kind: 'create', organizer }),
    preview: (reel: AdminReel) => setDialog({ kind: 'preview', reel }),
  };
}
