import Keycloak from 'keycloak-js';

const enabled = import.meta.env.VITE_AUTH_ENABLED === 'true';
let client = null;

function identity() {
  if (!enabled) return null;
  if (!client) {
    client = new Keycloak({
      url: import.meta.env.VITE_KEYCLOAK_URL || 'http://127.0.0.1:8090',
      realm: 'enset-banking',
      clientId: 'nova-banking',
    });
  }
  return client;
}

export async function initializeIdentity() {
  if (!enabled) return true;
  const kc = identity();
  return kc.init({
    onLoad: 'login-required',
    pkceMethod: 'S256',
    checkLoginIframe: false,
    responseMode: 'query',
  });
}

export async function accessToken() {
  if (!enabled) return null;
  const kc = identity();
  if (!kc.authenticated) throw new Error('Session expirée. Veuillez vous reconnecter.');
  try {
    await kc.updateToken(30);
  } catch {
    await kc.login();
    throw new Error('Votre session a expiré.');
  }
  return kc.token;
}

export function canOperate() {
  return !enabled || !!identity()?.realmAccess?.roles?.includes('OPERATOR');
}
export function signedInName() {
  if (!enabled) return 'Démonstration';
  return identity()?.tokenParsed?.preferred_username || 'Utilisateur';
}
export function isIdentityEnabled() { return enabled; }
export function signOut() { return identity()?.logout({ redirectUri: window.location.origin + '/' }); }
