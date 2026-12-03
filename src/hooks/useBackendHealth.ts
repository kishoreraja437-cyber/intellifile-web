import { useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';

export function useBackendHealth() {
  const [status, setStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [detail, setDetail] = useState<string>('');

  useEffect(() => {
    let active = true;
    apiClient
      .get('/auth/profile.php', { params: { user_id: 1 } })
      .then((res) => {
        if (!active) return;
        if (res.data?.success) {
          setStatus('connected');
          setDetail('PHP backend + MySQL reachable');
        } else {
          setStatus('error');
          setDetail('Unexpected response from PHP backend');
        }
      })
      .catch((err: Error) => {
        if (!active) return;
        setStatus('error');
        setDetail(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  return { status, detail };
}
