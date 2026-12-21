import { parse as parseYaml } from 'yaml';
export type TrackMetadata = {
  title: string;
  artist: string;
  album?: string;
  duration?: number;
};

export type LyricWord = { word: string; time: number };

export type LyricLine = {
  time: number;
  text: string;
  words?: LyricWord[];
};

export type TrackLyrics = {
  trackName: string;
  artistName: string;
  synced: boolean;
  wordSynced: boolean;
  lines: LyricLine[];
};

type LrclibRecord = {
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  instrumental?: boolean;
  hasWordSync?: boolean;
  lyricsfile?: string | null;
};

const API = 'https://lrclib.net/api';
const CLIENT_HEADER = 'LyricFlow/0.3 (https://github.com/Harshitsengar1202/LyricFlow)';

function parseLrc(source: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const timestampPattern = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (const rawLine of source.split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(timestampPattern)];
    if (!matches.length) continue;

    const text = rawLine.replace(timestampPattern, '').trim();
    for (const match of matches) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
      const time = minutes * 60 + seconds + fraction;
      if (Number.isFinite(time)) lines.push({ time, text });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

function parsePlainLyrics(source: string, duration?: number): LyricLine[] {
  const textLines = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!textLines.length) return [];
  const totalDuration = duration && duration > 0 ? duration : textLines.length * 4;
  return textLines.map((text, index) => ({
    time: (index / Math.max(1, textLines.length)) * totalDuration,
    text,
  }));
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    signal,
    headers: { 'X-User-Agent': CLIENT_HEADER },
  });

  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After');
    throw new Error(`Lyrics service rate limited the request. Retry after ${retryAfter ?? 'a short wait'} seconds.`);
  }
  if (!response.ok) throw new Error(response.status === 404 ? 'Lyrics not found.' : `Lyrics service returned HTTP ${response.status}.`);
  return response.json() as Promise<T>;
}

type LyricsfileWord = { text?: unknown; start_ms?: unknown };
type LyricsfileLine = { text?: unknown; start_ms?: unknown; words?: LyricsfileWord[] };
type LyricsfileDocument = { version?: unknown; metadata?: { offset_ms?: unknown }; lines?: LyricsfileLine[] };

function parseWordSyncedLyrics(source: string): LyricLine[] {
  try {
    const document = parseYaml(source) as LyricsfileDocument;
    if (document?.version !== '1.0' || !Array.isArray(document.lines)) return [];
    const lines: LyricLine[] = [];
    const offsetMs = typeof document.metadata?.offset_ms === 'number' ? document.metadata.offset_ms : 0;
    for (const line of document.lines) {
      if (typeof line.text !== 'string' || typeof line.start_ms !== 'number') continue;
      const words = Array.isArray(line.words)
        ? line.words
            .filter((word): word is LyricsfileWord => typeof word?.text === 'string' && typeof word.start_ms === 'number')
            .map(word => ({ word: (word.text as string).trim(), time: ((word.start_ms as number) + offsetMs) / 1000 }))
            .filter(word => word.word.length > 0)
            .sort((a, b) => a.time - b.time)
        : [];
      lines.push({
        time: (line.start_ms + offsetMs) / 1000,
        text: line.text,
        ...(words.length ? { words } : {}),
      });
    }
    return lines.sort((a, b) => a.time - b.time);
  } catch {
    return [];
  }
}

function toTrackLyrics(record: LrclibRecord, fallback: TrackMetadata): TrackLyrics | null {
  if (record.instrumental) return null;
  const wordSyncedLines = record.lyricsfile ? parseWordSyncedLyrics(record.lyricsfile) : [];
  if (wordSyncedLines.some(line => line.words?.length)) {
    return {
      trackName: record.trackName || fallback.title,
      artistName: record.artistName || fallback.artist,
      synced: true,
      wordSynced: true,
      lines: wordSyncedLines,
    };
  }
  const syncedLines = record.syncedLyrics ? parseLrc(record.syncedLyrics) : [];
  if (syncedLines.length) {
    return {
      trackName: record.trackName || fallback.title,
      artistName: record.artistName || fallback.artist,
      synced: true,
      wordSynced: false,
      lines: syncedLines,
    };
  }

  const plainLines = record.plainLyrics ? parsePlainLyrics(record.plainLyrics, record.duration || fallback.duration) : [];
  if (!plainLines.length) return null;
  return {
    trackName: record.trackName || fallback.title,
    artistName: record.artistName || fallback.artist,
    synced: false,
    wordSynced: false,
    lines: plainLines,
  };
}

