/**
 * API configuration for the ShieldAI backend.
 *
 * The backend is permanently deployed on Render.com.
 * FALLBACK_IP points to the permanent cloud URL — no tunnel required.
 *
 * How it works:
 *  - In LAN mode  (`expo start`)         → Constants.expoConfig.hostUri is
 *    "192.168.x.x:8081". We strip the port and attach :3000.
 *  - In Tunnel / production builds       → hostUri is null. Falls back to
 *    FALLBACK_IP (permanent Render.com deployment).
 */

import Constants from 'expo-constants';

/**
 * Permanent backend URL — deployed on Render.com.
 * This never changes, so the APK never needs to be rebuilt due to URL changes.
 */
const FALLBACK_IP = 'https://shieldai-backend-22l6.onrender.com';


const BACKEND_PORT = 3000;

/**
 * Extracts the host machine's LAN IP from the Expo debugger host string.
 * Returns null when running through a tunnel (ngrok / exp.direct) or in prod.
 */
function detectLanHost(): string | null {
  // hostUri is available in Expo Go and dev builds.
  const rawHost: string | undefined | null =
    (Constants.expoConfig as any)?.hostUri ??
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ??
    (Constants as any).manifest?.debuggerHost;

  if (!rawHost) return null;

  // Strip the Metro port, e.g. "10.190.35.65:8081" → "10.190.35.65"
  const host = rawHost.split(':')[0];

  // Reject ngrok / exp.direct tunnel hostnames — they aren't the local IP.
  if (
    !host ||
    host.includes('ngrok') ||
    host.includes('exp.direct') ||
    host.includes('tunnel') ||
    host === 'localhost' ||
    host === '127.0.0.1'
  ) {
    return null;
  }

  return host;
}

const backendHost = detectLanHost() ?? FALLBACK_IP;

export const API_BASE_URL = backendHost.startsWith('http')
  ? backendHost.replace(/\/$/, '')
  : `http://${backendHost}:${BACKEND_PORT}`;

/** Network timeout in milliseconds (60 seconds). */
export const TIMEOUT_MS = 60_000;

