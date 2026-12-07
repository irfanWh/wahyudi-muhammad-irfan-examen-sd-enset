import { useCallback, useEffect, useState } from 'react';
import { bankApi } from '../lib/api';

export function useBankData() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');

  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([bankApi.beneficiaries(), bankApi.transfers()])
      .then(([peopleResult, transferResult]) => {
        if (!active) return;
        const errors = [];
        if (peopleResult.status === 'fulfilled') {
          setBeneficiaries(Array.isArray(peopleResult.value) ? peopleResult.value : []);
        } else {
          errors.push(peopleResult.reason?.message || 'Bénéficiaires indisponibles');
        }
        if (transferResult.status === 'fulfilled') {
          setTransfers(Array.isArray(transferResult.value) ? transferResult.value : []);
        } else {
          errors.push(transferResult.reason?.message || 'Virements indisponibles');
        }
        setError(errors.join(' '));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [refreshKey]);

  return { beneficiaries, transfers, loading, error, refresh };
}
