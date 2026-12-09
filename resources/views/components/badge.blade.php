@props(['type' => 'tinggi', 'label' => null])

@php
  $styles = [
    'tinggi' => 'bg-emerald-100 text-emerald-800',
    'lunas' => 'bg-emerald-100 text-emerald-800',
    'sedang' => 'bg-amber-100 text-amber-800',
    'dp' => 'bg-amber-100 text-amber-800',
    'rendah' => 'bg-rose-100 text-rose-800',
    'belum' => 'bg-rose-100 text-rose-800',
    'tidak_dikenali' => 'bg-slate-200 text-slate-700',
  ];
  $labels = [
    'tinggi' => 'Tinggi',
    'sedang' => 'Sedang',
    'rendah' => 'Rendah',
    'tidak_dikenali' => 'Tidak Dikenali',
    'lunas' => 'Lunas',
    'dp' => 'DP',
    'belum' => 'Belum Bayar',
  ];
  $cls = $styles[$type] ?? 'bg-slate-100 text-slate-700';
  $text = $label ?? ($labels[$type] ?? $type);
@endphp

<span {{ $attributes->merge(['class' => "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold {$cls}"]) }}>
  @if(in_array($type, ['tinggi', 'lunas']))
    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
  @elseif(in_array($type, ['sedang', 'dp']))
    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
  @else
    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
  @endif
  <span>{{ $text }}</span>
</span>
