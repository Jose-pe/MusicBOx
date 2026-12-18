import { Album, Artist, LibraryData, ScanProgress, Track } from '../types/music';

interface ParsedID3 {
  title?: string;
  artist?: string;
  albumArtist?: string;
  album?: string;
  year?: string;
  trackNumber?: number;
  genre?: string;
  coverUrl?: string;
  bitrate?: number;
}

const COVER_FILENAMES = new Set([
  'cover.jpg',
  'cover.jpeg',
  'cover.png',
  'cover.webp',
  'folder.jpg',
  'folder.jpeg',
  'folder.png',
  'front.jpg',
  'front.jpeg',
  'front.png',
  'album.jpg',
  'artwork.jpg',
]);

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'desconocido';
}

function readSyncSafeInt(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function readUint24(view: DataView, offset: number): number {
  return (
    (view.getUint8(offset) << 16) |
    (view.getUint8(offset + 1) << 8) |
    view.getUint8(offset + 2)
  );
}

function decodeTextBytes(bytes: Uint8Array, encoding: number): string {
  if (bytes.length === 0) return '';
  try {
    if (encoding === 0) {
      // ISO-8859-1
      return new TextDecoder('iso-8859-1').decode(bytes).replace(/\0+$/g, '').trim();
    }
    if (encoding === 1) {
      // UTF-16 with BOM
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2)).replace(/\0+$/g, '').trim();
      }
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2)).replace(/\0+$/g, '').trim();
      }
      return new TextDecoder('utf-16le').decode(bytes).replace(/\0+$/g, '').trim();
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(bytes).replace(/\0+$/g, '').trim();
    }
    // UTF-8 (encoding === 3)
    return new TextDecoder('utf-8').decode(bytes).replace(/\0+$/g, '').trim();
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/\0+$/g, '').trim();
  }
}

function findTerminator(bytes: Uint8Array, start: number, encoding: number): number {
  const isUtf16 = encoding === 1 || encoding === 2;
  if (isUtf16) {
    for (let i = start; i + 1 < bytes.length; i += 2) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
    }
    return bytes.length;
  }
  for (let i = start; i < bytes.length; i++) {
    if (bytes[i] === 0) return i;
  }
  return bytes.length;
}

function removeUnsynchronisation(data: Uint8Array): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < data.length; i++) {
    out.push(data[i]);
    if (data[i] === 0xff && i + 1 < data.length && data[i + 1] === 0x00) {
      i++; // skip inserted 0x00
    }
  }
  return new Uint8Array(out);
}

function parseApicFrame(payload: Uint8Array, versionMajor: number): string | undefined {
  if (payload.length < 10) return undefined;
  const encoding = payload[0];

  let mime = 'image/jpeg';
  let cursor = 1;

  if (versionMajor === 2) {
    // ID3v2.2 PIC frame: encoding(1) + format(3) + picType(1) + desc + data
    const fmt = String.fromCharCode(payload[1], payload[2], payload[3]).toUpperCase();
    mime = fmt === 'PNG' ? 'image/png' : 'image/jpeg';
    cursor = 4;
  } else {
    // ID3v2.3 / 2.4 APIC: encoding(1) + mime(null-terminated) + picType(1) + desc(null-terminated) + data
    const mimeEnd = findTerminator(payload, cursor, 0);
    const rawMime = decodeTextBytes(payload.subarray(cursor, mimeEnd), 0).toLowerCase();
    if (rawMime.includes('png')) mime = 'image/png';
    else if (rawMime.includes('webp')) mime = 'image/webp';
    else if (rawMime.includes('gif')) mime = 'image/gif';
    else mime = 'image/jpeg';
    cursor = mimeEnd + 1;
  }

  if (cursor >= payload.length) return undefined;
  cursor += 1; // picture type byte

  const descEnd = findTerminator(payload, cursor, encoding);
  const termLen = encoding === 1 || encoding === 2 ? 2 : 1;
  const imgStart = descEnd + termLen;

  if (imgStart >= payload.length - 8) return undefined;
  const imgBytes = payload.subarray(imgStart);
  const blob = new Blob([imgBytes.slice()], { type: mime });
  return URL.createObjectURL(blob);
}

