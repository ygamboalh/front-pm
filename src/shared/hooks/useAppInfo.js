import { useEffect, useState } from 'react';

let cachedInfo = null;
let pendingRequest = null;

function loadAppInfo() {
  if (cachedInfo) return Promise.resolve(cachedInfo);

  if (!pendingRequest) {
    pendingRequest = fetch('/app-info.json', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((info) => {
        cachedInfo = info;
        pendingRequest = null;
        return info;
      });
  }

  return pendingRequest;
}

/**
 * Lee el tamaño aproximado de la PWA generado en el build (`app-info.json`).
 * Devuelve null si el archivo no está disponible (por ejemplo en desarrollo).
 */
export function useAppInfo() {
  const [info, setInfo] = useState(cachedInfo);

  useEffect(() => {
    let active = true;

    loadAppInfo().then((data) => {
      if (active) setInfo(data);
    });

    return () => {
      active = false;
    };
  }, []);

  return info;
}
