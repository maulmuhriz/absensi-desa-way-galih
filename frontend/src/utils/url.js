/**
 * Helper to get absolute URL for storage files (images, PDFs, documents)
 */
export const getFullStorageUrl = (urlOrPath) => {
  if (!urlOrPath || typeof urlOrPath !== 'string') return '';

  const backendBase = (import.meta.env.VITE_API_BASE_URL || 'https://absensi-desa-way-galih-production.up.railway.app/api').replace(/\/api\/?$/, '');

  if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
    // If backend URL in database was saved with localhost, rewrite to current backend origin in production
    if (urlOrPath.includes('localhost') && window.location.hostname !== 'localhost') {
      return urlOrPath.replace(/^https?:\/\/localhost(:\d+)?/, backendBase);
    }
    return urlOrPath;
  }

  // Prepend backend host if it's a relative path like /storage/... or storage/...
  const cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${backendBase}${cleanPath}`;
};
