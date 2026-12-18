import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  FolderOpen,
  Menu,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { AlbumDetailView } from './components/AlbumDetailView';
import { AlbumsView } from './components/AlbumsView';
import { ArtistDetailView } from './components/ArtistDetailView';
import { ArtistsView } from './components/ArtistsView';
import { LaravelExportView } from './components/LaravelExportView';
import { PlayerBar } from './components/PlayerBar';
import { Sidebar } from './components/Sidebar';
import { TracksView } from './components/TracksView';
import { DEMO_LIBRARY } from './data/demoLibrary';
import { getDemoTrackUrl } from './lib/demoAudio';
import { scanLocalFiles } from './lib/id3Parser';
import {
  Album,
  LibraryData,
  NavSection,
  RepeatMode,
  ScanProgress,
  Track,
  ViewState,
} from './types/music';

const FAVORITES_STORAGE_KEY = 'fonoteca_favorites_v1';
const VOLUME_STORAGE_KEY = 'fonoteca_volume_v1';

function loadSavedFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set(['demo-nv-1', 'demo-ce-1', 'demo-bo-1']);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function loadSavedVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    const num = raw ? parseFloat(raw) : 0.8;
    return Number.isFinite(num) && num >= 0 && num <= 1 ? num : 0.8;
  } catch {
    return 0.8;
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function App() {
  const [library, setLibrary] = useState<LibraryData>(DEMO_LIBRARY);
  const [view, setView] = useState<ViewState>({ section: 'albums' });
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Local folder scanning & drag-drop state
  const [scanProgress, setScanProgress] = useState<ScanProgress>({
    active: false,
    totalFiles: 0,
    processedFiles: 0,
    currentFile: '',
    foundTracks: 0,
  });
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Favorites persisted in localStorage
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(loadSavedFavorites);

  // Audio player state
  const [queue, setQueue] = useState<Track[]>(() => DEMO_LIBRARY.albums[0]?.tracks || []);
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState<number>(loadSavedVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [queueOpen, setQueueOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const shouldAutoPlayRef = useRef(false);

  const currentTrack: Track | null =
    queueIndex >= 0 && queueIndex < queue.length ? queue[queueIndex] : null;

  // Persist favorites & volume
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(favoriteIds)));
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // ignore
    }
  }, [volume]);

  // Sync audio volume & mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // Load track source into HTMLAudioElement when currentTrack changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }

    if (!currentTrack) {
      audio.pause();
      audio.removeAttribute('src');
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      return;
    }

    let src = '';
    if (currentTrack.file) {
      src = URL.createObjectURL(currentTrack.file);
      activeObjectUrlRef.current = src;
    } else if (currentTrack.demoSynth) {
      src = getDemoTrackUrl(currentTrack.id, currentTrack.demoSynth);
    }

    if (!src) return;

    audio.src = src;
    setCurrentTime(0);
    setDuration(currentTrack.duration || 0);

    if (shouldAutoPlayRef.current) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [currentTrack]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
  }, []);

  const handlePlayTrackList = useCallback(
    (tracks: Track[], startIndex: number, useShuffle = false) => {
      if (tracks.length === 0) return;
      shouldAutoPlayRef.current = true;

      if (useShuffle) {
        setShuffle(true);
        const shuffled = shuffleArray(tracks);
        setQueue(shuffled);
        setQueueIndex(0);
      } else {
        setQueue(tracks);
        setQueueIndex(Math.max(0, Math.min(startIndex, tracks.length - 1)));
      }
    },
    []
  );

  const handlePlayAlbum = useCallback(
    (album: Album) => {
      handlePlayTrackList(album.tracks, 0, false);
    },
    [handlePlayTrackList]
  );

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (audio.paused) {
      shouldAutoPlayRef.current = true;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      shouldAutoPlayRef.current = false;
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentTrack]);

  const handleNext = useCallback(() => {
    if (queue.length === 0) return;
    shouldAutoPlayRef.current = true;

    if (shuffle && queue.length > 1) {
      let nextIdx = queueIndex;
      while (nextIdx === queueIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setQueueIndex(nextIdx);
      return;
    }

    if (queueIndex + 1 < queue.length) {
      setQueueIndex(queueIndex + 1);
    } else if (repeat === 'all') {
      setQueueIndex(0);
    } else {
      shouldAutoPlayRef.current = false;
      setIsPlaying(false);
    }
  }, [queue.length, queueIndex, repeat, shuffle]);

  const handlePrev = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || queue.length === 0) return;
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    shouldAutoPlayRef.current = true;
    if (queueIndex > 0) {
      setQueueIndex(queueIndex - 1);
    } else if (repeat === 'all') {
      setQueueIndex(queue.length - 1);
    } else {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
  }, [queue.length, queueIndex, repeat]);

  const handleSeek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const handleTrackEnded = useCallback(() => {
    const audio = audioRef.current;
    if (repeat === 'one' && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    handleNext();
  }, [repeat, handleNext]);

  const handleToggleFavorite = useCallback((trackId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  }, []);

  // Spacebar shortcut to toggle play/pause outside text inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && currentTrack) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTrack, handleTogglePlay]);

  // Process local files from picker or drag-and-drop
  const ingestLocalFiles = useCallback(async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setScanNotice(null);
    const scanned = await scanLocalFiles(files, setScanProgress);

    if (scanned.tracks.length === 0) {
      setScanNotice(
        'No se encontraron archivos MP3 en la selección. Asegúrate de elegir una carpeta con discos en formato .mp3.'
      );
      return;
    }

    setLibrary(scanned);
    setView({ section: 'albums' });
    setSearchQuery('');
    shouldAutoPlayRef.current = false;
    setQueue(scanned.albums[0]?.tracks || scanned.tracks);
    setQueueIndex(0);
    setIsPlaying(false);
    setScanNotice(
      `Se indexaron ${scanned.tracks.length} canciones en ${scanned.albums.length} álbumes y ${scanned.artists.length} artistas desde "${scanned.folderName}".`
    );
  }, []);

  const handleFolderInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      ingestLocalFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleOpenFolderPicker = () => {
    folderInputRef.current?.click();
  };

  const handleResetToDemo = () => {
    setLibrary(DEMO_LIBRARY);
    setView({ section: 'albums' });
    setSearchQuery('');
    setScanNotice(null);
    shouldAutoPlayRef.current = false;
    setQueue(DEMO_LIBRARY.albums[0]?.tracks || []);
    setQueueIndex(0);
    setIsPlaying(false);
  };

  // Drag & drop support for local MP3 files
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      ingestLocalFiles(e.dataTransfer.files);
    }
  };

  // Filtered views based on search query
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredAlbums = useMemo(() => {
    if (!normalizedQuery) return library.albums;
    return library.albums.filter(
      (album) =>
        album.title.toLowerCase().includes(normalizedQuery) ||
        album.artistName.toLowerCase().includes(normalizedQuery) ||
        album.tracks.some(
          (t) =>
            t.title.toLowerCase().includes(normalizedQuery) ||
            t.artistName.toLowerCase().includes(normalizedQuery)
        )
    );
  }, [library.albums, normalizedQuery]);

  const filteredArtists = useMemo(() => {
    if (!normalizedQuery) return library.artists;
    return library.artists.filter(
      (artist) =>
        artist.name.toLowerCase().includes(normalizedQuery) ||
        artist.albums.some((a) => a.title.toLowerCase().includes(normalizedQuery))
    );
  }, [library.artists, normalizedQuery]);

  const filteredTracks = useMemo(() => {
    if (!normalizedQuery) return library.tracks;
    return library.tracks.filter(
      (track) =>
        track.title.toLowerCase().includes(normalizedQuery) ||
        track.artistName.toLowerCase().includes(normalizedQuery) ||
        track.albumTitle.toLowerCase().includes(normalizedQuery)
    );
  }, [library.tracks, normalizedQuery]);

  const favoriteTracks = useMemo(() => {
    return filteredTracks.filter((t) => favoriteIds.has(t.id));
  }, [filteredTracks, favoriteIds]);

  const totalFavoritesInLibrary = useMemo(() => {
    return library.tracks.filter((t) => favoriteIds.has(t.id)).length;
  }, [library.tracks, favoriteIds]);

  // Determine active sidebar section & contextual breadcrumbs
  const activeSection: NavSection =
    view.section === 'album-detail'
      ? 'albums'
      : view.section === 'artist-detail'
        ? 'artists'
        : view.section;

  const activeAlbum =
    view.section === 'album-detail'
      ? library.albums.find((a) => a.id === view.albumId) || null
      : null;

  const activeArtist =
    view.section === 'artist-detail'
      ? library.artists.find((a) => a.id === view.artistId) || null
      : null;

  const navigateSection = (section: NavSection) => {
    setView({ section });
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[#0d0d10] text-[#eceae4]"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragging) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      {/* Hidden native directory picker (works reliably across browsers & iframes) */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={handleFolderInputChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Hidden HTML5 Audio Engine */}
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onEnded={handleTrackEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div
          className="fixed inset-0 z-50 bg-[#0d0d10]/85 backdrop-blur-sm flex items-center justify-center p-6"
          onDragLeave={() => setIsDragging(false)}
        >
          <div className="max-w-md w-full rounded-2xl border-2 border-dashed border-[#e5a00d] bg-[#15151a] p-10 text-center space-y-3 pointer-events-none">
            <Upload size={36} className="mx-auto text-[#e5a00d]" />
            <h2 className="font-display text-xl font-semibold text-[#f4f1ea]">
              Suelta tus archivos o carpeta MP3
            </h2>
            <p className="text-sm text-[#9a968c]">
              Se leerán los metadatos ID3 y portadas localmente en tu navegador.
            </p>
          </div>
        </div>
      )}

      {/* Main Workspace: Sidebar + Content Viewport */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          onNavigate={navigateSection}
          library={library}
          favoritesCount={totalFavoritesInLibrary}
          onOpenFolderPicker={handleOpenFolderPicker}
          onResetToDemo={handleResetToDemo}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Top Header Bar: Breadcrumbs + Search + Primary Action */}
          <header className="h-16 shrink-0 px-4 sm:px-8 border-b border-white/[0.07] bg-[#0d0d10]/95 backdrop-blur-sm flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir navegación"
                className="lg:hidden p-2 -ml-2 text-[#9a968c] hover:text-[#f4f1ea] rounded-md cursor-pointer shrink-0"
              >
                <Menu size={20} />
              </button>

              {/* Contextual Breadcrumbs */}
              <nav
                aria-label="Ruta actual"
                className="hidden sm:flex items-center gap-1.5 text-sm text-[#8e8b82] min-w-0"
              >
                <button
                  type="button"
                  onClick={() => navigateSection(activeSection)}
                  className="hover:text-[#f4f1ea] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {activeSection === 'albums' && 'Álbumes'}
                  {activeSection === 'artists' && 'Artistas'}
                  {activeSection === 'tracks' && 'Canciones'}
                  {activeSection === 'favorites' && 'Favoritos'}
                  {activeSection === 'laravel' && 'Proyecto Laravel'}
                </button>
                {activeAlbum && (
                  <>
                    <ChevronRight size={14} className="shrink-0 text-[#5c5952]" />
                    <span className="text-[#f4f1ea] font-medium truncate max-w-[200px]">
                      {activeAlbum.title}
                    </span>
                  </>
                )}
                {activeArtist && (
                  <>
                    <ChevronRight size={14} className="shrink-0 text-[#5c5952]" />
                    <span className="text-[#f4f1ea] font-medium truncate max-w-[200px]">
                      {activeArtist.name}
                    </span>
                  </>
                )}
              </nav>
            </div>

            {/* Search & Primary CTA */}
            <div className="flex items-center gap-3 flex-1 sm:flex-initial justify-end">
              {view.section !== 'laravel' && (
                <div className="relative w-full sm:w-64 md:w-80">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7a71] pointer-events-none"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (
                        view.section === 'album-detail' ||
                        view.section === 'artist-detail'
                      ) {
                        setView({ section: 'albums' });
                      }
                    }}
                    placeholder="Buscar artista, álbum o canción..."
                    aria-label="Buscar en la biblioteca"
                    className="w-full pl-9 pr-8 py-1.5 text-sm rounded-lg bg-[#16161b] border border-white/[0.08] text-[#f4f1ea] placeholder:text-[#737068] focus:outline-none focus:border-[#e5a00d]/70 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Borrar búsqueda"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7e7a71] hover:text-[#f4f1ea] cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenFolderPicker}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderOpen size={15} />
                <span className="hidden md:inline">Cargar carpeta MP3</span>
                <span className="md:hidden">Cargar MP3</span>
              </button>
            </div>
          </header>

          {/* Main Scrollable Viewport */}
          <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-7">
            <div className="max-w-[1440px] mx-auto space-y-6">
              {/* Live Scanning Progress Bar */}
              {scanProgress.active && (
                <div className="rounded-xl bg-[#16161b] border border-[#e5a00d]/30 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-[#f4f1ea] truncate">
                      Leyendo metadatos ID3: {scanProgress.currentFile}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#e5a00d] shrink-0">
                      {scanProgress.processedFiles} / {scanProgress.totalFiles}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full bg-[#e5a00d] transition-all duration-150"
                      style={{
                        width: `${
                          scanProgress.totalFiles > 0
                            ? (scanProgress.processedFiles / scanProgress.totalFiles) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Dismissible Scan Result Notice */}
              {scanNotice && !scanProgress.active && (
                <div className="rounded-xl bg-[#16161b] border border-white/[0.09] px-4 py-3 flex items-center justify-between gap-4 text-sm text-[#d4d0c7]">
                  <span>{scanNotice}</span>
                  <button
                    type="button"
                    onClick={() => setScanNotice(null)}
                    aria-label="Cerrar aviso"
                    className="p-1 text-[#7e7a71] hover:text-[#f4f1ea] cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              {/* Active View */}
              {view.section === 'albums' && (
                <AlbumsView
                  albums={filteredAlbums}
                  source={library.source}
                  searchQuery={searchQuery}
                  onClearSearch={() => setSearchQuery('')}
                  onOpenAlbum={(albumId) =>
                    setView({ section: 'album-detail', albumId })
                  }
                  onOpenArtist={(artistId) =>
                    setView({ section: 'artist-detail', artistId })
                  }
                  onPlayAlbum={handlePlayAlbum}
                  onOpenFolderPicker={handleOpenFolderPicker}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onTogglePlay={handleTogglePlay}
                />
              )}

              {view.section === 'album-detail' && activeAlbum && (
                <AlbumDetailView
                  album={activeAlbum}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  favoriteIds={favoriteIds}
                  onBack={() => setView({ section: 'albums' })}
                  onOpenArtist={(artistId) =>
                    setView({ section: 'artist-detail', artistId })
                  }
                  onPlayTrackList={handlePlayTrackList}
                  onTogglePlay={handleTogglePlay}
                  onToggleFavorite={handleToggleFavorite}
                />
              )}

              {view.section === 'artists' && (
                <ArtistsView
                  artists={filteredArtists}
                  searchQuery={searchQuery}
                  onClearSearch={() => setSearchQuery('')}
                  onOpenArtist={(artistId) =>
                    setView({ section: 'artist-detail', artistId })
                  }
                />
              )}

              {view.section === 'artist-detail' && activeArtist && (
                <ArtistDetailView
                  artist={activeArtist}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  favoriteIds={favoriteIds}
                  onBack={() => setView({ section: 'artists' })}
                  onOpenAlbum={(albumId) =>
                    setView({ section: 'album-detail', albumId })
                  }
                  onPlayAlbum={handlePlayAlbum}
                  onPlayTrackList={handlePlayTrackList}
                  onTogglePlay={handleTogglePlay}
                  onToggleFavorite={handleToggleFavorite}
                />
              )}

              {view.section === 'tracks' && (
                <TracksView
                  mode="all"
                  tracks={filteredTracks}
                  searchQuery={searchQuery}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  favoriteIds={favoriteIds}
                  onClearSearch={() => setSearchQuery('')}
                  onOpenAlbum={(albumId) =>
                    setView({ section: 'album-detail', albumId })
                  }
                  onOpenArtist={(artistId) =>
                    setView({ section: 'artist-detail', artistId })
                  }
                  onPlayTrackList={handlePlayTrackList}
                  onTogglePlay={handleTogglePlay}
                  onToggleFavorite={handleToggleFavorite}
                />
              )}

              {view.section === 'favorites' && (
                <TracksView
                  mode="favorites"
                  tracks={favoriteTracks}
                  searchQuery={searchQuery}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  favoriteIds={favoriteIds}
                  onClearSearch={() => setSearchQuery('')}
                  onOpenAlbum={(albumId) =>
                    setView({ section: 'album-detail', albumId })
                  }
                  onOpenArtist={(artistId) =>
                    setView({ section: 'artist-detail', artistId })
                  }
                  onPlayTrackList={handlePlayTrackList}
                  onTogglePlay={handleTogglePlay}
                  onToggleFavorite={handleToggleFavorite}
                />
              )}

              {view.section === 'laravel' && <LaravelExportView />}
            </div>
          </main>
        </div>
      </div>

      {/* Persistent Audio Player Bar */}
      <PlayerBar
        currentTrack={currentTrack}
        queue={queue}
        queueIndex={queueIndex}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        shuffle={shuffle}
        repeat={repeat}
        isFavorite={currentTrack ? favoriteIds.has(currentTrack.id) : false}
        queueOpen={queueOpen}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={(v) => {
          setVolume(v);
          if (v > 0 && isMuted) setIsMuted(false);
        }}
        onToggleMute={() => setIsMuted((m) => !m)}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={() =>
          setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
        }
        onToggleFavorite={() => {
          if (currentTrack) handleToggleFavorite(currentTrack.id);
        }}
        onToggleQueue={() => setQueueOpen((o) => !o)}
        onJumpToQueueIndex={(idx) => {
          shouldAutoPlayRef.current = true;
          setQueueIndex(idx);
        }}
        onOpenAlbum={(albumId) => setView({ section: 'album-detail', albumId })}
        onOpenArtist={(artistId) => setView({ section: 'artist-detail', artistId })}
      />
    </div>
  );
}
