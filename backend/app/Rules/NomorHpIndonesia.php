<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Validasi & normalisasi nomor HP / WhatsApp Indonesia.
 *
 * Sebelumnya kolom no_hp hanya divalidasi `nullable|string|max:30`, sehingga
 * nilai seperti "0812", "abcdefghij", atau 30 digit angka semuanya lolos.
 *
 * Aturan yang dipakai (nomor seluler Indonesia):
 * - Setelah normalisasi, panjang harus 10-13 digit.
 * - Harus diawali kode operator seluler yang valid (08xx).
 * - Hanya boleh berisi digit setelah normalisasi.
 *
 * Normalisasi yang diterima:
 *   "0812-3456-7890"  -> "081234567890"
 *   "0812 3456 7890"  -> "081234567890"
 *   "+62 812-3456-7890" -> "081234567890"
 *   "6281234567890"   -> "081234567890"
 */
class NomorHpIndonesia implements ValidationRule
{
    /**
     * Prefix operator seluler Indonesia (tanpa angka 0 di depan).
     * 81x = Telkomsel, 82x = Telkomsel/Indosat, 83x = AXIS/Indosat,
     * 85x = Telkomsel, 87x = Indosat, 88x = Smartfren, 89x = Tri.
     */
    private const PREFIX_SELULER = ['81', '82', '83', '85', '87', '88', '89'];

    public const MIN_DIGIT = 10;
    public const MAX_DIGIT = 13;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // Nilai kosong diperbolehkan; gunakan 'nullable' di aturan validasi.
        if ($value === null || $value === '') {
            return;
        }

        if (!is_string($value) && !is_numeric($value)) {
            $fail('Nomor HP / WhatsApp harus berupa teks.');
            return;
        }

        $asli = (string) $value;

        // Tolak karakter selain digit, spasi, tanda hubung, titik, kurung, dan '+'.
        if (preg_match('/[^0-9+\s\-\.\(\)]/', $asli)) {
            $fail('Nomor HP / WhatsApp hanya boleh berisi angka (contoh: 0812-3456-7890).');
            return;
        }

        $digit = self::normalisasi($asli);

        if ($digit === '') {
            $fail('Nomor HP / WhatsApp tidak valid.');
            return;
        }

        if (strlen($digit) < self::MIN_DIGIT || strlen($digit) > self::MAX_DIGIT) {
            $fail(sprintf(
                'Nomor HP / WhatsApp harus terdiri dari %d-%d digit angka (saat ini %d digit).',
                self::MIN_DIGIT,
                self::MAX_DIGIT,
                strlen($digit)
            ));
            return;
        }

        // Harus diawali 08 diikuti prefix operator yang dikenal.
        if (!str_starts_with($digit, '08')) {
            $fail('Nomor HP / WhatsApp harus diawali 08 (contoh: 081234567890).');
            return;
        }

        // Nomor sudah dalam bentuk 08xxxxxxxxxx, sehingga kode operator
        // adalah dua digit setelah angka 0 (contoh: 0812... -> "81").
        $prefix = substr($digit, 1, 2);
        if (!in_array($prefix, self::PREFIX_SELULER, true)) {
            $fail('Nomor HP / WhatsApp tidak menggunakan kode operator seluler yang valid.');
        }
    }

    /**
     * Normalisasi nomor ke bentuk baku "08xxxxxxxxxx".
     */
    public static function normalisasi(?string $value): string
    {
        if ($value === null) {
            return '';
        }

        // Sisakan digit saja.
        $digit = preg_replace('/\D/', '', $value);

        if ($digit === '' || $digit === null) {
            return '';
        }

        // +62 / 62 -> 0
        if (str_starts_with($digit, '62')) {
            $digit = '0' . substr($digit, 2);
        }

        return $digit;
    }
}
