
import { useEffect, useState } from 'react'

function App() {
  const [status, setStatus] = useState('Memeriksa koneksi API...')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Server API memberikan respons gagal')
        }
        return response.json()
      })
      .then((result) => {
        setData(result)
        setStatus('Backend terhubung')
      })
      .catch(() => {
        setError('Tidak dapat terhubung ke Laravel API.')
        setStatus('Koneksi gagal')
      })
  }, [])

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        <p className="text-sm font-semibold text-blue-700">
          KANTOR DESA WAY GALIH
        </p>

        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Sistem Absensi Pegawai
        </h1>

        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <p className="font-semibold text-slate-800">
            Status koneksi: {status}
          </p>

          {data && (
            <div className="mt-3 text-sm text-slate-600">
              <p>{data.message}</p>
              <p>{data.application}</p>
            </div>
          )}

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}
        </div>
      </section>
    </main>
  )
}

export default App
