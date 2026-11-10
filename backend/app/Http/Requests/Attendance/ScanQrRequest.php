<?php

namespace App\Http\Requests\Attendance;

use Illuminate\Foundation\Http\FormRequest;

class ScanQrRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'qr_code' => ['required', 'string'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'akurasi_meter' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'qr_code.required' => 'QR Code wajib dipindai.',
            'latitude.required' => 'Koordinat latitude wajib dikirimkan.',
            'latitude.numeric' => 'Format latitude tidak valid.',
            'longitude.required' => 'Koordinat longitude wajib dikirimkan.',
            'longitude.numeric' => 'Format longitude tidak valid.',
        ];
    }
}
