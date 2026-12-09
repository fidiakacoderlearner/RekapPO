<?php

return [
    'fuzzy_upper' => 0.85,
    'fuzzy_lower' => 0.65,
    'max_paste_bytes' => 204800,
    'units' => ['pcs', 'box', 'pack', 'toples', 'loyang', 'porsi', 'bungkus', 'kg', 'gram', 'cup'],
    'filler_words' => ['kak', 'min', 'mau', 'pesan', 'order', 'po', 'ya', 'tolong', 'minta', 'makasih', 'terima kasih', 'dong', 'nih'],
    'note_keywords' => ['alamat', 'kirim', 'antar', 'ambil', 'jam', 'tanggal', 'tanpa', 'extra', 'catatan', 'request'],
    'payment_keywords' => ['tf', 'transfer', 'sudah bayar', 'dp', 'lunas', 'bukti', 'qris', 'bca', 'bri', 'mandiri'],
    'system_message_patterns' => [
        '<Media tidak disertakan>',
        '<Media omitted>',
        'Pesan ini dihapus',
        'This message was deleted',
        'Pesan dan panggilan dienkripsi secara end-to-end',
    ],
];
