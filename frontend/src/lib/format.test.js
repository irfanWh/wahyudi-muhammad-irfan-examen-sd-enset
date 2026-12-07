import { describe, expect, it } from 'vitest';
import { amountMAD, groupRib, isValidAmount, maskRib, personName, validateRib } from './format';

describe('validation des règles métier côté interface', () => {
  it('accepte un RIB numérique de 24 chiffres, sans en exposer la totalité à l’écran', () => {
    const rib = '123456789012345678901234';
    expect(validateRib(rib)).toBe(true);
    expect(validateRib('123456')).toBe(false);
    expect(validateRib('12345678901234567890123X')).toBe(false);
    expect(groupRib(rib)).toBe('1234 5678 9012 3456 7890 1234');
    expect(maskRib(rib)).not.toContain(rib);
    expect(maskRib(rib)).toContain('1234');
  });

  it('respecte le seuil strictement supérieur à 100 DH et le solde fictif', () => {
    for (const amount of ['100', '99.99', '-1', '0', '10000.01', '100.001', 'NaN', '']) {
      expect(isValidAmount(amount)).toBe(false);
    }
    for (const amount of ['100.01', '500', '500.5', '10000.00']) {
      expect(isValidAmount(amount)).toBe(true);
    }
  });

  it('affiche la monnaie MAD et le nom correctement', () => {
    expect(amountMAD(510)).toContain('510');
    expect(amountMAD(510)).toContain('DH');
    expect(personName({ firstName: 'Amine', lastName: 'Alami' })).toBe('Amine Alami');
  });
});
