import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

const IPV4_OR_LOCAL_HOST = /^(?:(?:\d{1,3}\.){3}\d{1,3}|localhost)$/;

function parseHostCandidate(rawUri?: string | null): string | null {
  if (!rawUri) return null;
  const withoutProtocol = rawUri.replace(/^[a-z]+:\/\//i, '');
  const host = withoutProtocol.split('/')[0]?.split(':')[0]?.trim() ?? '';
  return IPV4_OR_LOCAL_HOST.test(host) ? host : null;
}

function extractDevHost(): string | null {
  const scriptUrl: string | undefined =
    NativeModules?.SourceCode?.getConstants?.()?.scriptURL ??
    NativeModules?.SourceCode?.scriptURL;

  const candidates = [
    scriptUrl,
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.manifest2?.extra?.expoGo?.debuggerHost,
    Constants.experienceUrl,
    Constants.linkingUri,
  ];

  for (const candidate of candidates) {
    const host = parseHostCandidate(candidate);
    if (host) return host;
  }
  return null;
}

function extractPortAndBasePath(envUrl?: string): { port: string; basePath: string } {
  if (!envUrl) return { port: '3000', basePath: '/api/v1' };
  try {
    const parsed = new URL(envUrl);
    return {
      port: parsed.port || '3000',
      basePath: parsed.pathname.replace(/\/$/, '') || '/api/v1',
    };
  } catch {
    return { port: '3000', basePath: '/api/v1' };
  }
}

/**
 * Resolves the backend API base URL.
 * In native dev builds (Expo Go / dev client), prefers the host the bundle was
 * actually loaded from (SourceCode.scriptURL / Metro hostUri) so switching Wi-Fi
 * works without editing .env, unless EXPO_PUBLIC_API_URL is an HTTPS endpoint.
 */
export function getApiBaseUrl(): string | undefined {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '') || undefined;

  if (__DEV__ && Platform.OS !== 'web') {
    const isExplicitRemote = Boolean(envUrl && /^https:\/\//i.test(envUrl));
    if (!isExplicitRemote) {
      const devHost = extractDevHost();
      if (devHost) {
        const { port, basePath } = extractPortAndBasePath(envUrl);
        return `http://${devHost}:${port}${basePath}`;
      }
    }
  }

  return envUrl;
}
