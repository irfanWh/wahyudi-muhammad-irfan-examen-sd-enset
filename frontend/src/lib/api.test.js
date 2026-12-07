import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, bankApi, waitForProjection } from './api';

afterEach(() => { vi.unstubAllGlobals(); });

const mock = (data, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => JSON.stringify(data),
});

describe('API Gateway', () => {
  it('envoie les commandes vers la passerelle et normalise les réponses', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mock({ id: 'demo-id' }, 201));
    vi.stubGlobal('fetch', fetchSpy);
    const result = await bankApi.createBeneficiary({
      firstName: 'Sara', lastName: 'Benali', rib: '123456789012345678901234', personType: 'PHYSICAL',
    });
    expect(result).toEqual({ id: 'demo-id' });
    expect(fetchSpy).toHaveBeenCalledWith('/commands/beneficiaries',
      expect.objectContaining({ method: 'POST' }));
  });

  it('transforme les erreurs métier en message lisible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mock({ error: 'Solde insuffisant' }, 400)));
    await expect(bankApi.createTransfer({ amount: 500 }))
      .rejects.toMatchObject({ name: 'ApiError', status: 400, message: 'Solde insuffisant' });
  });

  it('signale une passerelle inaccessible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(bankApi.transfers()).rejects.toBeInstanceOf(ApiError);
  });

  it('attend une projection CQRS différée sans inventer de succès', async () => {
    const read = vi.fn().mockRejectedValueOnce(new ApiError('Introuvable', 404))
      .mockResolvedValueOnce({ status: 'PENDING' })
      .mockResolvedValueOnce({ status: 'EXECUTED' });
    const done = await waitForProjection(read, (value) => value.status === 'EXECUTED', { tries: 3, delay: 1 });
    expect(done).toBe(true);
    expect(read).toHaveBeenCalledTimes(3);
  });
});
