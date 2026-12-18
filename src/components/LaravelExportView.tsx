import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import { getLaravelProjectFiles } from '../data/laravelProjectFiles';
import { buildZipBlob } from '../lib/zipBuilder';

export function LaravelExportView() {
  const [musicPath, setMusicPath] = useState('C:/Users/TuUsuario/Music');
  const [selectedPath, setSelectedPath] = useState(
    'app/Console/Commands/ScanMusicLibrary.php'
  );
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const files = useMemo(() => getLaravelProjectFiles(musicPath), [musicPath]);
  const activeFile = files.find((f) => f.path === selectedPath) || files[0];

  const categories = ['Configuración', 'Base de datos', 'Backend PHP', 'Vistas Bootstrap'] as const;

  const handleCopy = async (path: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedPath(path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadZip = () => {
    const blob = buildZipBlob(
      files.map((f) => ({
        path: `fonoteca-laravel/${f.path}`,
        content: f.content,
      }))
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fonoteca-laravel-bootstrap.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f1ea]">
            Proyecto Laravel + PHP + Bootstrap 5
          </h1>
          <p className="text-sm text-[#9a968c] max-w-2xl">
            Código completo listo para tu entorno local con SQLite, extracción de metadatos ID3 mediante getID3, streaming HTTP Range y reproducción sin cortes con Turbo Drive.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#e5a00d] hover:bg-[#f0ae1e] text-[#0d0d10] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
        >
          {downloaded ? <Check size={16} /> : <Download size={16} />}
          <span>{downloaded ? 'ZIP descargado' : 'Descargar proyecto (.zip)'}</span>
        </button>
      </div>

      {/* Local Path Customization & Quick Commands */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#141418] border border-white/[0.08] p-5 space-y-2.5">
          <label
            htmlFor="laravel-music-path"
            className="block text-xs font-medium text-[#a5a198]"
          >
            Ruta de tu carpeta de MP3 (MUSIC_LIBRARY_PATH)
          </label>
          <input
            id="laravel-music-path"
            type="text"
            value={musicPath}
            onChange={(e) => setMusicPath(e.target.value)}
            placeholder="C:/Users/TuUsuario/Music"
            className="w-full px-3.5 py-2 text-sm font-mono rounded-lg bg-[#0d0d10] border border-white/[0.1] text-[#f4f1ea] placeholder:text-[#636058] focus:outline-none focus:border-[#e5a00d]"
          />
          <p className="text-xs text-[#7e7a71]">
            Usa barras normales <code className="font-mono text-[#c8c4bc]">/</code> incluso en Windows. Se actualizará automáticamente en <code className="font-mono text-[#c8c4bc]">config/music.php</code> y <code className="font-mono text-[#c8c4bc]">README.md</code>.
          </p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-white/[0.08] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#a5a198]">
              <Terminal size={14} className="text-[#e5a00d]" />
              <span>Comandos de instalación local</span>
            </span>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'setup-commands',
                  `composer create-project laravel/laravel fonoteca\ncd fonoteca\ncomposer require james-heinrich/getid3\nphp artisan storage:link\nphp artisan migrate\nphp artisan music:scan\nphp artisan serve`
                )
              }
              className="inline-flex items-center gap-1.5 text-xs text-[#9a968c] hover:text-[#f4f1ea] cursor-pointer"
            >
              {copiedPath === 'setup-commands' ? (
                <>
                  <Check size={13} className="text-[#e5a00d]" />
                  <span className="text-[#e5a00d]">Copiado</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
          <pre className="text-xs font-mono text-[#d4d0c7] bg-[#0d0d10] rounded-lg p-3 overflow-x-auto leading-relaxed border border-white/[0.06]">
{`composer create-project laravel/laravel fonoteca && cd fonoteca
composer require james-heinrich/getid3
php artisan storage:link && php artisan migrate
php artisan music:scan && php artisan serve`}
          </pre>
        </div>
      </div>

      {/* File Browser + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-white/[0.08] bg-[#141418]">
        {/* File Tree */}
        <div className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-white/[0.07] p-3 space-y-4 max-h-[540px] overflow-y-auto">
          {categories.map((cat) => {
            const group = files.filter((f) => f.category === cat);
            return (
              <div key={cat} className="space-y-1">
                <div className="px-2.5 py-1 text-xs font-medium text-[#7e7a71]">
                  {cat}
                </div>
                {group.map((file) => {
                  const isSelected = activeFile.path === file.path;
                  const shortName = file.path.split('/').pop() || file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#22222b] text-[#f4f1ea] font-medium'
                          : 'text-[#a5a198] hover:text-[#f4f1ea] hover:bg-white/[0.04]'
                      }`}
                    >
                      <FileCode2
                        size={14}
                        className={
                          isSelected
                            ? 'text-[#e5a00d] shrink-0'
                            : 'text-[#6c6960] shrink-0'
                        }
                      />
                      <span className="font-mono truncate" title={file.path}>
                        {shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Code Pane */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0 bg-[#0f0f13]">
          <div className="px-5 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3 bg-[#141418]">
            <div className="min-w-0">
              <div className="font-mono text-xs text-[#f4f1ea] truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-[#8e8b82] mt-0.5">
                {activeFile.description}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(activeFile.path, activeFile.content)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white/[0.07] hover:bg-white/[0.12] text-[#eceae4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedPath === activeFile.path ? (
                <>
                  <Check size={13} className="text-[#e5a00d]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copiar archivo</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-5 text-xs font-mono text-[#dedad0] overflow-auto max-h-[480px] leading-relaxed">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
