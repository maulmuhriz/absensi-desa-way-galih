<?php

namespace App\Http\Requests\Attendance;

use Illuminate\Foundation\Http\FormRequest;

class TugasLuarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'deskripsi' => ['required', 'string', 'min:5', 'max:1000'],
            'foto_kegiatan' => ['nullable', 'file', 'image', 'mimes:jpeg,png,jpg,webp', 'max:5120'], // Max 5MB
            'surat_tugas' => ['nullable', 'file', 'mimes:jpeg,png,jpg,pdf', 'max:5120'],
            'foto_depan' => ['nullable', 'file', 'image', 'mimes:jpeg,png,jpg,webp', 'max:5120'],
            'foto_belakang' => ['nullable', 'file', 'image', 'mimes:jpeg,png,jpg,webp', 'max:5120'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'akurasi_meter' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'deskripsi.required' => 'Keterangan/deskripsi tugas luar wajib diisi.',
            'deskripsi.min' => 'Deskripsi tugas luar minimal 5 karakter.',
            'foto_kegiatan.image' => 'File foto kegiatan harus berupa format gambar valid.',
            'foto_kegiatan.max' => 'Ukuran file foto kegiatan maksimal 5MB.',
            'surat_tugas.max' => 'Ukuran file surat tugas maksimal 5MB.',
        ];
    }
}
