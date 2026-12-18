import {
  Code2,
  Disc3,
  FolderOpen,
  Heart,
  ListMusic,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { LibraryData, NavSection } from '../types/music';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  library: LibraryData;
  favoritesCount: number;
  onOpenFolderPicker: () => void;
  onResetToDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onNavigate,
  library,
  favoritesCount,
  onOpenFolderPicker,
  onResetToDemo,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof Disc3;
    count?: number;
  }[] = [
    { id: 'albums', label: 'Álbumes', icon: Disc3, count: library.albums.length },
    { id: 'artists', label: 'Artistas', icon: Users, count: library.artists.length },
    { id: 'tracks', label: 'Canciones', icon: ListMusic, count: library.tracks.length },
    { id: 'favorites', label: 'Favoritos', icon: Heart, count: favoritesCount },
  ];

  const handleSelect = (section: NavSection) => {
    onNavigate(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex flex-col h-full w-60 bg-[#121216] border-r border-white/[0.07] select-none">
      {/* Brand Wordmark */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06] shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('albums')}
          className="font-display text-xl font-semibold tracking-tight text-[#f4f1ea] hover:text-[#e5a00d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Fonoteca
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
          className="lg:hidden p-1.5 text-[#9a968c] hover:text-[#f4f1ea] rounded-md cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <nav aria-label="Biblioteca" className="space-y-1">
          <div className="px-2.5 pb-1.5 text-xs font-medium text-[#7e7a71]">
            Biblioteca
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1d1d24] text-[#f4f1ea]'
                    : 'text-[#a5a198] hover:text-[#f4f1ea] hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    size={17}
                    className={isActive ? 'text-[#e5a00d] shrink-0' : 'text-[#7e7a71] shrink-0'}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="font-mono text-xs tabular-nums text-[#7e7a71]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.06] pt-5 space-y-1">
          <div className="px-2.5 pb-1.5 text-xs font-medium text-[#7e7a71]">
            Entorno Local
          </div>
          <button
            type="button"
            onClick={() => handleSelect('laravel')}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeSection === 'laravel'
                ? 'bg-[#1d1d24] text-[#f4f1ea]'
                : 'text-[#a5a198] hover:text-[#f4f1ea] hover:bg-white/[0.04]'
            }`}
          >
            <Code2
              size={17}
              className={
                activeSection === 'laravel'
                  ? 'text-[#e5a00d] shrink-0'
                  : 'text-[#7e7a71] shrink-0'
              }
            />
            <span className="truncate">Proyecto Laravel</span>
          </button>
        </div>
      </div>

      {/* Footer Library Source Info */}
      <div className="p-4 border-t border-white/[0.06] space-y-3 shrink-0">
        <div className="space-y-0.5">
          <div className="text-xs font-medium text-[#d4d0c7] truncate">
            {library.folderName || 'Biblioteca local'}
          </div>
          <div className="text-xs text-[#7e7a71] font-mono tabular-nums">
            {library.albums.length} discos · {library.tracks.length} MP3
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenFolderPicker();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg bg-white/[0.06] hover:bg-white/[0.11] text-[#eceae4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderOpen size={14} className="text-[#e5a00d] shrink-0" />
            <span>Cambiar carpeta</span>
          </button>

          {library.source === 'local' && (
            <button
              type="button"
              onClick={() => {
                onResetToDemo();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg text-[#9a968c] hover:text-[#eceae4] hover:bg-white/[0.04] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={13} className="shrink-0" />
              <span>Volver a biblioteca demo</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block shrink-0 h-full">{sidebarContent}</div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
