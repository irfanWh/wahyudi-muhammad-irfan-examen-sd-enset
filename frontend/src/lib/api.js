import { accessToken } from '../auth/keycloak.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  const token = await accessToken();
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { ...JSON_HEADERS, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    });
  } catch {
    throw new ApiError(
      'Connexion impossible avec les services. Vérifiez que Gateway est démarrée sur le port 8888.',
    );
  }

  let payload;
  const raw = await response.text();
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = raw;
  }

  if (!response.ok) {
    const backendMessage = payload && typeof payload === 'object'
      ? (payload.error || payload.message || payload.detail)
      : null;
    const fallback = response.status === 401
      ? 'Session non authentifiée ou expirée. Reconnectez-vous via Keycloak.'
      : response.status === 403
        ? 'Accès refusé : rôle OPERATOR requis pour modifier les données.'
        : response.status === 503
      ? 'Service temporairement indisponible. Vérifiez la connexion à Gateway et à ses microservices.'
      : response.status === 404
        ? 'Élément introuvable.'
        : 'Une erreur est survenue lors de la requête.';
    throw new ApiError(
      typeof backendMessage === 'string' && backendMessage !== 'Service Unavailable'
        ? backendMessage : fallback,
      response.status,
    );
  }
  return payload;
}

const jsonBody = (data) => ({ body: JSON.stringify(data) });

export const bankApi = {
  beneficiaries: () => request('/queries/beneficiaries'),
  beneficiary: (id) => request(`/queries/beneficiaries/${encodeURIComponent(id)}`),
  createBeneficiary: (data) => request('/commands/beneficiaries', {
    method: 'POST', ...jsonBody(data),
  }),

  transfers: () => request('/queries/transfers'),
  transfer: (id) => request(`/queries/transfers/${encodeURIComponent(id)}`),
  createTransfer: (data) => request('/commands/transfers', {
    method: 'POST', ...jsonBody(data),
  }),
  updateTransferStatus: (id, status) => request(
    `/commands/transfers/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', ...jsonBody({ status }) },
  ),

  chatbotTools: () => request('/api/chat/tools'),
  askAssistant: (message) => request('/api/chat', {
    method: 'POST', ...jsonBody({ message }),
  }),
};

/** Query projections are eventually consistent; avoid displaying stale state. */
export async function waitForProjection(read, match, { tries = 20, delay = 220 } = {}) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const value = await read();
      if (match(value)) return true;
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  return false;
}
