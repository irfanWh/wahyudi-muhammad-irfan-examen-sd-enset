import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Beneficiaries, { BeneficiaryDialog } from './Beneficiaries';

const people = [
  { id: '1', firstName: 'Amine', lastName: 'Alami', rib: '123456789012345678901234', personType: 'PHYSICAL' },
  { id: '2', firstName: 'Noura', lastName: 'Studio', rib: '123456789012345678904444', personType: 'LEGAL' },
];

describe('écran des bénéficiaires', () => {
  it('recherche et filtre les vraies entrées', () => {
    render(<Beneficiaries beneficiaries={people} loading={false} onNewBeneficiary={vi.fn()} onNotify={vi.fn()} />);
    expect(screen.getByText('Amine Alami')).toBeInTheDocument();
    expect(screen.getByText('Noura Studio')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Rechercher un bénéficiaire'), { target: { value: 'amine' } });
    expect(screen.getByText('Amine Alami')).toBeInTheDocument();
    expect(screen.queryByText('Noura Studio')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Rechercher un bénéficiaire'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Entreprises' }));
    expect(screen.queryByText('Amine Alami')).not.toBeInTheDocument();
    expect(screen.getByText('Noura Studio')).toBeInTheDocument();
  });

  it('refuse un RIB invalide et enregistre les valeurs valides', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'new-id' });
    render(<BeneficiaryDialog open onClose={vi.fn()} onCreate={create} />);
    fireEvent.change(screen.getByLabelText('Prénom *'), { target: { value: 'Sara' } });
    fireEvent.change(screen.getByLabelText('Nom *'), { target: { value: 'Benali' } });
    fireEvent.change(screen.getByLabelText('RIB du bénéficiaire *'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer le bénéficiaire/i }));
    expect(screen.getByText(/exactement 24 chiffres/)).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('RIB du bénéficiaire *'),
      { target: { value: '123456789012345678901234' } });
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer le bénéficiaire/i }));
    await waitFor(() => expect(create).toHaveBeenCalledWith({
      firstName: 'Sara', lastName: 'Benali',
      rib: '123456789012345678901234', personType: 'PHYSICAL',
    }));
  });
});
