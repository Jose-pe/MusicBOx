import { ArrowLeft, Heart, Pause, Play, Shuffle } from 'lucide-react';
import { formatDuration, formatTotalDuration } from '../lib/id3Parser';
import { Album, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface AlbumDetailViewProps {
  album: Album;
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onBack: () => void;
  onOpenArtist: (artistId: string) => void;
  onPlayTrackList: (tracks: Track[], startIndex: number, shuffle?: boolean) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
}

export function AlbumDetailView({
  album,
  currentTrack,
  isPlaying,
  favoriteIds,
  onBack,
  onOpenArtist,
  onPlayTrackList,
  onTogglePlay,
  onToggleFavorite,
}: AlbumDetailViewProps) {
  const isAlbumActive = currentTrack?.albumId === album.id;

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#9a968c] hover:text-[#f4f1ea] transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Volver a álbumes</span>
      </button>

      {/* Album Header */}
      <div className="flex flex-col md:flex-row gap-7 md:items-end">
        <div className="w-48 h-48 sm:w-56 sm:h-56 shrink-0 rounded-xl overflow-hidden border border-white/[0.09] shadow-2xl shadow-black/50">
          <CoverArt
            src={album.coverUrl}
            alt={`Portada de ${album.title}`}
            cropBorder={album.coverCropBorder}
            className="w-full h-full"
            iconSize={56}
          />
        </div>

        <div className="space-y-3 min-w-0">
          <div className="text-xs font-medium text-[#8e8b82]">
            Álbum{album.genre ? ` · ${album.genre}` : ''}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f4f1ea] leading-tight">
            {album.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#a5a198]">
            <button
              type="button"
              onClick={() => onOpenArtist(album.artistId)}
              className="font-semibold text-[#f4f1ea] hover:text-[#e5a00d] transition-colors cursor-pointer"
            >
              {album.artistName}
            </button>
            {album.year && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{album.year}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {album.tracks.length}{' '}
              {album.tracks.length === 1 ? 'canción' : 'canciones'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatTotalDuration(album.totalDuration)}
            </span>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (isAlbumActive) {
                  onTogglePlay();
                } else {
                  onPlayTrackList(album.tracks, 0, false);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAlbumActive && isPlaying ? (
                <>
                  <Pause size={16} fill="currentColor" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  <span>Reproducir álbum</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onPlayTrackList(album.tracks, 0, true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-white/[0.06] hover:bg-white/[0.11] text-[#eceae4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle size={15} />
              <span>Aleatorio</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tracklist Table */}
      <div className="border-t border-white/[0.08] pt-2">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-xs font-medium text-[#7e7a71]">
                <th className="py-3 pl-3 pr-2 w-12 font-mono">#</th>
                <th className="py-3 px-3">Título</th>
                <th className="py-3 px-3 hidden sm:table-cell">Artista</th>
                <th className="py-3 px-3 hidden md:table-cell text-right w-24">
                  Bitrate
                </th>
                <th className="py-3 px-3 text-right w-20">Duración</th>
                <th className="py-3 pl-2 pr-3 w-12 text-right">
                  <span className="sr-only">Favorito</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-sm">
              {album.tracks.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                const isFav = favoriteIds.has(track.id);

                return (
                  <tr
                    key={track.id}
                    onClick={() => {
                      if (isCurrent) {
                        onTogglePlay();
                      } else {
                        onPlayTrackList(album.tracks, idx, false);
                      }
                    }}
                    className={`group transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#e5a00d]/[0.10] text-[#f4f1ea]'
                        : 'hover:bg-white/[0.04] text-[#d4d0c7]'
                    }`}
                  >
                    <td className="py-3 pl-3 pr-2 font-mono text-xs tabular-nums text-[#7e7a71]">
                      {isCurrent ? (
                        <span className="text-[#e5a00d] inline-flex items-center">
                          {isPlaying ? (
                            <Pause size={14} fill="currentColor" />
                          ) : (
                            <Play size={14} fill="currentColor" />
                          )}
                        </span>
                      ) : (
                        <>
                          <span className="group-hover:hidden">
                            {track.trackNumber || idx + 1}
                          </span>
                          <Play
                            size={13}
                            fill="currentColor"
                            className="hidden group-hover:inline-block text-[#f4f1ea]"
                          />
                        </>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div
                        className={`font-medium truncate max-w-[260px] sm:max-w-md ${
                          isCurrent ? 'text-[#e5a00d]' : 'text-[#f4f1ea]'
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="sm:hidden text-xs text-[#8e8b82] truncate">
                        {track.artistName}
                      </div>
                    </td>

                    <td className="py-3 px-3 hidden sm:table-cell text-[#9a968c] truncate max-w-[200px]">
                      {track.artistName}
                    </td>

                    <td className="py-3 px-3 hidden md:table-cell text-right font-mono text-xs tabular-nums text-[#737068]">
                      {track.bitrate ? `${track.bitrate} kbps` : 'MP3'}
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#9a968c]">
                      {formatDuration(track.duration)}
                    </td>

                    <td className="py-3 pl-2 pr-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(track.id);
                        }}
                        aria-label={
                          isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'
                        }
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          isFav
                            ? 'text-[#e5a00d]'
                            : 'text-[#6c6960] opacity-60 group-hover:opacity-100 hover:text-[#f4f1ea]'
                        }`}
                      >
                        <Heart
                          size={15}
                          fill={isFav ? 'currentColor' : 'none'}
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