function parseID3v2(buffer: ArrayBuffer): ParsedID3 {
  const view = new DataView(buffer);
  const result: ParsedID3 = {};

  if (buffer.byteLength < 10) return result;
  if (
    view.getUint8(0) !== 0x49 || // I
    view.getUint8(1) !== 0x44 || // D
    view.getUint8(2) !== 0x33    // 3
  ) {
    return result;
  }

  const versionMajor = view.getUint8(3);
  const flags = view.getUint8(5);
  const tagSize = readSyncSafeInt(view, 6);
  const tagEnd = Math.min(10 + tagSize, buffer.byteLength);
  const globalUnsync = (flags & 0x80) !== 0;

  let offset = 10;

  // Extended header skip (v2.3 / v2.4)
  if ((flags & 0x40) !== 0 && offset + 4 <= tagEnd) {
    const extSize =
      versionMajor === 4
        ? readSyncSafeInt(view, offset)
        : view.getUint32(offset);
    offset += versionMajor === 4 ? extSize : extSize + 4;
  }

  while (offset + (versionMajor === 2 ? 6 : 10) <= tagEnd) {
    let frameId = '';
    let frameSize = 0;
    let frameFlags = 0;

    if (versionMajor === 2) {
      frameId = String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2)
      );
      frameSize = readUint24(view, offset + 3);
      offset += 6;
    } else {
      frameId = String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3)
      );
      frameSize =
        versionMajor === 4
          ? readSyncSafeInt(view, offset + 4)
          : view.getUint32(offset + 4);
      frameFlags = view.getUint16(offset + 8);
      offset += 10;
    }

    if (!/^[A-Z0-9]{3,4}$/.test(frameId) || frameSize <= 0) {
      break;
    }

    const frameEnd = Math.min(offset + frameSize, tagEnd);
    let payload: Uint8Array = new Uint8Array(buffer.slice(offset, frameEnd));
    offset = frameEnd;

    // Handle v2.4 per-frame unsync or data length indicator
    if (versionMajor === 4) {
      const hasDataLen = (frameFlags & 0x0001) !== 0;
      const frameUnsync = (frameFlags & 0x0002) !== 0;
      if (hasDataLen && payload.length > 4) {
        payload = payload.subarray(4);
      }
      if (frameUnsync || globalUnsync) {
        payload = removeUnsynchronisation(payload);
      }
    } else if (globalUnsync) {
      payload = removeUnsynchronisation(payload);
    }

    if (frameId === 'APIC' || frameId === 'PIC') {
      if (!result.coverUrl) {
        result.coverUrl = parseApicFrame(payload, versionMajor);
      }
      continue;
    }

    if (frameId.startsWith('T') && payload.length > 1) {
      const encoding = payload[0];
      const text = decodeTextBytes(payload.subarray(1), encoding);
      if (!text) continue;

      switch (frameId) {
        case 'TIT2':
        case 'TT2':
          result.title = text;
          break;
        case 'TPE1':
        case 'TP1':
          result.artist = text;
          break;
        case 'TPE2':
        case 'TP2':
          result.albumArtist = text;
          break;
        case 'TALB':
        case 'TAL':
          result.album = text;
          break;
        case 'TYER':
        case 'TDRC':
        case 'TYE':
          result.year = text.slice(0, 4);
          break;
        case 'TRCK':
        case 'TRK': {
          const parsed = parseInt(text.split('/')[0], 10);
          if (!Number.isNaN(parsed)) result.trackNumber = parsed;
          break;
        }
        case 'TCON':
        case 'TCO':
          result.genre = text.replace(/^\(\d+\)\s*/, '').trim() || undefined;
          break;
      }
    }
  }

  return result;
}

function parseID3v1(buffer: ArrayBuffer): ParsedID3 {
  const result: ParsedID3 = {};
  if (buffer.byteLength < 128) return result;
  const tail = new Uint8Array(buffer, buffer.byteLength - 128, 128);
  if (tail[0] !== 0x54 || tail[1] !== 0x41 || tail[2] !== 0x47) {
    return result;
  }

  const decoder = new TextDecoder('iso-8859-1');
  const readStr = (start: number, len: number) =>
    decoder.decode(tail.subarray(start, start + len)).replace(/\0+$/g, '').trim();

  result.title = readStr(3, 30) || undefined;
  result.artist = readStr(33, 30) || undefined;
  result.album = readStr(63, 30) || undefined;
  result.year = readStr(93, 4) || undefined;

  // ID3v1.1 track number
  if (tail[125] === 0 && tail[126] !== 0) {
    result.trackNumber = tail[126];
  }
  return result;
}

