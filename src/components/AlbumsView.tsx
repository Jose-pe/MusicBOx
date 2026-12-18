import { useMemo, useState } from 'react';
import { FolderOpen, Pause, Play, SearchX } from 'lucide-react';
import { Album, AlbumSortKey, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface AlbumsViewProps {
  albums: Album[];
  source: 'demo' | 'local';
  searchQuery: string;
  onClearSearch: () => void;
  onOpenAlbum: (albumId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onPlayAlbum: (album: Album) => void;
  onOpenFolderPicker: () => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export function AlbumsView({
  albums,
  source,
  searchQuery,
  onClearSearch,
  onOpenAlbum,
  onOpenArtist,
  onPlayAlbum,
  onOpenFolderPicker,
  currentTrack,
  isPlaying,
  onTogglePlay,
}: AlbumsViewProps) {
  const [sortBy, setSortBy] = useState<AlbumSortKey>('title');

  const sortedAlbums = useMemo(() => {
    const copy = [...albums];
    copy.sort((a, b) => {
      if (sortBy === 'artist') {
        const cmp = a.artistName.localeCompare(b.artistName, 'es');
        return cmp !== 0 ? cmp : a.title.localeCompare(b.title, 'es');
      }
      if (sortBy === 'year') {
        const ya = parseInt(a.year || '0', 10);
        const yb = parseInt(b.year || '0', 10);
        if (ya !== yb) return yb - ya;
        return a.title.localeCompare(b.title, 'es');
      }
      if (sortBy === 'tracks') {
        return b.tracks.length - a.tracks.length;
      }
      return a.title.localeCompare(b.title, 'es');
    });
    return copy;
  }, [albums, sortBy]);

  const sortOptions: { key: AlbumSortKey; label: string }[] = [
    { key: 'title', label: 'Título' },
    { key: 'artist', label: 'Artista' },
    { key: 'year', label: 'Año' },
    { key: 'tracks', label: 'Pistas' },
  ];

  return (
    <div className="space-y-7">
      {/* Inline Local Folder Onboarding Strip (shown only in demo mode without search) */}
      {source === 'demo' && !searchQuery && (
        <div className="rounded-xl bg-[#15151a] border border-white/[0.08] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[#f4f1ea]">
              Escanea tu carpeta local de MP3 directamente en el navegador
            </h2>
            <p className="text-sm text-[#9a968c] max-w-2xl">
              Lee metadatos ID3 (artista, álbum, año y portada embebida o cover.jpg) sin subir archivos a ningún servidor, o descarga el proyecto completo en Laravel + Bootstrap.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFolderPicker}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderOpen size={16} />
            <span>Cargar carpeta MP3</span>
          </button>
        </div>
      )}

      {/* Header + Sort Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f1ea]">
            {searchQuery ? `Resultados para “${searchQuery}”` : 'Álbumes'}
          </h1>
          <div className="text-sm text-[#8e8b82] font-mono tabular-nums">
            {sortedAlbums.length} {sortedAlbums.length === 1 ? 'álbum' : 'álbumes'}
          </div>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#15151a] border border-white/[0.07] self-start sm:self-auto"
          role="group"
          aria-label="Ordenar álbumes"
        >
          {sortOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortBy(opt.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === opt.key
                  ? 'bg-[#25252e] text-[#f4f1ea]'
                  : 'text-[#8e8b82] hover:text-[#eceae4]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Albums Grid or Empty State */}
      {sortedAlbums.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#141418] py-16 px-6 text-center space-y-3">
          <SearchX size={36} className="mx-auto text-[#7e7a71]" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#f4f1ea]">
              No se encontraron álbumes
            </h2>
            <p className="text-sm text-[#8e8b82]">
              {searchQuery
                ? 'Prueba con otro nombre de artista, disco o canción.'
                : 'Selecciona una carpeta que contenga archivos MP3 para indexar tu biblioteca.'}
            </p>
          </div>
          {searchQuery ? (
            <button
              type="button"
              onClick={onClearSearch}
              className="mt-2 px-4 py-2 text-xs font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[#f4f1ea] transition-colors cursor-pointer"
            >
              Limpiar búsqueda
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenFolderPicker}
              className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors cursor-pointer"
            >
              Seleccionar carpeta MP3
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-5 gap-y-7">
          {sortedAlbums.map((album) => {
            const isAlbumActive = currentTrack?.albumId === album.id;
            return (
              <article key={album.id} className="group flex flex-col">
                <div className="relative aspect-square rounded-lg overflow-hidden border border-white/[0.08] bg-[#18181d] mb-3">
                  <button
                    type="button"
                    onClick={() => onOpenAlbum(album.id)}
                    className="block w-full h-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5a00d]"
                    aria-label={`Abrir álbum ${album.title}`}
                  >
                    <CoverArt
                      src={album.coverUrl}
                      alt={`Portada de ${album.title}`}
                      cropBorder={album.coverCropBorder}
                      className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      iconSize={36}
                    />
                  </button>

                  {/* Hover / Active Quick Play Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isAlbumActive) {
                        onTogglePlay();
                      } else {
                        onPlayAlbum(album);
                      }
                    }}
                    aria-label={
                      isAlbumActive && isPlaying
                        ? `Pausar ${album.title}`
                        : `Reproducir ${album.title}`
                    }
                    className={`absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full bg-[#e5a00d] hover:bg-[#f2b324] text-[#0d0d10] flex items-center justify-center shadow-lg transition-all duration-150 cursor-pointer ${
                      isAlbumActive
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                    }`}
                  >
                    {isAlbumActive && isPlaying ? (
                      <Pause size={17} fill="currentColor" />
                    ) : (
                      <Play size={17} fill="currentColor" className="translate-x-0.5" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAlbum(album.id)}
                  className={`text-left text-sm font-semibold truncate transition-colors cursor-pointer ${
                    isAlbumActive
                      ? 'text-[#e5a00d]'
                      : 'text-[#f4f1ea] hover:text-[#e5a00d]'
                  }`}
                  title={album.title}
                >
                  {album.title}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenArtist(album.artistId)}
                  className="text-left text-xs text-[#a5a198] hover:text-[#f4f1ea] hover:underline truncate mt-0.5 cursor-pointer"
                  title={album.artistName}
                >
                  {album.artistName}
                </button>

                <div className="flex items-center gap-1.5 text-xs text-[#737068] font-mono tabular-nums mt-1">
                  <span>{album.year || '—'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {album.tracks.length}{' '}
                    {album.tracks.length === 1 ? 'pista' : 'pistas'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
