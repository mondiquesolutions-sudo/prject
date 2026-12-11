import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const KEY = 'pm.apiUrl';

// Default API URL:
//  1. EXPO_PUBLIC_API_URL if provided
//  2. In dev, the machine running Metro (same host, port 4000) so a phone on the LAN just works
//  3. localhost (web / emulator)
function defaultUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && Platform.OS !== 'web') return `http://${host}:4000`;
  if (Platform.OS === 'android') return 'http://10.0.2.2:4000';
  return 'http://localhost:4000';
}

let baseUrl = defaultUrl();

export async function loadBaseUrl() {
  const saved = await AsyncStorage.getItem(KEY);
  if (saved) baseUrl = saved;
  return baseUrl;
}

export async function setBaseUrl(url) {
  baseUrl = url.replace(/\/+$/, '');
  await AsyncStorage.setItem(KEY, baseUrl);
}

export const getBaseUrl = () => baseUrl;

async function request(method, path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  } catch (e) {
    if (e.name === 'AbortError' || e.message === 'Network request failed' || e instanceof TypeError) {
      throw new Error(`Cannot reach server at ${baseUrl}`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

const qs = (p = {}) => {
  const s = Object.entries(p).filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return s ? `?${s}` : '';
};

export const api = {
  meta: () => request('GET', '/meta'),
  projects: () => request('GET', '/projects'),
  tasks: (filters) => request('GET', `/tasks${qs(filters)}`),
  createTask: (t) => request('POST', '/tasks', t),
  updateTask: (id, t) => request('PUT', `/tasks/${id}`, t),
  deleteTask: (id) => request('DELETE', `/tasks/${id}`),
  stats: (project) => request('GET', `/stats${qs({ project })}`),
};