async function readFileTags(file: File): Promise<ParsedID3> {
  // First peek the 10-byte header to know exact ID3v2 tag length
  const headSlice = await file.slice(0, Math.min(10, file.size)).arrayBuffer();
  const headView = new DataView(headSlice);
  let tags: ParsedID3 = {};

  if (
    headSlice.byteLength >= 10 &&
    headView.getUint8(0) === 0x49 &&
    headView.getUint8(1) === 0x44 &&
    headView.getUint8(2) === 0x33
  ) {
    const tagSize = readSyncSafeInt(headView, 6);
    // Cap header read to 8MB to protect browser memory against malformed frames
    const readLength = Math.min(10 + tagSize, file.size, 8 * 1024 * 1024);
    const tagBuffer = await file.slice(0, readLength).arrayBuffer();
    tags = parseID3v2(tagBuffer);
  }

  // Fallback to ID3v1 if core fields missing
  if (!tags.title || !tags.artist || !tags.album) {
    if (file.size >= 128) {
      const tailBuffer = await file.slice(file.size - 128, file.size).arrayBuffer();
      const v1 = parseID3v1(tailBuffer);
      tags = {
        ...v1,
        ...tags,
      };
    }
  }

  return tags;
}

function probeAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    let settled = false;

    const finish = (seconds: number) => {
      if (settled) return;
      settled = true;
      audio.src = '';
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0);
    };

    const timeout = window.setTimeout(() => finish(0), 2500);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      finish(0);
    };
    audio.src = url;
  });
}

function cleanFilenameTitle(filename: string): { title: string; trackNumber: number } {
  const withoutExt = filename.replace(/\.mp3$/i, '').trim();
  const match = withoutExt.match(/^(\d{1,2})\s*[-._)]\s*(.+)$/);
  if (match) {
    return {
      trackNumber: parseInt(match[1], 10),
      title: match[2].trim(),
    };
  }
  return { title: withoutExt, trackNumber: 0 };
}

export function buildLibraryIndex(
  tracks: Track[],
  source: 'demo' | 'local',
  folderName?: string
): LibraryData {
  const albumMap = new Map<string, Album>();
  const artistMap = new Map<string, Artist>();

  for (const track of tracks) {
    const albumArtistName = track.albumArtistName || track.artistName || 'Artista desconocido';
    const artistId = slugify(albumArtistName);
    const albumKey = `${artistId}__${slugify(track.albumTitle)}`;

    let album = albumMap.get(albumKey);
    if (!album) {
      album = {
        id: albumKey,
        title: track.albumTitle,
        artistId,
        artistName: albumArtistName,
        year: track.year,
        genre: track.genre,
        coverUrl: track.coverUrl,
        coverCropBorder: track.coverCropBorder,
        tracks: [],
        totalDuration: 0,
      };
      albumMap.set(albumKey, album);
    }

    if (!album.coverUrl && track.coverUrl) {
      album.coverUrl = track.coverUrl;
    }
    if (!album.year && track.year) {
      album.year = track.year;
    }
    if (!album.genre && track.genre) {
      album.genre = track.genre;
    }

    const enrichedTrack: Track = {
      ...track,
      artistId,
      albumId: album.id,
      coverUrl: track.coverUrl || album.coverUrl,
      coverCropBorder: track.coverCropBorder ?? album.coverCropBorder,
    };

    album.tracks.push(enrichedTrack);
    album.totalDuration += enrichedTrack.duration;
  }

  // Sort tracks inside each album and ensure album cover propagates to all tracks
  const albums = Array.from(albumMap.values()).map((album) => {
    album.tracks.sort((a, b) => {
      if (a.trackNumber && b.trackNumber && a.trackNumber !== b.trackNumber) {
        return a.trackNumber - b.trackNumber;
      }
      return a.title.localeCompare(b.title, 'es');
    });
    for (const t of album.tracks) {
      if (!t.coverUrl && album.coverUrl) {
        t.coverUrl = album.coverUrl;
      }
    }
    return album;
  });

  albums.sort((a, b) => a.title.localeCompare(b.title, 'es'));

  for (const album of albums) {
    let artist = artistMap.get(album.artistId);
    if (!artist) {
      artist = {
        id: album.artistId,
        name: album.artistName,
        albums: [],
        trackCount: 0,
        coverUrl: album.coverUrl,
        coverCropBorder: album.coverCropBorder,
      };
      artistMap.set(album.artistId, artist);
    }
    artist.albums.push(album);
    artist.trackCount += album.tracks.length;
    if (!artist.coverUrl && album.coverUrl) {
      artist.coverUrl = album.coverUrl;
      artist.coverCropBorder = album.coverCropBorder;
    }
  }

  const artists = Array.from(artistMap.values()).map((artist) => {
    artist.albums.sort((a, b) => {
      const ya = parseInt(a.year || '0', 10);
      const yb = parseInt(b.year || '0', 10);
      if (ya !== yb) return yb - ya;
      return a.title.localeCompare(b.title, 'es');
    });
    return artist;
  });

  artists.sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const allTracks = albums.flatMap((a) => a.tracks);

  return {
    source,
    folderName,
    artists,
    albums,
    tracks: allTracks,
  };
}

