/**
 * Helper to get absolute URL for storage files (images, PDFs, documents)
 */
export const getFullStorageUrl = (urlOrPath) => {
  if (!urlOrPath || typeof urlOrPath !== 'string') return '';

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'https://absensi-desa-way-galih-production.up.railway.app/api';
  const backendBase = apiBase.replace(/\/api\/?$/, '');

  // Return base64 or blob as is
  if (urlOrPath.startsWith('data:') || urlOrPath.startsWith('blob:')) {
    return urlOrPath;
  }

  // Handle localhost/127.0.0.1 in stored URLs (e.g., default Laravel APP_URL)
  if (urlOrPath.includes('://localhost') || urlOrPath.includes('://127.0.0.1')) {
    const storageIndex = urlOrPath.indexOf('/storage/');
    if (storageIndex !== -1) {
      return `${backendBase}${urlOrPath.substring(storageIndex)}`;
    }
    const match = urlOrPath.match(/^https?:\/\/[^\/]+(\/.*)$/);
    if (match && match[1]) {
      return `${backendBase}${match[1]}`;
    }
  }

  // If already an absolute HTTPS/HTTP external URL (not localhost)
  if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
    return urlOrPath;
  }

  // Relative storage path: ensure /storage/ prefix
  let cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  if (!cleanPath.startsWith('/storage/')) {
    cleanPath = `/storage${cleanPath}`;
  }

  return `${backendBase}${cleanPath}`;
};
