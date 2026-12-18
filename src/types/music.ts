export interface Track {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  albumId: string;
  albumTitle: string;
  albumArtistName: string;
  trackNumber: number;
  duration: number; // seconds
  year?: string;
  genre?: string;
  bitrate?: number; // kbps
  filePath: string;
  fileSize?: number;
  coverUrl?: string;
  coverCropBorder?: boolean;
  /** Real local File object when loaded from user's PC */
  file?: File;
  /** Demo synth profile when using built-in preview tracks */
  demoSynth?: DemoSynthProfile;
}

export interface DemoSynthProfile {
  style: 'jazz' | 'rock' | 'ambient' | 'acoustic' | 'synth' | 'bossa';
  bpm: number;
  rootMidi: number;
  seed: number;
}

export interface Album {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  year?: string;
  genre?: string;
  coverUrl?: string;
  coverCropBorder?: boolean;
  tracks: Track[];
  totalDuration: number;
}

export interface Artist {
  id: string;
  name: string;
  albums: Album[];
  trackCount: number;
  coverUrl?: string;
  coverCropBorder?: boolean;
}

export interface LibraryData {
  source: 'demo' | 'local';
  folderName?: string;
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
}

export interface ScanProgress {
  active: boolean;
  totalFiles: number;
  processedFiles: number;
  currentFile: string;
  foundTracks: number;
}

export type NavSection = 'albums' | 'artists' | 'tracks' | 'favorites' | 'laravel';

export type ViewState =
  | { section: 'albums' }
  | { section: 'album-detail'; albumId: string }
  | { section: 'artists' }
  | { section: 'artist-detail'; artistId: string }
  | { section: 'tracks' }
  | { section: 'favorites' }
  | { section: 'laravel' };

export type RepeatMode = 'off' | 'all' | 'one';

export type AlbumSortKey = 'title' | 'artist' | 'year' | 'tracks';
