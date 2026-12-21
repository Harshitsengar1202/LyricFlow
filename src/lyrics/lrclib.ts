export type TrackMetadata = {
  title: string;
  artist: string;
  album?: string;
  duration?: number;
};

export type LyricLine = {
  time: number;
  text: string;
};

export type TrackLyrics = {
  trackName: string;
  artistName: string;
  synced: boolean;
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

function toTrackLyrics(record: LrclibRecord, fallback: TrackMetadata): TrackLyrics | null {
  if (record.instrumental) return null;
  const syncedLines = record.syncedLyrics ? parseLrc(record.syncedLyrics) : [];
  if (syncedLines.length) {
    return {
      trackName: record.trackName || fallback.title,
      artistName: record.artistName || fallback.artist,
      synced: true,
      lines: syncedLines,
    };
  }

  const plainLines = record.plainLyrics ? parsePlainLyrics(record.plainLyrics, record.duration || fallback.duration) : [];
  if (!plainLines.length) return null;
  return {
    trackName: record.trackName || fallback.title,
    artistName: record.artistName || fallback.artist,
    synced: false,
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
  return titleMatches && artistMatches;
}

export async function fetchTrackLyrics(track: TrackMetadata, signal?: AbortSignal): Promise<TrackLyrics | null> {
  if (!track.title.trim() || !track.artist.trim()) return null;
  const params = new URLSearchParams({ track_name: track.title, artist_name: track.artist });
  if (track.album?.trim()) params.set('album_name', track.album);
  if (track.duration && track.duration > 0) params.set('duration', String(Math.round(track.duration)));
  try {
    const exact = await requestJson<LrclibRecord>(API + '/get?' + params.toString(), signal);
    // Validate even /get: never trust a fuzzy API match blindly.
    if (isMatchingRecord(exact, track)) return toTrackLyrics(exact, track);
  } catch (error) {
    if (signal?.aborted) throw error;
    if (!(error instanceof Error) || error.message !== 'Lyrics not found.') throw error;
  }
  const searchParams = new URLSearchParams({ track_name: track.title, artist_name: track.artist });
  const results = await requestJson<LrclibRecord[]>(API + '/search?' + searchParams.toString(), signal);
  // Ignore common version suffixes, but still require the same artist and base title.
  const best = results.find(item => isMatchingRecord(item, track));
  return best ? toTrackLyrics(best, track) : null;
}