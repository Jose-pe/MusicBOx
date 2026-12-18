import { Heart, Pause, Play, SearchX, Shuffle } from 'lucide-react';
import { formatDuration, formatTotalDuration } from '../lib/id3Parser';
import { Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface TracksViewProps {
  mode: 'all' | 'favorites';
  tracks: Track[];
  searchQuery: string;
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onClearSearch: () => void;
  onOpenAlbum: (albumId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onPlayTrackList: (tracks: Track[], startIndex: number, shuffle?: boolean) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
}

export function TracksView({
  mode,
  tracks,
  searchQuery,
  currentTrack,
  isPlaying,
  favoriteIds,
  onClearSearch,
  onOpenAlbum,
  onOpenArtist,
  onPlayTrackList,
  onTogglePlay,
  onToggleFavorite,
}: TracksViewProps) {
  const totalSeconds = tracks.reduce((acc, t) => acc + t.duration, 0);
  const title =
    mode === 'favorites'
      ? 'Canciones favoritas'
      : searchQuery
        ? `Canciones para “${searchQuery}”`
        : 'Todas las canciones';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f1ea]">
            {title}
          </h1>
          <div className="text-sm text-[#8e8b82] font-mono tabular-nums">
            {tracks.length} {tracks.length === 1 ? 'canción' : 'canciones'} ·{' '}
            {formatTotalDuration(totalSeconds)}
          </div>
        </div>

        {tracks.length > 0 && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onPlayTrackList(tracks, 0, false)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play size={14} fill="currentColor" />
              <span>Reproducir</span>
            </button>
            <button
              type="button"
              onClick={() => onPlayTrackList(tracks, 0, true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-white/[0.06] hover:bg-white/[0.11] text-[#eceae4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle size={14} />
              <span>Aleatorio</span>
            </button>
          </div>
        )}
      </div>

      {tracks.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#141418] py-16 px-6 text-center space-y-3">
          {mode === 'favorites' && !searchQuery ? (
            <>
              <Heart size={34} className="mx-auto text-[#7e7a71]" strokeWidth={1.5} />
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#f4f1ea]">
                  Todavía no tienes favoritos
                </h2>
                <p className="text-sm text-[#8e8b82]">
                  Pulsa el icono de corazón en cualquier canción para guardarla aquí.
                </p>
              </div>
            </>
          ) : (
            <>
              <SearchX size={34} className="mx-auto text-[#7e7a71]" strokeWidth={1.5} />
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#f4f1ea]">
                  No se encontraron canciones
                </h2>
                <p className="text-sm text-[#8e8b82]">
                  Intenta buscar otro título, artista o álbum.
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
            </>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-white/[0.08]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-xs font-medium text-[#7e7a71]">
                <th className="py-3 pl-3 pr-2 w-12 font-mono">#</th>
                <th className="py-3 px-3">Título</th>
                <th className="py-3 px-3 hidden sm:table-cell">Artista</th>
                <th className="py-3 px-3 hidden md:table-cell">Álbum</th>
                <th className="py-3 px-3 text-right w-20">Duración</th>
                <th className="py-3 pl-2 pr-3 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-sm">
              {tracks.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                const isFav = favoriteIds.has(track.id);
                return (
                  <tr
                    key={track.id}
                    onClick={() => {
                      if (isCurrent) onTogglePlay();
                      else onPlayTrackList(tracks, idx, false);
                    }}
                    className={`group transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#e5a00d]/[0.10]'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <td className="py-2.5 pl-3 pr-2 font-mono text-xs tabular-nums text-[#7e7a71]">
                      {isCurrent ? (
                        <span className="text-[#e5a00d]">
                          {isPlaying ? (
                            <Pause size={14} fill="currentColor" />
                          ) : (
                            <Play size={14} fill="currentColor" />
                          )}
                        </span>
                      ) : (
                        <>
                          <span className="group-hover:hidden">{idx + 1}</span>
                          <Play
                            size={13}
                            fill="currentColor"
                            className="hidden group-hover:inline-block text-[#f4f1ea]"
                          />
                        </>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded overflow-hidden shrink-0 border border-white/[0.07]">
                          <CoverArt
                            src={track.coverUrl}
                            alt={track.albumTitle}
                            cropBorder={track.coverCropBorder}
                            iconSize={16}
                          />
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`font-medium truncate max-w-[220px] sm:max-w-xs ${
                              isCurrent ? 'text-[#e5a00d]' : 'text-[#f4f1ea]'
                            }`}
                          >
                            {track.title}
                          </div>
                          <div className="sm:hidden text-xs text-[#8e8b82] truncate">
                            {track.artistName}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 hidden sm:table-cell text-[#9a968c]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenArtist(track.artistId);
                        }}
                        className="hover:text-[#f4f1ea] hover:underline truncate max-w-[180px] cursor-pointer"
                      >
                        {track.artistName}
                      </button>
                    </td>

                    <td className="py-2.5 px-3 hidden md:table-cell text-[#9a968c]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenAlbum(track.albumId);
                        }}
                        className="hover:text-[#f4f1ea] hover:underline truncate max-w-[200px] cursor-pointer"
                      >
                        {track.albumTitle}
                      </button>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-[#9a968c]">
                      {formatDuration(track.duration)}
                    </td>

                    <td className="py-2.5 pl-2 pr-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(track.id);
                        }}
                        aria-label={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          isFav
                            ? 'text-[#e5a00d]'
                            : 'text-[#6c6960] opacity-60 group-hover:opacity-100 hover:text-[#f4f1ea]'
                        }`}
                      >
                        <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
