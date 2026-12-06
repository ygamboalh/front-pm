import axios from 'axios';
import { useAuthStore } from '@/features/auth/store/authStore';

/**
 * Normaliza la URL del backend.
 *
 * Un valor sin protocolo (p. ej. `mi-api.up.railway.app`) haría que axios lo
 * tratara como una ruta RELATIVA y las peticiones acabarían en el dominio del
 * frontend (`https://front/admin/...`), devolviendo 404. Aquí se fuerza https.
 */
function normalizeApiUrl(value) {
  const raw = String(value ?? '').trim();

  if (!raw) return 'http://localhost:1337';

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  return withProtocol.replace(/\/+$/, '');
}

export const API_URL = normalizeApiUrl(import.meta.env.VITE_API_URL);

// El backend en Railway duerme cuando no recibe tráfico. El primer request
// tras el cold start puede tardar bastante o devolver un 502 mientras arranca.
const REQUEST_TIMEOUT = 60000;
const COLD_START_RETRY_DELAY = 4000;
const COLD_START_MAX_ATTEMPTS = 2;

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 502/503/504 => el servicio está arrancando (cold start de Railway/Render). */
function isColdStartError(error) {
  const status = error?.response?.status;
  if (status === 502 || status === 503 || status === 504) return true;
  return error?.code === 'ECONNABORTED' || error?.code === 'ERR_NETWORK';
}

/** Solo se reintentan lecturas: repetir un POST podría duplicar registros. */
function isRetryableRequest(config) {
  const method = String(config?.method ?? 'get').toLowerCase();
  return method === 'get' || method === 'head';
}

export const strapiClient = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT,
  withCredentials: true,
});

// Cliente separado para el refresh: no pasa por los interceptores y así se
// evita cualquier bucle de reintentos.
const refreshClient = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT,
  withCredentials: true,
});

let refreshPromise = null;

function isAuthEndpoint(url = '') {
  return url.includes('/api/auth/local') || url.includes('/api/auth/refresh');
}

/**
 * Strapi (jwtManagement: 'refresh') emite access tokens de corta duración y
 * guarda el refresh token en una cookie httpOnly. Aquí se renueva el access
 * token compartiendo una única petición entre todos los 401 concurrentes.
 */
function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/api/auth/refresh')
      .then(({ data }) => {
        const token = data?.jwt;
        if (!token) throw new Error('No se pudo renovar la sesión');
        useAuthStore.getState().setToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

strapiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

strapiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const original = error.config;
    const url = original?.url ?? '';

    // Reintento único si el backend estaba arrancando (cold start).
    if (original && isColdStartError(error) && isRetryableRequest(original)) {
      const attempts = original._coldStartAttempts ?? 0;

      if (attempts < COLD_START_MAX_ATTEMPTS) {
        original._coldStartAttempts = attempts + 1;
        await sleep(COLD_START_RETRY_DELAY * (attempts + 1));
        return strapiClient(original);
      }
    }

    if (status === 401 && original && !original._retry && !isAuthEndpoint(url)) {
      original._retry = true;

      return refreshAccessToken()
        .then((token) => {
          original.headers = {
            ...original.headers,
            Authorization: `Bearer ${token}`,
          };
          return strapiClient(original);
        })
        .catch(() => {
          useAuthStore.getState().clearSession();
          return Promise.reject(error);
        });
    }

    if (status === 401 && !isAuthEndpoint(url)) {
      useAuthStore.getState().clearSession();
    }

    return Promise.reject(error);
  },
);

/**
 * Extrae un mensaje legible de los distintos formatos de error de Strapi.
 */
export function getApiErrorMessage(error, fallback = 'Ha ocurrido un error inesperado') {
  const data = error?.response?.data;
  const message = data?.error?.message || data?.message || error?.message;

  if (typeof message === 'string' && message.trim()) {
    return message;
  }

  const details = data?.error?.details?.errors;
  if (Array.isArray(details) && details.length > 0) {
    return details.map((item) => item.message || item.path).join('. ');
  }

  return fallback;
}
