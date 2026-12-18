export interface LaravelProjectFile {
  path: string;
  category: 'Configuración' | 'Base de datos' | 'Backend PHP' | 'Vistas Bootstrap';
  language: string;
  description: string;
  content: string;
}

export function getLaravelProjectFiles(musicPath: string): LaravelProjectFile[] {
  const safePath = musicPath.trim() || 'C:/Users/TuUsuario/Music';

  return [
    {
      path: 'README.md',
      category: 'Configuración',
      language: 'markdown',
      description: 'Instrucciones paso a paso para ejecutar el proyecto en tu PC local',
      content: `# Fonoteca Local (Laravel + PHP + Bootstrap 5)

Aplicación web local para indexar y reproducir tu colección de discos MP3 por Artista y Álbum con metadatos ID3 y portadas.

## Requisitos
- PHP 8.2+
- Composer
- SQLite habilitado en PHP (por defecto en Laravel 11/12)

## Instalación rápida

1. Crea el proyecto base de Laravel e instala \`getID3\`:
\`\`\`bash
composer create-project laravel/laravel fonoteca
cd fonoteca
composer require james-heinrich/getid3
\`\`\`

2. Copia los archivos de este paquete dentro de la carpeta \`fonoteca/\` manteniendo su estructura de directorios.

3. Configura tu carpeta de música en \`.env\`:
\`\`\`env
DB_CONNECTION=sqlite
MUSIC_LIBRARY_PATH="${safePath}"
\`\`\`

4. Crea el enlace simbólico de almacenamiento y ejecuta las migraciones:
\`\`\`bash
php artisan storage:link
php artisan migrate
\`\`\`

5. Indexa tu biblioteca de MP3:
\`\`\`bash
php artisan music:scan
\`\`\`

6. Arranca el servidor local:
\`\`\`bash
php artisan serve
\`\`\`

Abre **http://127.0.0.1:8000** en tu navegador.
Incluye **Turbo Drive** para mantener el reproductor reproduciendo sin cortes al navegar entre álbumes y artistas, y un botón para re-escanear desde la web.
`,
    },
    {
      path: 'config/music.php',
      category: 'Configuración',
      language: 'php',
      description: 'Lee MUSIC_LIBRARY_PATH desde tu archivo .env local',
      content: `<?php

return [
    'path' => env('MUSIC_LIBRARY_PATH', '${safePath}'),
];
`,
    },
    {
      path: 'database/migrations/2025_01_01_000001_create_music_tables.php',
      category: 'Base de datos',
      language: 'php',
      description: 'Migración única normalizada para artistas, álbumes y canciones',
      content: `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('artists', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->timestamps();
        });

        Schema::create('albums', function (Blueprint $table) {
            $table->id();
            $table->foreignId('artist_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('year', 10)->nullable();
            $table->string('cover_path')->nullable();
            $table->timestamps();

            $table->unique(['artist_id', 'title']);
        });

        Schema::create('tracks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('artist_id')->constrained()->cascadeOnDelete();
            $table->foreignId('album_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->unsignedInteger('track_number')->default(0);
            $table->unsignedInteger('duration')->default(0);
            $table->string('file_path')->unique();
            $table->unsignedBigInteger('file_mtime')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tracks');
        Schema::dropIfExists('albums');
        Schema::dropIfExists('artists');
    }
};
`,
    },
    {
      path: 'app/Models/Artist.php',
      category: 'Backend PHP',
      language: 'php',
      description: 'Modelo Eloquent Artist con relación a álbumes y pistas',
      content: `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class Artist extends Model
{
    protected $fillable = ['name'];

    public function albums()
    {
        return $this->hasMany(Album::class)->orderByDesc('year')->orderBy('title');
    }

    public function tracks()
    {
        return $this->hasMany(Track::class);
    }
}
`,
    },
    {
      path: 'app/Models/Album.php',
      category: 'Backend PHP',
      language: 'php',
      description: 'Modelo Eloquent Album con pistas ordenadas por número de pista',
      content: `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class Album extends Model
{
    protected $fillable = ['artist_id', 'title', 'year', 'cover_path'];

    public function artist()
    {
        return $this->belongsTo(Artist::class);
    }

    public function tracks()
    {
        return $this->hasMany(Track::class)->orderBy('track_number')->orderBy('title');
    }
}
`,
    },
    {
      path: 'app/Models/Track.php',
      category: 'Backend PHP',
      language: 'php',
      description: 'Modelo Eloquent Track con duración formateada',
      content: `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class Track extends Model
{
    protected $fillable = [
        'artist_id',
        'album_id',
        'title',
        'track_number',
        'duration',
        'file_path',
        'file_mtime',
    ];

    public function artist()
    {
        return $this->belongsTo(Artist::class);
    }

    public function album()
    {
        return $this->belongsTo(Album::class);
    }

    public function getFormattedDurationAttribute(): string
    {
        return gmdate($this->duration >= 3600 ? 'H:i:s' : 'i:s', $this->duration);
    }
}
`,
    },
    {
      path: 'app/Console/Commands/ScanMusicLibrary.php',
      category: 'Backend PHP',
      language: 'php',
      description: 'Comando Artisan que lee metadatos ID3 y extrae portadas con getID3',
      content: `<?php

namespace App\\Console\\Commands;

use App\\Models\\Album;
use App\\Models\\Artist;
use App\\Models\\Track;
use getID3;
use Illuminate\\Console\\Command;
use Illuminate\\Support\\Facades\\Storage;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

class ScanMusicLibrary extends Command
{
    protected $signature = 'music:scan {--fresh : Borra el índice y vuelve a escanear todo}';
    protected $description = 'Escanea la carpeta local de MP3 e indexa artistas, álbumes, portadas y canciones';

    public function handle(): int
    {
        $rootPath = config('music.path');

        if (!$rootPath || !is_dir($rootPath)) {
            $this->error("La ruta no existe en MUSIC_LIBRARY_PATH: {$rootPath}");
            return self::FAILURE;
        }

        if ($this->option('fresh')) {
            Track::query()->delete();
            Album::query()->delete();
            Artist::query()->delete();
            Storage::disk('public')->deleteDirectory('covers');
        }

        $getID3 = new getID3();
        $getID3->setOption(['encoding' => 'UTF-8']);

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($rootPath, RecursiveDirectoryIterator::SKIP_DOTS)
        );

        $seenPaths = [];
        $count = 0;

        foreach ($iterator as $file) {
            if (!$file->isFile() || strtolower($file->getExtension()) !== 'mp3') {
                continue;
            }

            $filePath = $file->getPathname();
            $mtime = $file->getMTime();
            $seenPaths[] = $filePath;

            $existing = Track::where('file_path', $filePath)->first();
            if ($existing && $existing->file_mtime === $mtime) {
                continue;
            }

            $info = $getID3->analyze($filePath);
            $getID3->CopyTagsToComments($info);
            $comments = $info['comments'] ?? [];

            $trackArtistName = trim($comments['artist'][0] ?? 'Artista desconocido');
            $albumArtistName = trim($comments['band'][0] ?? $trackArtistName);
            $albumTitle = trim($comments['album'][0] ?? 'Álbum desconocido');
            $trackTitle = trim($comments['title'][0] ?? pathinfo($filePath, PATHINFO_FILENAME));

            $yearRaw = $comments['year'][0] ?? ($comments['recording_time'][0] ?? null);
            $year = $yearRaw ? substr(trim($yearRaw), 0, 4) : null;

            $trackNumRaw = $comments['track_number'][0] ?? '0';
            $trackNumber = (int) explode('/', (string) $trackNumRaw)[0];
            $duration = (int) round($info['playtime_seconds'] ?? 0);

            $trackArtist = Artist::firstOrCreate(['name' => $trackArtistName]);
            $albumArtist = Artist::firstOrCreate(['name' => $albumArtistName]);

            $album = Album::firstOrCreate(
                ['artist_id' => $albumArtist->id, 'title' => $albumTitle],
                ['year' => $year]
            );

            if (!$album->year && $year) {
                $album->update(['year' => $year]);
            }

            if (!$album->cover_path) {
                $coverPath = $this->extractCover($info, $file->getPath(), $album->id);
                if ($coverPath) {
                    $album->update(['cover_path' => $coverPath]);
                }
            }

            Track::updateOrCreate(
                ['file_path' => $filePath],
                [
                    'artist_id' => $trackArtist->id,
                    'album_id' => $album->id,
                    'title' => $trackTitle,
                    'track_number' => $trackNumber,
                    'duration' => $duration,
                    'file_mtime' => $mtime,
                ]
            );

            $count++;
        }

        if (!empty($seenPaths)) {
            Track::whereNotIn('file_path', $seenPaths)->delete();
            Album::doesntHave('tracks')->delete();
            Artist::doesntHave('albums')->doesntHave('tracks')->delete();
        }

        $this->info("Escaneo finalizado. Canciones actualizadas: {$count}");
        return self::SUCCESS;
    }

    private function extractCover(array $info, string $folderPath, int $albumId): ?string
    {
        $picture = $info['comments']['picture'][0] ?? null;
        if ($picture && !empty($picture['data'])) {
            $mime = $picture['image_mime'] ?? 'image/jpeg';
            $ext = match ($mime) {
                'image/png' => 'png',
                'image/webp' => 'webp',
                default => 'jpg',
            };
            $filename = "covers/album_{$albumId}.{$ext}";
            Storage::disk('public')->put($filename, $picture['data']);
            return $filename;
        }

        foreach (['cover.jpg', 'folder.jpg', 'front.jpg', 'cover.png', 'folder.png'] as $candidate) {
            $full = $folderPath . DIRECTORY_SEPARATOR . $candidate;
            if (is_file($full)) {
                $ext = pathinfo($full, PATHINFO_EXTENSION);
                $filename = "covers/album_{$albumId}.{$ext}";
                Storage::disk('public')->put($filename, file_get_contents($full));
                return $filename;
            }
        }

        return null;
    }
}
`,
    },
    {
      path: 'app/Http/Controllers/MusicController.php',
      category: 'Backend PHP',
      language: 'php',
      description: 'Controlador con búsqueda, navegación, re-escaneo web y streaming HTTP Range',
      content: `<?php

namespace App\\Http\\Controllers;

use App\\Models\\Album;
use App\\Models\\Artist;
use App\\Models\\Track;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Artisan;

class MusicController extends Controller
{
    public function albums(Request $request)
    {
        $q = trim((string) $request->input('q'));

        $albums = Album::with('artist')
            ->withCount('tracks')
            ->when($q, function ($query) use ($q) {
                $query->where('title', 'like', "%{$q}%")
                    ->orWhereHas('artist', fn ($a) => $a->where('name', 'like', "%{$q}%"))
                    ->orWhereHas('tracks', fn ($t) => $t->where('title', 'like', "%{$q}%"));
            })
            ->orderBy('title')
            ->paginate(24)
            ->withQueryString();

        return view('music.albums', compact('albums', 'q'));
    }

    public function artists(Request $request)
    {
        $q = trim((string) $request->input('q'));

        $artists = Artist::whereHas('albums')
            ->withCount('albums')
            ->when($q, fn ($query) => $query->where('name', 'like', "%{$q}%"))
            ->orderBy('name')
            ->paginate(30)
            ->withQueryString();

        return view('music.artists', compact('artists', 'q'));
    }

    public function showArtist(Artist $artist)
    {
        $artist->load(['albums' => fn ($q) => $q->withCount('tracks')]);
        return view('music.artist', compact('artist'));
    }

    public function showAlbum(Album $album)
    {
        $album->load(['artist', 'tracks.artist']);
        return view('music.album', compact('album'));
    }

    public function stream(Track $track)
    {
        abort_unless(is_file($track->file_path), 404, 'Archivo MP3 no encontrado.');

        return response()->file($track->file_path, [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    public function rescan()
    {
        Artisan::call('music:scan');
        return back()->with('status', 'Biblioteca re-escaneada correctamente.');
    }
}
`,
    },
    {
      path: 'routes/web.php',
      category: 'Backend PHP',
      language: 'php',
      description: 'Rutas web para álbumes, artistas, streaming y re-escaneo',
      content: `<?php

use App\\Http\\Controllers\\MusicController;
use Illuminate\\Support\\Facades\\Route;

Route::get('/', [MusicController::class, 'albums'])->name('albums.index');
Route::get('/album/{album}', [MusicController::class, 'showAlbum'])->name('albums.show');
Route::get('/artistas', [MusicController::class, 'artists'])->name('artists.index');
Route::get('/artista/{artist}', [MusicController::class, 'showArtist'])->name('artists.show');
Route::get('/stream/{track}', [MusicController::class, 'stream'])->name('tracks.stream');
Route::post('/escanear', [MusicController::class, 'rescan'])->name('library.rescan');
`,
    },
    {
      path: 'resources/views/layouts/app.blade.php',
      category: 'Vistas Bootstrap',
      language: 'html',
      description: 'Layout Bootstrap 5 modo oscuro con Turbo Drive para audio ininterrumpido',
      content: `<!DOCTYPE html>
<html lang="es" data-bs-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'Fonoteca Local')</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <script type="module" src="https://cdn.jsdelivr.net/npm/@hotwired/turbo@8.0.12/dist/turbo.es2017-esm.min.js"></script>
    <style>
        body { padding-bottom: 105px; background-color: #0e0e11; }
        .album-card img, .cover-placeholder { aspect-ratio: 1 / 1; object-fit: cover; width: 100%; }
        .album-card:hover { transform: translateY(-3px); transition: transform .15s; }
        #player-bar {
            position: fixed; bottom: 0; left: 0; right: 0;
            background: rgba(18, 18, 22, 0.96);
            border-top: 1px solid rgba(255,255,255,.1);
            backdrop-filter: blur(10px);
            z-index: 1030;
        }
        .track-row { cursor: pointer; }
        .track-row.active { background-color: rgba(229, 160, 13, 0.16); }
    </style>
</head>
<body>
<nav class="navbar navbar-expand-lg bg-body-tertiary border-bottom mb-4">
    <div class="container">
        <a class="navbar-brand fw-bold" href="{{ route('albums.index') }}">Fonoteca</a>
        <div class="collapse navbar-collapse show">
            <ul class="navbar-nav me-auto">
                <li class="nav-item">
                    <a class="nav-link {{ request()->routeIs('albums.*') ? 'active' : '' }}" href="{{ route('albums.index') }}">Álbumes</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link {{ request()->routeIs('artists.*') ? 'active' : '' }}" href="{{ route('artists.index') }}">Artistas</a>
                </li>
            </ul>
            <form class="d-flex me-2" method="GET" action="{{ request()->routeIs('artists.*') ? route('artists.index') : route('albums.index') }}">
                <input class="form-control form-control-sm me-2" type="search" name="q"
                       value="{{ request('q') }}" placeholder="Buscar artista, álbum o canción...">
                <button class="btn btn-sm btn-warning fw-semibold" type="submit">Buscar</button>
            </form>
            <form method="POST" action="{{ route('library.rescan') }}">
                @csrf
                <button class="btn btn-sm btn-outline-secondary" type="submit">Re-escanear</button>
            </form>
        </div>
    </div>
</nav>

<main class="container">
    @if (session('status'))
        <div class="alert alert-success py-2 small">{{ session('status') }}</div>
    @endif
    @yield('content')
</main>

<!-- data-turbo-permanent mantiene el audio reproduciéndose al navegar -->
<div id="player-bar" data-turbo-permanent class="py-2 d-none">
    <div class="container">
        <div class="row align-items-center g-2">
            <div class="col-md-4 d-flex align-items-center gap-2 overflow-hidden">
                <img id="player-cover" src="" alt="" class="rounded d-none" style="width:48px;height:48px;object-fit:cover;">
                <div class="text-truncate">
                    <div id="player-title" class="fw-semibold text-truncate">—</div>
                    <div id="player-artist" class="small text-secondary text-truncate">—</div>
                </div>
            </div>
            <div class="col-md-8 d-flex align-items-center gap-2">
                <button id="btn-prev" class="btn btn-sm btn-outline-light" title="Anterior">⏮</button>
                <audio id="audio-player" controls class="w-100" preload="metadata"></audio>
                <button id="btn-next" class="btn btn-sm btn-outline-light" title="Siguiente">⏭</button>
            </div>
        </div>
    </div>
</div>

<script>
    window.FonotecaPlayer = window.FonotecaPlayer || {
        playlist: [],
        currentIndex: -1,
        init() {
            if (this._bound) return;
            this._bound = true;
            const audio = document.getElementById('audio-player');
            document.getElementById('btn-prev').addEventListener('click', () => this.play(this.currentIndex - 1));
            document.getElementById('btn-next').addEventListener('click', () => this.play(this.currentIndex + 1));
            audio.addEventListener('ended', () => {
                if (this.currentIndex + 1 < this.playlist.length) this.play(this.currentIndex + 1);
            });
        },
        loadAndPlay(tracks, startIndex) {
            this.playlist = tracks;
            this.play(startIndex);
        },
        play(index) {
            if (index < 0 || index >= this.playlist.length) return;
            this.currentIndex = index;
            const item = this.playlist[index];
            const audio = document.getElementById('audio-player');
            const cover = document.getElementById('player-cover');

            document.getElementById('player-title').textContent = item.title;
            document.getElementById('player-artist').textContent = item.artist + (item.album ? ' · ' + item.album : '');
            if (item.cover) {
                cover.src = item.cover;
                cover.classList.remove('d-none');
            } else {
                cover.classList.add('d-none');
            }

            document.getElementById('player-bar').classList.remove('d-none');
            audio.src = item.url;
            audio.play();
            this.highlightActive();
        },
        highlightActive() {
            const current = this.playlist[this.currentIndex];
            document.querySelectorAll('.track-row').forEach((row) => {
                row.classList.toggle('active', current && row.dataset.url === current.url);
            });
        }
    };

    function bindPageTracks() {
        window.FonotecaPlayer.init();
        const rows = Array.from(document.querySelectorAll('.track-row'));
        const pageTracks = rows.map((row) => ({
            url: row.dataset.url,
            title: row.dataset.title,
            artist: row.dataset.artist,
            album: row.dataset.album,
            cover: row.dataset.cover,
        }));
        rows.forEach((row, idx) => {
            row.onclick = () => window.FonotecaPlayer.loadAndPlay(pageTracks, idx);
        });
        const playAllBtn = document.getElementById('btn-play-album');
        if (playAllBtn && pageTracks.length) {
            playAllBtn.onclick = () => window.FonotecaPlayer.loadAndPlay(pageTracks, 0);
        }
        window.FonotecaPlayer.highlightActive();
    }

    document.addEventListener('turbo:load', bindPageTracks);
    document.addEventListener('DOMContentLoaded', bindPageTracks);
</script>
</body>
</html>
`,
    },
    {
      path: 'resources/views/music/albums.blade.php',
      category: 'Vistas Bootstrap',
      language: 'html',
      description: 'Cuadrícula responsiva de álbumes con portadas y paginación Bootstrap 5',
      content: `@extends('layouts.app')
@section('title', 'Álbumes')

@section('content')
<div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h4 mb-0">{{ $q ? "Resultados para \\"{$q}\\"" : 'Álbumes' }}</h1>
    <span class="text-secondary small">{{ $albums->total() }} álbumes</span>
</div>

<div class="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-6 g-3">
    @forelse ($albums as $album)
        <div class="col">
            <a href="{{ route('albums.show', $album) }}" class="text-decoration-none text-body">
                <div class="card h-100 album-card border-0 bg-body-tertiary">
                    @if ($album->cover_path)
                        <img src="{{ Storage::url($album->cover_path) }}" class="card-img-top" alt="{{ $album->title }}" loading="lazy">
                    @else
                        <div class="cover-placeholder bg-secondary-subtle d-flex align-items-center justify-content-center fs-2 text-secondary">
                            LP
                        </div>
                    @endif
                    <div class="card-body p-2">
                        <div class="fw-semibold text-truncate" title="{{ $album->title }}">{{ $album->title }}</div>
                        <div class="small text-secondary text-truncate">{{ $album->artist->name }}</div>
                        <div class="small text-secondary">{{ $album->year ?: '—' }} · {{ $album->tracks_count }} pistas</div>
                    </div>
                </div>
            </a>
        </div>
    @empty
        <div class="col-12">
            <div class="alert alert-secondary">
                No se encontraron álbumes. Ejecuta <code>php artisan music:scan</code> para indexar tus MP3.
            </div>
        </div>
    @endforelse
</div>

<div class="mt-4">{{ $albums->links('pagination::bootstrap-5') }}</div>
@endsection
`,
    },
    {
      path: 'resources/views/music/album.blade.php',
      category: 'Vistas Bootstrap',
      language: 'html',
      description: 'Detalle del álbum con portada grande y tabla interactiva de canciones',
      content: `@extends('layouts.app')
@section('title', $album->title)

@section('content')
@php
    $coverUrl = $album->cover_path ? Storage::url($album->cover_path) : '';
@endphp

<div class="row g-4 mb-4 align-items-end">
    <div class="col-md-3">
        @if ($coverUrl)
            <img src="{{ $coverUrl }}" alt="{{ $album->title }}" class="img-fluid rounded shadow w-100">
        @else
            <div class="ratio ratio-1x1 bg-secondary-subtle rounded d-flex align-items-center justify-content-center fs-1 text-secondary">LP</div>
        @endif
    </div>
    <div class="col-md-9">
        <div class="small text-secondary mb-1">Álbum</div>
        <h1 class="display-6 fw-bold mb-1">{{ $album->title }}</h1>
        <p class="text-secondary mb-3">
            <a href="{{ route('artists.show', $album->artist) }}" class="text-decoration-none text-light fw-semibold">{{ $album->artist->name }}</a>
            @if ($album->year) · {{ $album->year }} @endif
            · {{ $album->tracks->count() }} canciones
        </p>
        @if ($album->tracks->isNotEmpty())
            <button id="btn-play-album" type="button" class="btn btn-warning fw-semibold">Reproducir álbum</button>
        @endif
    </div>
</div>

<div class="table-responsive">
    <table class="table table-hover align-middle">
        <thead>
            <tr>
                <th style="width: 50px;">#</th>
                <th>Título</th>
                <th>Artista</th>
                <th class="text-end" style="width: 90px;">Duración</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($album->tracks as $track)
                <tr class="track-row"
                    data-url="{{ route('tracks.stream', $track) }}"
                    data-title="{{ $track->title }}"
                    data-artist="{{ $track->artist->name }}"
                    data-album="{{ $album->title }}"
                    data-cover="{{ $coverUrl }}">
                    <td class="text-secondary">{{ $track->track_number ?: $loop->iteration }}</td>
                    <td class="fw-medium">{{ $track->title }}</td>
                    <td class="text-secondary">{{ $track->artist->name }}</td>
                    <td class="text-end text-secondary">{{ $track->formatted_duration }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>
@endsection
`,
    },
    {
      path: 'resources/views/music/artists.blade.php',
      category: 'Vistas Bootstrap',
      language: 'html',
      description: 'Listado de artistas con contador de álbumes y búsqueda',
      content: `@extends('layouts.app')
@section('title', 'Artistas')

@section('content')
<div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h4 mb-0">Artistas</h1>
    <span class="text-secondary small">{{ $artists->total() }} artistas</span>
</div>

<div class="list-group">
    @forelse ($artists as $artist)
        <a href="{{ route('artists.show', $artist) }}" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center">
            <span class="fw-medium">{{ $artist->name }}</span>
            <span class="text-secondary small">{{ $artist->albums_count }} {{ $artist->albums_count === 1 ? 'álbum' : 'álbumes' }}</span>
        </a>
    @empty
        <div class="alert alert-secondary">No se encontraron artistas.</div>
    @endforelse
</div>

<div class="mt-4">{{ $artists->links('pagination::bootstrap-5') }}</div>
@endsection
`,
    },
    {
      path: 'resources/views/music/artist.blade.php',
      category: 'Vistas Bootstrap',
      language: 'html',
      description: 'Perfil de artista con su discografía completa',
      content: `@extends('layouts.app')
@section('title', $artist->name)

@section('content')
<div class="mb-4">
    <div class="small text-secondary mb-1">Artista</div>
    <h1 class="display-6 fw-bold">{{ $artist->name }}</h1>
</div>

<div class="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-5 g-3">
    @foreach ($artist->albums as $album)
        <div class="col">
            <a href="{{ route('albums.show', $album) }}" class="text-decoration-none text-body">
                <div class="card h-100 album-card border-0 bg-body-tertiary">
                    @if ($album->cover_path)
                        <img src="{{ Storage::url($album->cover_path) }}" class="card-img-top" alt="{{ $album->title }}">
                    @else
                        <div class="cover-placeholder bg-secondary-subtle d-flex align-items-center justify-content-center fs-2 text-secondary">LP</div>
                    @endif
                    <div class="card-body p-2">
                        <div class="fw-semibold text-truncate">{{ $album->title }}</div>
                        <div class="small text-secondary">{{ $album->year ?: '—' }} · {{ $album->tracks_count }} pistas</div>
                    </div>
                </div>
            </a>
        </div>
    @endforeach
</div>
@endsection
`,
    },
  ];
}
