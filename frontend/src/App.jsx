import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X, AlertCircle } from 'lucide-react';
import { Sidebar, Topbar } from './components/Shell';
import { ErrorBanner } from './components/UI';
import { bankApi, waitForProjection } from './lib/api';
import { canOperate, signOut, signedInName, isIdentityEnabled } from './auth/keycloak.js';
import { useBankData } from './hooks/useBankData';
import Dashboard from './pages/Dashboard';
import Beneficiaries, { BeneficiaryDialog } from './pages/Beneficiaries';
import Transfers, { TransferDialog } from './pages/Transfers';
import Assistant from './pages/Assistant';

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [beneficiaryDialog, setBeneficiaryDialog] = useState(false);
  const [transferDialog, setTransferDialog] = useState(false);
  const [toast, setToast] = useState(null);
  const { beneficiaries, transfers, loading, error, refresh } = useBankData();

  const notify = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [page]);

  const createBeneficiary = async (data) => {
    const created = await bankApi.createBeneficiary(data);
    const visible = await waitForProjection(() => bankApi.beneficiary(created.id), (p) => p?.id === created.id);
    refresh();
    notify(visible ? 'Bénéficiaire enregistré avec succès.' : 'Bénéficiaire créé. Sa mise à jour peut prendre quelques instants.');
    return created;
  };

  const createTransfer = async (data) => {
    const created = await bankApi.createTransfer(data);
    const visible = await waitForProjection(() => bankApi.transfer(created.id), (p) => p?.id === created.id);
    refresh();
    notify(visible ? 'Virement créé et placé en attente.' : 'Virement créé. Sa projection est encore en cours.');
    return created;
  };

  const changeStatus = async (id, status) => {
    await bankApi.updateTransferStatus(id, status);
    const visible = await waitForProjection(() => bankApi.transfer(id), (p) => p?.status === status);
    refresh();
    notify(visible ? 'Statut du virement mis à jour.' : 'Changement accepté, actualisation des données en cours.');
  };

  const requireOperator = () => {
    if (canOperate()) return true;
    notify('Accès réservé aux comptes OPERATOR.', 'error');
    return false;
  };
  const openNewTransfer = () => { setMenuOpen(false); if (requireOperator()) setTransferDialog(true); };
  const openNewBeneficiary = () => { setMenuOpen(false); if (requireOperator()) setBeneficiaryDialog(true); };

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} mobileOpen={menuOpen} setMobileOpen={setMenuOpen}
        onNewTransfer={openNewTransfer} canWrite={canOperate()} />
      <div className="workspace">
        <Topbar page={page} mobileMenu={() => setMenuOpen(true)}
          onNewTransfer={openNewTransfer} online={!error && !loading} loading={loading}
          canWrite={canOperate()} username={signedInName()} onLogout={isIdentityEnabled() ? signOut : null} />
        <main id="main-content">
          {error && <div className="global-error"><ErrorBanner message={error} onRetry={refresh} /></div>}
          {page === 'dashboard' && <Dashboard beneficiaries={beneficiaries} transfers={transfers}
            loading={loading} setPage={setPage} onNewTransfer={openNewTransfer}
            onNewBeneficiary={openNewBeneficiary} />}
          {page === 'beneficiaries' && <Beneficiaries beneficiaries={beneficiaries} loading={loading}
            onNewBeneficiary={openNewBeneficiary} onNotify={notify} />}
          {page === 'transfers' && <Transfers beneficiaries={beneficiaries} transfers={transfers}
            loading={loading} onNewTransfer={openNewTransfer} onStatusTransfer={changeStatus} />}
          {page === 'assistant' && <Assistant onNavigate={setPage} />}
        </main>
        <footer className="workspace-footer">
          <span>© 2026 Nova Banking · Application de démonstration ENSET</span>
          <span>CQRS · Event Sourcing · MCP</span>
        </footer>
      </div>

      <BeneficiaryDialog open={beneficiaryDialog} onClose={() => setBeneficiaryDialog(false)}
        onCreate={createBeneficiary} />
      <TransferDialog open={transferDialog} onClose={() => setTransferDialog(false)}
        onCreate={createTransfer} beneficiaries={beneficiaries}
        onAddBeneficiary={() => setBeneficiaryDialog(true)} />

      {toast && <div className={`toast toast--${toast.type}`} role="status">
        <span>{toast.type === 'error' ? <AlertCircle size={20}/> : <CheckCircle2 size={20}/>}</span>
        <p>{toast.message}</p>
        <button className="icon-button" onClick={() => setToast(null)} aria-label="Fermer la notification"><X size={17}/></button>
      </div>}
    </div>
  );
}
