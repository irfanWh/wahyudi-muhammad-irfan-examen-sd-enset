import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Transfers, { TransferDialog } from './Transfers';

const persons = [{ id: 'benef-1', firstName: 'Sara', lastName: 'Alami', rib: '123456789012345678901234', personType: 'PHYSICAL' }];
const transfers = [
  { id: 'tx-1', beneficiaryId: 'benef-1', sourceRib: '123456789012345678901234', amount: 500, description: 'Test CQRS', type: 'NORMAL', status: 'PENDING', date: '2026-12-07T09:00:00Z' },
  { id: 'tx-2', beneficiaryId: 'benef-1', sourceRib: '123456789012345678901234', amount: 700, description: 'Déjà exécuté', type: 'INSTANT', status: 'EXECUTED', date: '2026-12-06T09:00:00Z' },
];

describe('écran des virements', () => {
  it('affiche les statuts métier et permet une transition depuis PENDING', () => {
    render(<Transfers beneficiaries={persons} transfers={transfers} loading={false}
      onNewTransfer={vi.fn()} onStatusTransfer={vi.fn()} />);
    expect(screen.getByText('Test CQRS')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'En attente' }));
    expect(screen.getByText('Test CQRS')).toBeInTheDocument();
    expect(screen.queryByText('Déjà exécuté')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Modifier/ }));
    expect(screen.getByRole('dialog', { name: 'Modifier le statut' })).toBeInTheDocument();
    expect(screen.getByText('Marquer exécuté')).toBeInTheDocument();
  });

  it('empêche la création à 100 DH côté interface', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'new' });
    render(<TransferDialog open onClose={vi.fn()} onCreate={create} beneficiaries={persons} onAddBeneficiary={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Choisir un bénéficiaire *'), { target: { value: 'benef-1' } });
    fireEvent.change(screen.getByLabelText('Montant *'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('RIB du compte débité *'), { target: { value: '123456789012345678901234' } });
    fireEvent.change(screen.getByLabelText('Motif du virement *'), { target: { value: 'Démonstration' } });
    fireEvent.click(screen.getByRole('button', { name: /Créer le virement/i }));
    expect(create).not.toHaveBeenCalled();
    expect(screen.getByText(/Montant entre 100,01/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Montant *'), { target: { value: '150.50' } });
    fireEvent.click(screen.getByRole('button', { name: /Créer le virement/i }));
    await waitFor(() => expect(create).toHaveBeenCalledWith({
      beneficiaryId: 'benef-1', sourceRib: '123456789012345678901234', amount: 150.5,
      description: 'Démonstration', type: 'NORMAL',
    }));
  });
});
