import { ArrowLeft, Heart, Pause, Play, Shuffle } from 'lucide-react';
import { formatDuration, formatTotalDuration } from '../lib/id3Parser';
import { Album, Artist, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface ArtistDetailViewProps {
  artist: Artist;
  currentTrack: Track | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onBack: () => void;
  onOpenAlbum: (albumId: string) => void;
  onPlayAlbum: (album: Album) => void;
  onPlayTrackList: (tracks: Track[], startIndex: number, shuffle?: boolean) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
}

export function ArtistDetailView({
  artist,
  currentTrack,
  isPlaying,
  favoriteIds,
  onBack,
  onOpenAlbum,
  onPlayAlbum,
  onPlayTrackList,
  onTogglePlay,
  onToggleFavorite,
}: ArtistDetailViewProps) {
  const allTracks = artist.albums.flatMap((a) => a.tracks);
  const totalSeconds = artist.albums.reduce((acc, a) => acc + a.totalDuration, 0);
  const isArtistPlaying = currentTrack?.artistId === artist.id && isPlaying;

  return (
    <div className="space-y-9">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#9a968c] hover:text-[#f4f1ea] transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Volver a artistas</span>
      </button>

      {/* Artist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="w-32 h-32 sm:w-40 sm:h-40 shrink-0 rounded-full overflow-hidden border border-white/[0.1] shadow-xl shadow-black/40">
          <CoverArt
            src={artist.coverUrl}
            alt={artist.name}
            cropBorder={artist.coverCropBorder}
            className="w-full h-full"
            iconSize={44}
          />
        </div>

        <div className="space-y-2.5 min-w-0">
          <div className="text-xs font-medium text-[#8e8b82]">Artista</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f4f1ea]">
            {artist.name}
          </h1>
          <div className="text-sm text-[#9a968c] font-mono tabular-nums">
            {artist.albums.length}{' '}
            {artist.albums.length === 1 ? 'álbum' : 'álbumes'} ·{' '}
            {allTracks.length}{' '}
            {allTracks.length === 1 ? 'canción' : 'canciones'} ·{' '}
            {formatTotalDuration(totalSeconds)}
          </div>

          <div className="flex items-center gap-3 pt-1.5">
            <button
              type="button"
              onClick={() => {
                if (currentTrack?.artistId === artist.id) {
                  onTogglePlay();
                } else {
                  onPlayTrackList(allTracks, 0, false);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isArtistPlaying ? (
                <>
                  <Pause size={16} fill="currentColor" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  <span>Reproducir todo</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onPlayTrackList(allTracks, 0, true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-white/[0.06] hover:bg-white/[0.11] text-[#eceae4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle size={15} />
              <span>Aleatorio</span>
            </button>
          </div>
        </div>
      </div>

      {/* Discography Section */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#f4f1ea]">
          Discografía
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-5">
          {artist.albums.map((album) => {
            const isAlbumActive = currentTrack?.albumId === album.id;
            return (
              <article key={album.id} className="group flex flex-col">
                <div className="relative aspect-square rounded-lg overflow-hidden border border-white/[0.08] bg-[#18181d] mb-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenAlbum(album.id)}
                    className="block w-full h-full cursor-pointer"
                  >
                    <CoverArt
                      src={album.coverUrl}
                      alt={album.title}
                      cropBorder={album.coverCropBorder}
                      className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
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
                    aria-label={`Reproducir ${album.title}`}
                    className={`absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#e5a00d] hover:bg-[#f2b324] text-[#0d0d10] flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                      isAlbumActive
                        ? 'opacity-100'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {isAlbumActive && isPlaying ? (
                      <Pause size={15} fill="currentColor" />
                    ) : (
                      <Play size={15} fill="currentColor" className="translate-x-0.5" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAlbum(album.id)}
                  className="text-left text-sm font-semibold text-[#f4f1ea] hover:text-[#e5a00d] truncate cursor-pointer"
                >
                  {album.title}
                </button>
                <div className="text-xs text-[#7e7a71] font-mono tabular-nums mt-0.5">
                  {album.year || '—'} · {album.tracks.length} pistas
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Artist Tracks Table */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#f4f1ea]">
          Canciones
        </h2>
        <div className="overflow-x-auto border-t border-white/[0.08]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-xs font-medium text-[#7e7a71]">
                <th className="py-3 pl-3 pr-2 w-12 font-mono">#</th>
                <th className="py-3 px-3">Título</th>
                <th className="py-3 px-3 hidden sm:table-cell">Álbum</th>
                <th className="py-3 px-3 text-right w-20">Duración</th>
                <th className="py-3 pl-2 pr-3 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-sm">
              {allTracks.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                const isFav = favoriteIds.has(track.id);
                return (
                  <tr
                    key={track.id}
                    onClick={() => {
                      if (isCurrent) onTogglePlay();
                      else onPlayTrackList(allTracks, idx, false);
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
                        idx + 1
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
                        <span
                          className={`font-medium truncate ${
                            isCurrent ? 'text-[#e5a00d]' : 'text-[#f4f1ea]'
                          }`}
                        >
                          {track.title}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 hidden sm:table-cell text-[#9a968c]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenAlbum(track.albumId);
                        }}
                        className="hover:text-[#f4f1ea] hover:underline truncate max-w-[220px] cursor-pointer"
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
      </section>
    </div>
  );
}