function normalizeTitle(value: string): string {
  return value.toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(acoustic|live|remaster(?:ed)?|radio edit|explicit|clean version|official audio|official video)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeArtist(value: string): string {
  return value.toLowerCase().replace(/\b(and|feat(?:uring)?|ft)\b|&/g, ' ').replace(/[^a-z0-9]/g, '');
}

function isMatchingRecord(record: LrclibRecord, track: TrackMetadata): boolean {
  const recordTitle = normalizeTitle(record.trackName || '');
  const requestedTitle = normalizeTitle(track.title);
  const recordArtist = normalizeArtist(record.artistName || '');
  const requestedArtist = normalizeArtist(track.artist);
  if (!recordTitle || !requestedTitle || !recordArtist || !requestedArtist) return false;
  const titleMatches = recordTitle === requestedTitle;
  const artistMatches = recordArtist === requestedArtist || recordArtist.includes(requestedArtist) || requestedArtist.includes(recordArtist);
  if (!titleMatches || !artistMatches) return false;

  // If both durations are known, reject a different edit/remix rather than
  // accepting its lyric timestamps for the currently playing recording.
  if (track.duration && track.duration > 0 && record.duration && record.duration > 0) {
    if (Math.abs(record.duration - track.duration) > 12) return false;
  }
  return true;
}

function scoreRecord(record: LrclibRecord, track: TrackMetadata): number {
  let score = 0;
  const album = normalizeTitle(track.album || '');
  const recordAlbum = normalizeTitle(record.albumName || '');
  if (album && recordAlbum && album === recordAlbum) score += 100;

  if (track.duration && track.duration > 0 && record.duration && record.duration > 0) {
    score += Math.max(0, 50 - Math.abs(record.duration - track.duration) * 4);
  }

  // Prefer synced lyrics over plain text when both recordings are otherwise comparable.
  if (record.hasWordSync) score += 1000;
  if (record.syncedLyrics) score += 10;
  return score;
}

export async function fetchTrackLyrics(track: TrackMetadata, signal?: AbortSignal): Promise<TrackLyrics | null> {
  if (!track.title.trim() || !track.artist.trim()) return null;
  const params = new URLSearchParams({ track_name: track.title, artist_name: track.artist });
  if (track.album?.trim()) params.set('album_name', track.album);
  if (track.duration && track.duration > 0) params.set('duration', String(Math.round(track.duration)));
  let exactMatch: TrackLyrics | null = null;
  try {
    const exact = await requestJson<LrclibRecord>(API + '/get?' + params.toString(), signal);
    // Validate even /get: never trust a fuzzy API match blindly.
    if (isMatchingRecord(exact, track)) {
      exactMatch = toTrackLyrics(exact, track);
      if (exactMatch?.wordSynced) return exactMatch;
    }
  } catch (error) {
    if (signal?.aborted) throw error;
    if (!(error instanceof Error) || error.message !== 'Lyrics not found.') throw error;
  }

  const searchParams = new URLSearchParams({ track_name: track.title, artist_name: track.artist });
  try {
    const results = await requestJson<LrclibRecord[]>(API + '/search?' + searchParams.toString(), signal);
    // Prefer genuine word-sync data across matching recordings. Album and duration
    // scoring keeps alternate edits from winning just because they have word timings.
    const candidates = results
      .filter(item => isMatchingRecord(item, track))
      .sort((a, b) => scoreRecord(b, track) - scoreRecord(a, track));
    const wordSynced = candidates.find(item => item.hasWordSync && item.lyricsfile);
    if (wordSynced) return toTrackLyrics(wordSynced, track);
    const best = candidates[0];
    return best ? toTrackLyrics(best, track) : exactMatch;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (exactMatch) return exactMatch;
    throw error;
  }
}