<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>{{ $title ?? 'RekapPO' }}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-slate-50 text-slate-900 font-sans antialiased pb-20 lg:pb-0">
  <div class="min-h-screen flex">
    <aside class="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 sticky top-0 h-screen p-4 justify-between">
      <div class="space-y-6">
        <a href="{{ route('dashboard') }}" class="flex items-center gap-2.5 px-2 pt-1 font-extrabold text-lg">
          Rekap<span class="text-teal-600">PO</span>
        </a>
        <nav class="space-y-1 text-sm font-medium">
          <a href="{{ route('dashboard') }}" class="block px-3 py-2.5 rounded-xl hover:bg-slate-50">Dashboard &amp; Sesi PO</a>
          <a href="{{ route('products.index') }}" class="block px-3 py-2.5 rounded-xl hover:bg-slate-50">Produk &amp; Alias</a>
          <a href="{{ route('settings.edit') }}" class="block px-3 py-2.5 rounded-xl hover:bg-slate-50">Pengaturan</a>
        </nav>
      </div>
      <form method="POST" action="{{ route('logout') }}">
        @csrf
        <button type="submit" class="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50">Keluar</button>
      </form>
    </aside>

    <div class="flex-1 flex flex-col min-w-0">
      @if (session('success'))
        <div class="m-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {{ session('success') }}
        </div>
      @endif
      @if (session('error'))
        <div class="m-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold">
          {{ session('error') }}
        </div>
      @endif

      <main class="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {{ $slot }}
      </main>
    </div>
  </div>
</body>
</html>
