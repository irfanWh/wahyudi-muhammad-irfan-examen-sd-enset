import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowDownUp, ArrowRight, ArrowUpRight, Check, CheckCheck, CircleDot,
  Clock3, FileCheck2, Plus, Search, Send, ShieldCheck, UserRound, XCircle,
} from 'lucide-react';
import { amountMAD, fullDate, groupRib, isValidAmount, maskRib, personName, shortDate, TRANSFER_LABELS, validateRib } from '../lib/format';
import { Avatar, Badge, Button, EmptyState, Field, LoadingState, Modal, PageIntro } from '../components/UI';

const INITIAL_TRANSFER = { beneficiaryId: '', sourceRib: '', amount: '', description: '', type: 'NORMAL' };
const FILTERS = [['ALL', 'Tous les virements'], ['PENDING', 'En attente'], ['EXECUTED', 'Exécutés'], ['REJECTED', 'Rejetés'], ['CANCELED', 'Annulés']];
const ACTIONS = [
  { id: 'EXECUTED', label: 'Marquer exécuté', icon: CheckCheck },
  { id: 'REJECTED', label: 'Rejeter', icon: XCircle },
  { id: 'CANCELED', label: 'Annuler', icon: Clock3 },
];

export function TransferDialog({ open, onClose, onCreate, beneficiaries, onAddBeneficiary }) {
  const [form, setForm] = useState(INITIAL_TRANSFER);
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setForm(INITIAL_TRANSFER); setAttempted(false); setSubmitting(false); setError(''); } }, [open]);
  const update = (key, value) => { setForm((v) => ({ ...v, [key]: value })); setError(''); };
  const selectedBeneficiary = beneficiaries.find((p) => p.id === form.beneficiaryId);
  const valid = !!selectedBeneficiary && validateRib(form.sourceRib) && isValidAmount(form.amount)
    && !!form.description.trim() && form.description.trim().length <= 500;

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      await onCreate({
        beneficiaryId: form.beneficiaryId, sourceRib: form.sourceRib,
        amount: Number(form.amount), description: form.description.trim(), type: form.type,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Impossible de créer le virement.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { if (!submitting) onClose(); }} title="Nouveau virement"
      eyebrow="GESTION DES VIREMENTS" description="Renseignez les informations de votre opération de démonstration."
      className="modal--wide">
      {beneficiaries.length === 0 ? (
        <div className="modal-no-beneficiary">
          <span className="modal-no-beneficiary__icon"><UserRound size={26}/></span>
          <h3>Commençons par un bénéficiaire</h3>
          <p>Pour effectuer un virement, ajoutez d’abord une personne ou une entreprise à votre répertoire.</p>
          <Button icon={Plus} onClick={() => { onClose(); onAddBeneficiary(); }}>Ajouter un bénéficiaire</Button>
        </div>
      ) : (
        <form className="form-layout" onSubmit={submit} noValidate>
          <div className="form-step"><span>01</span><strong>Destination du virement</strong><i /></div>
          <Field htmlFor="transfer-benef" required label="Choisir un bénéficiaire"
            error={attempted && !form.beneficiaryId ? 'Sélectionnez un bénéficiaire' : ''}>
            <select id="transfer-benef" value={form.beneficiaryId} onChange={(e) => update('beneficiaryId', e.target.value)}>
              <option value="">Sélectionner dans mon répertoire</option>
              {beneficiaries.map((b) => <option value={b.id} key={b.id}>{personName(b)} — {maskRib(b.rib)}</option>)}
            </select>
          </Field>
          {selectedBeneficiary && <div className="selected-person"><Avatar name={personName(selectedBeneficiary)} /><div><strong>{personName(selectedBeneficiary)}</strong><span>RIB destinataire : {maskRib(selectedBeneficiary.rib)}</span></div><Check size={18}/></div>}

          <div className="form-step"><span>02</span><strong>Détails de l’opération</strong><i /></div>
          <div className="form-row">
            <Field htmlFor="transfer-amount" label="Montant" required
              hint="Entre 100,01 DH et 10 000 DH (solde simulé)"
              error={attempted && !isValidAmount(form.amount) ? 'Montant entre 100,01 et 10 000 DH, max. 2 décimales' : ''}>
              <div className="input-unit"><input id="transfer-amount" type="number" min="100.01" max="10000" step="0.01" inputMode="decimal"
                placeholder="Ex. 500.00" value={form.amount} onChange={(e) => update('amount', e.target.value)} /><span>DH</span></div>
            </Field>
            <Field htmlFor="transfer-source" label="RIB du compte débité" required
              hint="24 chiffres · Compte source fictif"
              error={attempted && !validateRib(form.sourceRib) ? '24 chiffres requis' : ''}>
              <input id="transfer-source" inputMode="numeric" placeholder="0000 0000 0000 0000 0000 0000"
                value={groupRib(form.sourceRib)} onChange={(e) => update('sourceRib', e.target.value.replace(/\D/g, '').slice(0, 24))} />
            </Field>
          </div>
          <Field htmlFor="transfer-description" required label="Motif du virement"
            error={attempted && (!form.description.trim() || form.description.trim().length > 500) ? 'Saisissez un motif (500 caractères max.)' : ''}>
            <input id="transfer-description" placeholder="Ex. Remboursement, facture…" maxLength={500}
              value={form.description} onChange={(e) => update('description', e.target.value)} />
          </Field>
          <fieldset className="type-picker">
            <legend>Type de virement</legend>
            <div className="type-picker__options">
              {[{ id: 'NORMAL', icon: Clock3, label: 'Normal', subtitle: 'Traitement standard' },
                { id: 'INSTANT', icon: ArrowUpRight, label: 'Instantané', subtitle: 'Type instantané (POC)' }]
                .map(({ id, icon: Icon, label, subtitle }) =>
                  <label className={`type-option ${form.type === id ? 'type-option--selected' : ''}`} key={id}>
                    <input type="radio" name="transferType" checked={form.type === id} onChange={() => update('type', id)} />
                    <Icon size={21} />
                    <span><strong>{label}</strong><small>{subtitle}</small></span>
                    <span className="type-option__check">{form.type === id && <Check size={13}/>}</span>
                  </label>)}
            </div>
          </fieldset>
          <div className="form-notice"><ShieldCheck size={19}/><p><strong>Opération de démonstration.</strong> Aucun débit réel. Le solde de 10 000 DH est simulé par le backend et n'est pas réservé entre les virements.</p></div>
          {error && <p className="form-alert" role="alert">{error}</p>}
          <div className="modal__footer">
            <Button variant="outline" disabled={submitting} onClick={onClose}>Annuler</Button>
            <Button type="submit" icon={Send} loading={submitting}>Créer le virement</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function StatusDialog({ transfer, onClose, onConfirm, beneficiary }) {
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setTarget(''); setError(''); setBusy(false); }, [transfer?.id]);
  if (!transfer) return null;
  async function submit(event) {
    event.preventDefault();
    if (!target || busy) return;
    setBusy(true);
    try {
      await onConfirm(transfer.id, target);
      onClose();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open={!!transfer} onClose={() => { if (!busy) onClose(); }} title="Modifier le statut"
      eyebrow="SUIVI DU VIREMENT" description="Cette action modifie l’état enregistré dans le POC.">
      <form className="form-layout" onSubmit={submit}>
        <div className="status-dialog__context"><span>Virement vers</span><strong>{personName(beneficiary)}</strong>
          <span>{amountMAD(transfer.amount)} · {shortDate(transfer.date)}</span></div>
        <div className="status-choices" role="radiogroup" aria-label="Nouveau statut">
          {ACTIONS.map(({ id, label, icon: Icon }) =>
            <label className={`status-choice ${target === id ? 'status-choice--selected' : ''}`} key={id}>
              <input type="radio" name="newStatus" value={id} checked={target === id} onChange={() => setTarget(id)} />
              <Icon size={21}/><span>{label}</span><span className="status-choice__radio" />
            </label>)}
        </div>
        <div className="form-notice"><AlertTriangle size={18}/><p>Les états finaux sont irréversibles : une fois exécuté, rejeté ou annulé, le virement ne pourra plus changer de statut.</p></div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <div className="modal__footer"><Button variant="outline" onClick={onClose} disabled={busy}>Retour</Button>
          <Button type="submit" loading={busy} disabled={!target}>Confirmer le changement</Button></div>
      </form>
    </Modal>
  );
}

export default function Transfers({ beneficiaries, transfers, loading, onNewTransfer, onStatusTransfer }) {
  const [term, setTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const peopleById = useMemo(() => new Map(beneficiaries.map((p) => [p.id, p])), [beneficiaries]);
  const visible = useMemo(() => [...transfers].filter((t) => {
    const q = term.trim().toLowerCase();
    return (statusFilter === 'ALL' || t.status === statusFilter)
      && (!q || [t.description, t.sourceRib, t.id, personName(peopleById.get(t.beneficiaryId))]
        .join(' ').toLowerCase().includes(q));
  }).sort((a, b) => new Date(b.date) - new Date(a.date)), [transfers, term, statusFilter, peopleById]);

  return (
    <div className="page">
      <PageIntro eyebrow="HISTORIQUE ET SUIVI" title="Mes virements"
        description="Effectuez un nouveau virement, retrouvez vos opérations et suivez leur évolution."
        action={<Button icon={Plus} onClick={onNewTransfer}>Nouveau virement</Button>} />
      <div className="transfer-summary">
        <div><span className="transfer-summary__icon transfer-summary__icon--all"><ArrowDownUp size={20} /></span><span><strong>{loading ? '—' : transfers.length}</strong><small>Total des opérations</small></span></div>
        <div><span className="transfer-summary__icon transfer-summary__icon--pending"><CircleDot size={20}/></span><span><strong>{loading ? '—' : transfers.filter((t) => t.status === 'PENDING').length}</strong><small>En attente</small></span></div>
        <div><span className="transfer-summary__icon transfer-summary__icon--done"><CheckCheck size={20}/></span><span><strong>{loading ? '—' : transfers.filter((t) => t.status === 'EXECUTED').length}</strong><small>Exécutés</small></span></div>
      </div>

      <section className="surface-card data-panel">
        <div className="data-panel__bar data-panel__bar--wrap">
          <div className="tabs tabs--scroll" role="tablist" aria-label="Filtrer les virements par statut">
            {FILTERS.map(([id, label]) => <button key={id} role="tab" aria-selected={statusFilter === id}
              className={`tab ${statusFilter === id ? 'tab--active' : ''}`} onClick={() => setStatusFilter(id)}>{label}</button>)}
          </div>
          <div className="search-box"><Search size={17}/><input aria-label="Rechercher un virement"
            placeholder="Rechercher un virement..." value={term} onChange={(e) => setTerm(e.target.value)} /></div>
        </div>

        {loading ? <div className="data-panel__body"><LoadingState rows={5} /></div>
          : visible.length === 0 ? (
            <EmptyState icon={FileCheck2}
              title={transfers.length ? 'Aucun virement ne correspond' : 'Vos virements apparaîtront ici'}
              description={transfers.length ? 'Modifiez votre recherche ou votre filtre pour afficher les opérations.' : 'Créez votre premier virement pour commencer à suivre vos opérations.'}
              action={transfers.length ? null : <Button variant="outline" icon={Plus} onClick={onNewTransfer}>Nouveau virement</Button>} />
          ) : (
            <div className="responsive-table">
              <table className="data-table data-table--transfers">
                <thead><tr><th>BÉNÉFICIAIRE / MOTIF</th><th>DATE</th><th>TYPE</th><th>MONTANT</th><th>STATUT</th><th className="table-right">GESTION</th></tr></thead>
                <tbody>{visible.map((t) => {
                  const beneficiary = peopleById.get(t.beneficiaryId);
                  return <tr key={t.id}>
                    <td><div className="person-line"><Avatar name={personName(beneficiary)} tint={(beneficiary?.lastName?.length || 1) % 5}/>
                      <div className="person-line__body"><strong>{personName(beneficiary)}</strong><small className="ellipsis">{t.description}</small></div></div></td>
                    <td><span className="table-date">{shortDate(t.date)}</span></td>
                    <td><span className="transfer-type">{TRANSFER_LABELS[t.type] || t.type}</span></td>
                    <td><strong className="table-amount">{amountMAD(t.amount)}</strong></td>
                    <td><Badge status={t.status}/></td>
                    <td className="table-right">{t.status === 'PENDING'
                      ? <button className="small-action" type="button" onClick={() => setSelected(t)}>Modifier <ArrowRight size={14}/></button>
                      : <span className="table-muted">Finalisé</span>}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
          )}
        <div className="data-panel__footer">{visible.length} virement{visible.length > 1 ? 's' : ''} affiché{visible.length > 1 ? 's' : ''} · États issus des projections CQRS</div>
      </section>

      {selected && <StatusDialog transfer={selected} beneficiary={peopleById.get(selected.beneficiaryId)}
        onClose={() => setSelected(null)} onConfirm={onStatusTransfer} />}
    </div>
  );
}