export async function scanLocalFiles(
  fileList: FileList | File[],
  onProgress?: (progress: ScanProgress) => void
): Promise<LibraryData> {
  const files = Array.from(fileList);
  const mp3Files: File[] = [];
  const folderCovers = new Map<string, string>();

  let rootFolderName = 'Carpeta local';

  for (const file of files) {
    const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const parts = relPath.split('/').filter(Boolean);
    if (parts.length > 1 && rootFolderName === 'Carpeta local') {
      rootFolderName = parts[0];
    }

    const lowerName = file.name.toLowerCase();
    const dirPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '';

    if (lowerName.endsWith('.mp3') || file.type === 'audio/mpeg') {
      mp3Files.push(file);
    } else if (COVER_FILENAMES.has(lowerName) && !folderCovers.has(dirPath)) {
      folderCovers.set(dirPath, URL.createObjectURL(file));
    }
  }

  const tracks: Track[] = [];
  const total = mp3Files.length;

  for (let i = 0; i < total; i++) {
    const file = mp3Files[i];
    const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const parts = relPath.split('/').filter(Boolean);
    const dirPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '';

    onProgress?.({
      active: true,
      totalFiles: total,
      processedFiles: i + 1,
      currentFile: file.name,
      foundTracks: tracks.length,
    });

    const [tags, duration] = await Promise.all([
      readFileTags(file),
      probeAudioDuration(file),
    ]);

    const fileFallback = cleanFilenameTitle(file.name);
    // Folder heuristic: Artist / Album / Track.mp3
    const folderAlbumFallback = parts.length >= 2 ? parts[parts.length - 2] : 'Álbum desconocido';
    const folderArtistFallback = parts.length >= 3 ? parts[parts.length - 3] : 'Artista desconocido';

    const artistName = tags.artist || tags.albumArtist || folderArtistFallback;
    const albumArtistName = tags.albumArtist || artistName;
    const albumTitle = tags.album || folderAlbumFallback;
    const title = tags.title || fileFallback.title;
    const trackNumber = tags.trackNumber || fileFallback.trackNumber;
    const coverUrl = tags.coverUrl || folderCovers.get(dirPath);

    // Estimate bitrate if duration is known
    const bitrate =
      duration > 0 ? Math.min(320, Math.max(64, Math.round((file.size * 8) / duration / 1000))) : 192;

    tracks.push({
      id: `local-${i}-${slugify(relPath)}`,
      title,
      artistId: slugify(albumArtistName),
      artistName,
      albumId: `${slugify(albumArtistName)}__${slugify(albumTitle)}`,
      albumTitle,
      albumArtistName,
      trackNumber,
      duration,
      year: tags.year,
      genre: tags.genre,
      bitrate,
      filePath: relPath,
      fileSize: file.size,
      coverUrl,
      file,
    });
  }

  onProgress?.({
    active: false,
    totalFiles: total,
    processedFiles: total,
    currentFile: '',
    foundTracks: tracks.length,
  });

  return buildLibraryIndex(tracks, 'local', rootFolderName);
}

export function formatDuration(seconds: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatTotalDuration(seconds: number): string {
  if (!seconds) return '0 min';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.max(1, Math.round((seconds % 3600) / 60));
  if (hrs > 0) {
    return `${hrs} h ${mins} min`;
  }
  return `${mins} min`;
}
