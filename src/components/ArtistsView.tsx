import { SearchX } from 'lucide-react';
import { Artist } from '../types/music';
import { CoverArt } from './CoverArt';

interface ArtistsViewProps {
  artists: Artist[];
  searchQuery: string;
  onClearSearch: () => void;
  onOpenArtist: (artistId: string) => void;
}

export function ArtistsView({
  artists,
  searchQuery,
  onClearSearch,
  onOpenArtist,
}: ArtistsViewProps) {
  return (
    <div className="space-y-7">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f1ea]">
          {searchQuery ? `Artistas para “${searchQuery}”` : 'Artistas'}
        </h1>
        <div className="text-sm text-[#8e8b82] font-mono tabular-nums">
          {artists.length} {artists.length === 1 ? 'artista' : 'artistas'}
        </div>
      </div>

      {artists.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#141418] py-16 px-6 text-center space-y-3">
          <SearchX size={36} className="mx-auto text-[#7e7a71]" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#f4f1ea]">
              No se encontraron artistas
            </h2>
            <p className="text-sm text-[#8e8b82]">
              No hay coincidencias en la biblioteca actual.
            </p>
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="mt-2 px-4 py-2 text-xs font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[#f4f1ea] transition-colors cursor-pointer"
            >
              Limpiar búsqueda
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {artists.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => onOpenArtist(artist.id)}
              className="group flex items-center gap-4 p-3.5 rounded-xl bg-[#141418] hover:bg-[#1a1a21] border border-white/[0.07] text-left transition-colors cursor-pointer"
            >
              <div className="w-16 h-16 shrink-0 rounded-full overflow-hidden border border-white/[0.09]">
                <CoverArt
                  src={artist.coverUrl}
                  alt={artist.name}
                  cropBorder={artist.coverCropBorder}
                  className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                  iconSize={22}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-base font-semibold text-[#f4f1ea] group-hover:text-[#e5a00d] transition-colors truncate">
                  {artist.name}
                </div>
                <div className="text-xs text-[#8e8b82] font-mono tabular-nums mt-1">
                  {artist.albums.length}{' '}
                  {artist.albums.length === 1 ? 'álbum' : 'álbumes'} ·{' '}
                  {artist.trackCount}{' '}
                  {artist.trackCount === 1 ? 'canción' : 'canciones'}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
