import { useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';

type HealthStatus = 'checking' | 'connected' | 'error';

interface CachedHealth {
  status: HealthStatus;
  detail: string;
  checkedAt: number;
}

const HEALTH_CACHE_TTL_MS = 30_000;
let cachedHealth: CachedHealth | null = null;
let inFlightCheck: Promise<CachedHealth> | null = null;

async function probeBackend(): Promise<CachedHealth> {
  if (cachedHealth && Date.now() - cachedHealth.checkedAt < HEALTH_CACHE_TTL_MS) {
    return cachedHealth;
  }
  if (inFlightCheck) {
    return inFlightCheck;
  }

  inFlightCheck = apiClient
    .get('/auth/profile.php', { params: { user_id: 1 } })
    .then((res) => {
      const next: CachedHealth = res.data?.success
        ? { status: 'connected', detail: 'PHP backend + MySQL reachable', checkedAt: Date.now() }
        : { status: 'error', detail: 'Unexpected response from PHP backend', checkedAt: Date.now() };
      cachedHealth = next;
      return next;
    })
    .catch((err: Error) => {
      const next: CachedHealth = { status: 'error', detail: err.message, checkedAt: Date.now() };
      cachedHealth = next;
      return next;
    })
    .finally(() => {
      inFlightCheck = null;
    });

  return inFlightCheck;
}

/**
 * Checks PHP backend reachability with 30s TTL caching and in-flight request deduplication.
 */
export function useBackendHealth() {
  const [state, setState] = useState<{ status: HealthStatus; detail: string }>(() =>
    cachedHealth && Date.now() - cachedHealth.checkedAt < HEALTH_CACHE_TTL_MS
      ? { status: cachedHealth.status, detail: cachedHealth.detail }
      : { status: 'checking', detail: '' }
  );

  useEffect(() => {
    let active = true;
    void probeBackend().then((res) => {
      if (active) {
        setState({ status: res.status, detail: res.detail });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
