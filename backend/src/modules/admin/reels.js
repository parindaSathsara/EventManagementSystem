/**
 * Super-admin reel management: the approval queue plus full create / edit /
 * delete for any organizer.
 *
 * Organizers that aren't `isPreferred` land their reels in `pending_approval`
 * (reels/service.js, FR-S5b). Until this module there was no way to review
 * that queue — a pending reel waited forever. Lifecycle handled here:
 *
 *   pending_approval ──approve──▶ published ──hide──▶ hidden ──restore──▶ published
 *          └──────────reject (with reason)──▶ rejected ──approve──▶ published
 *
 * Admin-created reels skip the queue and the "verified organizer" rule: the
 * admin IS the review.
 */

const prisma = require('../../prisma');
const { BadRequest, NotFound } = require('../../lib/errors');

const REEL_SELECT = {
  id: true,
  caption: true,
  musicTrackTitle: true,
  musicTrackArtistName: true,
  coverImageUrl: true,
  videoUrl: true,
  coverColor: true,
  status: true,
  rejectionReason: true,
  visibility: true,
  views: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  artistId: true,
  linkedEventId: true,
  artist: {
    select: {
      id: true,
      handle: true,
      userId: true,
      isVerified: true,
      isPreferred: true,
      user: { select: { name: true, avatarUrl: true } },
    },
  },
  linkedEvent: { select: { id: true, title: true, startsAt: true } },
  tags: { select: { tag: true } },
  _count: { select: { reactions: true, reposts: true, saves: true } },
};

function shape(r) {
  if (!r) return r;
  const { artist, tags, _count, ...rest } = r;
  return {
    ...rest,
    tags: tags.map((t) => t.tag),
    reactions: _count.reactions,
    reposts: _count.reposts,
    saves: _count.saves,
    artist: artist
      ? {
          id: artist.id,
          userId: artist.userId,
          handle: artist.handle,
          name: artist.user?.name || artist.handle,
          avatarUrl: artist.user?.avatarUrl || null,
          isVerified: artist.isVerified,
          isPreferred: artist.isPreferred,
        }
      : null,
  };
}

function cleanTags(tags) {
  return [...new Set((tags || []).map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean))];
}

async function assertArtist(artistId) {
  const artist = await prisma.artist.findUnique({ where: { id: artistId }, select: { id: true, handle: true } });
  if (!artist) throw new BadRequest('That organizer no longer exists.');
  return artist;
}

async function assertEvent(eventId) {
  if (!eventId) return;
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) throw new BadRequest('The linked event no longer exists.');
}

async function listReels({ status, q, artistId, take, skip }) {
  const where = {};
  if (status) where.status = status;
  if (artistId) where.artistId = artistId;
  if (q) {
    where.OR = [
      { caption: { contains: q } },
      { artist: { handle: { contains: q.replace(/^@/, '') } } },
      { artist: { user: { name: { contains: q } } } },
      { tags: { some: { tag: { contains: q.replace(/^#/, '').toLowerCase() } } } },
    ];
  }
  const [rows, total, statusCounts] = await Promise.all([
    prisma.reel.findMany({ where, select: REEL_SELECT, orderBy: { createdAt: 'desc' }, take, skip }),
    prisma.reel.count({ where }),
    prisma.reel.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  return {
    items: rows.map(shape),
    total,
    counts: Object.fromEntries(statusCounts.map((c) => [c.status, c._count._all])),
  };
}

async function createReel(input) {
  const artist = await assertArtist(input.artistId);
  await assertEvent(input.linkedEventId);
  const tags = cleanTags(input.tags);
  const reel = await prisma.reel.create({
    data: {
      artistId: artist.id,
      caption: input.caption,
      musicTrackTitle: input.musicTrackTitle || null,
      musicTrackArtistName: input.musicTrackArtistName || null,
      linkedEventId: input.linkedEventId || null,
      coverImageUrl: input.coverImageUrl || null,
      videoUrl: input.videoUrl,
      visibility: 'public',
      status: input.status,
      publishedAt: new Date(),
      tags: tags.length ? { create: tags.map((tag) => ({ tag })) } : undefined,
    },
    select: REEL_SELECT,
  });
  return shape(reel);
}

const EDITABLE = ['caption', 'musicTrackTitle', 'musicTrackArtistName', 'linkedEventId', 'coverImageUrl', 'videoUrl'];

async function updateReel(id, input) {
  const before = await prisma.reel.findUnique({ where: { id }, select: REEL_SELECT });
  if (!before) throw new NotFound('Reel not found');

  const data = {};
  const changed = [];
  for (const key of EDITABLE) {
    if (input[key] === undefined) continue;
    const value = input[key] === '' ? null : input[key];
    if (value !== before[key]) {
      data[key] = value;
      changed.push(key);
    }
  }
  if (data.linkedEventId) await assertEvent(data.linkedEventId);
  if (input.artistId && input.artistId !== before.artistId) {
    await assertArtist(input.artistId);
    data.artistId = input.artistId;
    changed.push('organizer');
  }

  if (input.status && input.status !== before.status) {
    data.status = input.status;
    changed.push('status');
    // Going live for the first time (out of the queue / a rejection) starts
    // its clock now, so an approved reel lands at the top of the feed.
    if (input.status === 'published' && !['published', 'hidden'].includes(before.status)) {
      data.publishedAt = new Date();
    }
    // A reason only means something on a rejection.
    if (input.status !== 'rejected') data.rejectionReason = null;
  }
  if (input.rejectionReason !== undefined && (input.status || before.status) === 'rejected') {
    data.rejectionReason = input.rejectionReason || null;
  }

  let tagsChanged = false;
  if (input.tags !== undefined) {
    const next = cleanTags(input.tags);
    const prev = before.tags.map((t) => t.tag);
    tagsChanged = next.length !== prev.length || next.some((t, i) => t !== prev[i]);
    if (tagsChanged) changed.push('tags');
    input.tags = next;
  }

  const reel = await prisma.$transaction(async (tx) => {
    if (tagsChanged) {
      await tx.reelTag.deleteMany({ where: { reelId: id } });
      if (input.tags.length) await tx.reelTag.createMany({ data: input.tags.map((tag) => ({ reelId: id, tag })) });
    }
    return tx.reel.update({ where: { id }, data, select: REEL_SELECT });
  });
  return { before: shape(before), reel: shape(reel), changed };
}

async function deleteReel(id) {
  const before = await prisma.reel.findUnique({ where: { id }, select: REEL_SELECT });
  if (!before) throw new NotFound('Reel not found');
  await prisma.reel.delete({ where: { id } });
  return shape(before);
}

module.exports = { listReels, createReel, updateReel, deleteReel };
