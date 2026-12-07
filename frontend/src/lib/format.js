export const PERSON_LABELS = {
  PHYSICAL: 'Personne physique',
  LEGAL: 'Personne morale',
};

export const TRANSFER_LABELS = {
  NORMAL: 'Normal',
  INSTANT: 'Instantané',
};

export const STATUS_LABELS = {
  PENDING: 'En attente',
  EXECUTED: 'Exécuté',
  REJECTED: 'Rejeté',
  CANCELED: 'Annulé',
};

export function amountMAD(amount) {
  return new Intl.NumberFormat('fr-MA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0)) + ' DH';
}

export function shortDate(date) {
  if (!date) return '—';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.valueOf())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(parsed);
}

export function fullDate(date) {
  if (!date) return '—';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.valueOf())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(parsed);
}

export function personName(person) {
  return [person?.firstName, person?.lastName].filter(Boolean).join(' ') || 'Bénéficiaire inconnu';
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('');
}

export function maskRib(rib = '') {
  const raw = String(rib).replace(/\D/g, '');
  if (!raw) return '—';
  return `•••• •••• •••• ${raw.slice(-4)}`;
}

export function groupRib(rib = '') {
  return String(rib).replace(/\D/g, '').slice(0, 24).replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export function validateRib(rib) {
  return /^\d{24}$/.test(String(rib || '').replace(/\s/g, ''));
}

export function isValidAmount(value) {
  if (value === '' || value == null) return false;
  const text = String(value);
  const parsed = Number(text);
  return Number.isFinite(parsed) && parsed > 100 && parsed <= 10000
    && /^\d+(?:\.\d{1,2})?$/.test(text);
}

export function statusTone(status) {
  return {
    PENDING: 'pending', EXECUTED: 'success', REJECTED: 'danger', CANCELED: 'neutral',
  }[status] || 'neutral';
}
