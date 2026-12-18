import {
  Heart,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatDuration } from '../lib/id3Parser';
import { RepeatMode, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface PlayerBarProps {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isFavorite: boolean;
  queueOpen: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onToggleQueue: () => void;
  onJumpToQueueIndex: (index: number) => void;
  onOpenAlbum: (albumId: string) => void;
  onOpenArtist: (artistId: string) => void;
}

export function PlayerBar({
  currentTrack,
  queue,
  queueIndex,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeat,
  isFavorite,
  queueOpen,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onToggleQueue,
  onJumpToQueueIndex,
  onOpenAlbum,
  onOpenArtist,
}: PlayerBarProps) {
  const effectiveDuration = duration || currentTrack?.duration || 0;
  const progressPct =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <>
      {/* Queue Slide-Over Drawer */}
      {queueOpen && (
        <div className="fixed inset-y-0 right-0 bottom-[76px] z-40 w-full max-w-sm bg-[#141418] border-l border-white/[0.08] shadow-2xl flex flex-col">
          <div className="h-14 px-5 flex items-center justify-between border-b border-white/[0.07] shrink-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-semibold text-[#f4f1ea]">
                Cola de reproducción
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#7e7a71]">
                {queue.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleQueue}
              aria-label="Cerrar cola"
              className="p-1.5 text-[#8e8b82] hover:text-[#f4f1ea] rounded-md cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
            {queue.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#8e8b82]">
                La cola está vacía. Reproduce cualquier álbum o canción para comenzar.
              </div>
            ) : (
              queue.map((track, idx) => {
                const isCurrent = idx === queueIndex;
                return (
                  <button
                    key={`${track.id}-${idx}`}
                    type="button"
                    onClick={() => onJumpToQueueIndex(idx)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#e5a00d]/[0.12]'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded overflow-hidden shrink-0 border border-white/[0.07]">
                      <CoverArt
                        src={track.coverUrl}
                        alt={track.albumTitle}
                        cropBorder={track.coverCropBorder}
                        iconSize={15}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-medium truncate ${
                          isCurrent ? 'text-[#e5a00d]' : 'text-[#f4f1ea]'
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="text-xs text-[#8e8b82] truncate">
                        {track.artistName} · {track.albumTitle}
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#7e7a71] shrink-0">
                      {formatDuration(track.duration)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Persistent Bottom Audio Bar */}
      <footer
        className="h-[76px] shrink-0 bg-[#131317]/95 backdrop-blur-md border-t border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 z-40"
        aria-label="Reproductor de audio"
      >
        {/* Left: Current Track Info */}
        <div className="flex items-center gap-3 min-w-0 w-1/3 max-w-xs">
          {currentTrack ? (
            <>
              <button
                type="button"
                onClick={() => onOpenAlbum(currentTrack.albumId)}
                className="w-12 h-12 rounded-md overflow-hidden shrink-0 border border-white/[0.09] cursor-pointer"
                title={currentTrack.albumTitle}
              >
                <CoverArt
                  src={currentTrack.coverUrl}
                  alt={currentTrack.albumTitle}
                  cropBorder={currentTrack.coverCropBorder}
                  iconSize={20}
                />
              </button>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#f4f1ea] truncate">
                  {currentTrack.title}
                </div>
                <div className="text-xs text-[#8e8b82] truncate">
                  <button
                    type="button"
                    onClick={() => onOpenArtist(currentTrack.artistId)}
                    className="hover:text-[#f4f1ea] hover:underline cursor-pointer"
                  >
                    {currentTrack.artistName}
                  </button>
                  <span className="mx-1" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAlbum(currentTrack.albumId)}
                    className="hover:text-[#f4f1ea] hover:underline cursor-pointer"
                  >
                    {currentTrack.albumTitle}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors cursor-pointer shrink-0 ${
                  isFavorite
                    ? 'text-[#e5a00d]'
                    : 'text-[#7e7a71] hover:text-[#f4f1ea]'
                }`}
              >
                <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            </>
          ) : (
            <div className="text-xs text-[#737068] truncate">
              Selecciona una canción para reproducir
            </div>
          )}
        </div>

        {/* Center: Playback Controls & Timeline */}
        <div className="flex flex-col items-center justify-center flex-1 max-w-xl gap-1.5">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Reproducción aleatoria"
              aria-pressed={shuffle}
              className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors cursor-pointer ${
                shuffle
                  ? 'text-[#e5a00d]'
                  : 'text-[#7e7a71] hover:text-[#eceae4]'
              }`}
            >
              <Shuffle size={15} />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={!currentTrack}
              aria-label="Canción anterior"
              className="p-1.5 text-[#c8c4bc] hover:text-[#f4f1ea] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipBack size={18} fill="currentColor" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentTrack}
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              className="w-9 h-9 rounded-full bg-[#e5a00d] hover:bg-[#f2b324] disabled:bg-white/[0.12] disabled:text-[#7e7a71] text-[#0d0d10] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              {isPlaying ? (
                <Pause size={16} fill="currentColor" />
              ) : (
                <Play size={16} fill="currentColor" className="translate-x-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!currentTrack}
              aria-label="Siguiente canción"
              className="p-1.5 text-[#c8c4bc] hover:text-[#f4f1ea] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward size={18} fill="currentColor" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Modo repetición: ${repeat}`}
              className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors cursor-pointer ${
                repeat !== 'off'
                  ? 'text-[#e5a00d]'
                  : 'text-[#7e7a71] hover:text-[#eceae4]'
              }`}
            >
              {repeat === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
            </button>
          </div>

          {/* Scrub Bar */}
          <div className="w-full flex items-center gap-2.5">
            <span className="font-mono text-[11px] tabular-nums text-[#8e8b82] w-9 text-right shrink-0">
              {formatDuration(currentTime)}
            </span>
            <div className="relative flex-1 h-4 flex items-center">
              <div className="w-full h-1 rounded-full bg-white/[0.12] overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-[#e5a00d] rounded-full"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={effectiveDuration || 100}
                step={0.5}
                value={Math.min(currentTime, effectiveDuration || 0)}
                disabled={!currentTrack}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                aria-label="Progreso de reproducción"
                className="audio-scrubber absolute inset-0 w-full h-full"
              />
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#8e8b82] w-9 shrink-0">
              {formatDuration(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: Volume & Queue */}
        <div className="hidden md:flex items-center justify-end gap-3 w-1/3 max-w-[220px]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
            className="p-1.5 text-[#9a968c] hover:text-[#f4f1ea] transition-colors cursor-pointer"
          >
            {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          <div className="relative w-24 h-4 flex items-center">
            <div className="w-full h-1 rounded-full bg-white/[0.12] overflow-hidden pointer-events-none">
              <div
                className="h-full bg-[#eceae4] rounded-full"
                style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label="Volumen"
              className="audio-scrubber absolute inset-0 w-full h-full"
            />
          </div>

          <button
            type="button"
            onClick={onToggleQueue}
            aria-label="Ver cola de reproducción"
            aria-pressed={queueOpen}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
              queueOpen
                ? 'bg-[#e5a00d]/15 text-[#e5a00d]'
                : 'text-[#9a968c] hover:text-[#f4f1ea] hover:bg-white/[0.05]'
            }`}
          >
            <ListMusic size={16} />
            <span>{queue.length}</span>
          </button>
        </div>
      </footer>
    </>
  );
}
