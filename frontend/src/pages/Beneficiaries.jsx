import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Check, ClipboardCopy, Plus, Search, UserRound, UsersRound } from 'lucide-react';
import { groupRib, maskRib, PERSON_LABELS, personName, validateRib } from '../lib/format';
import { Avatar, Button, EmptyState, Field, LoadingState, Modal, PageIntro } from '../components/UI';

const DEFAULT_FORM = { firstName: '', lastName: '', rib: '', personType: 'PHYSICAL' };

export function BeneficiaryDialog({ open, onClose, onCreate }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    if (open) { setForm(DEFAULT_FORM); setBusy(false); setError(''); setAttempted(false); }
  }, [open]);

  const valid = form.firstName.trim() && form.lastName.trim() && validateRib(form.rib);
  const update = (field, value) => { setForm((old) => ({ ...old, [field]: value })); setError(''); };

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreate({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        rib: form.rib,
        personType: form.personType,
      });
      onClose();
    } catch (e) {
      setError(e.message || 'Impossible de créer ce bénéficiaire.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { if (!busy) onClose(); }} title="Nouveau bénéficiaire"
      eyebrow="VOTRE RÉPERTOIRE" description="Ajoutez un bénéficiaire pour pouvoir lui envoyer un virement.">
      <form onSubmit={submit} className="form-layout" noValidate>
        <div className="form-intro"><span className="form-intro__icon"><UsersRound size={22} /></span>
          <span><strong>Informations du bénéficiaire</strong><small>Ces informations seront enregistrées dans votre espace.</small></span></div>
        <div className="form-row">
          <Field htmlFor="benef-first" label="Prénom" required error={attempted && !form.firstName.trim() ? 'Prénom requis' : ''}>
            <input id="benef-first" autoFocus autoComplete="given-name" placeholder="Ex. Amine" value={form.firstName}
              onChange={(e) => update('firstName', e.target.value)} maxLength={80} />
          </Field>
          <Field htmlFor="benef-last" label="Nom" required error={attempted && !form.lastName.trim() ? 'Nom requis' : ''}>
            <input id="benef-last" autoComplete="family-name" placeholder="Ex. Alami" value={form.lastName}
              onChange={(e) => update('lastName', e.target.value)} maxLength={80} />
          </Field>
        </div>
        <Field htmlFor="benef-rib" label="RIB du bénéficiaire" required
          hint="24 chiffres · Vérification du format uniquement (démonstration)"
          error={attempted && !validateRib(form.rib) ? 'Le RIB doit contenir exactement 24 chiffres' : ''}>
          <input id="benef-rib" inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000 0000 0000"
            value={groupRib(form.rib)} onChange={(e) => update('rib', e.target.value.replace(/\D/g, '').slice(0, 24))} />
        </Field>
        <fieldset className="type-picker">
          <legend>Type de personne <span className="field__required">*</span></legend>
          <div className="type-picker__options">
            {[{ id: 'PHYSICAL', label: 'Personne physique', icon: UserRound, subtitle: 'Particulier' },
              { id: 'LEGAL', label: 'Personne morale', icon: Building2, subtitle: 'Entreprise' }]
              .map(({ id, label, icon: Icon, subtitle }) => (
                <label key={id} className={`type-option ${form.personType === id ? 'type-option--selected' : ''}`}>
                  <input type="radio" name="personType" value={id} checked={form.personType === id}
                    onChange={() => update('personType', id)} />
                  <Icon size={21} />
                  <span><strong>{label}</strong><small>{subtitle}</small></span>
                  <span className="type-option__check">{form.personType === id && <Check size={13}/>}</span>
                </label>
              ))}
          </div>
        </fieldset>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <div className="modal__footer">
          <Button variant="outline" disabled={busy} onClick={onClose}>Annuler</Button>
          <Button type="submit" loading={busy} icon={Plus}>Enregistrer le bénéficiaire</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Beneficiaries({ beneficiaries, loading, onNewBeneficiary, onNotify }) {
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('ALL');
  const visible = useMemo(() => beneficiaries.filter((p) => {
    const matchesType = filter === 'ALL' || p.personType === filter;
    const q = term.trim().toLowerCase();
    return matchesType && (!q || [p.firstName, p.lastName, p.rib].join(' ').toLowerCase().includes(q));
  }), [beneficiaries, term, filter]);

  async function copyRib(rib) {
    try {
      await navigator.clipboard.writeText(rib);
      onNotify('RIB copié dans le presse-papiers', 'success');
    } catch {
      onNotify('Impossible de copier le RIB depuis ce navigateur', 'error');
    }
  }

  return (
    <div className="page">
      <PageIntro eyebrow="GESTION DES CONTACTS" title="Mes bénéficiaires"
        description="Retrouvez et gérez en toute simplicité les personnes et entreprises destinataires de vos virements."
        action={<Button icon={Plus} onClick={onNewBeneficiary}>Ajouter un bénéficiaire</Button>} />

      <div className="directory-stat">
        <span className="directory-stat__mark"><UsersRound size={23} /></span>
        <div><strong>{loading ? '—' : beneficiaries.length} bénéficiaire{beneficiaries.length > 1 ? 's' : ''}</strong>
          <small>enregistré{beneficiaries.length > 1 ? 's' : ''} dans votre espace</small></div>
        <div className="directory-stat__decoration" aria-hidden="true"><UsersRound size={58} /></div>
      </div>

      <section className="surface-card data-panel">
        <div className="data-panel__bar">
          <div className="tabs" role="tablist" aria-label="Filtrer par type de bénéficiaire">
            {[['ALL', 'Tous'], ['PHYSICAL', 'Particuliers'], ['LEGAL', 'Entreprises']].map(([id, label]) =>
              <button role="tab" aria-selected={filter === id} className={`tab ${filter === id ? 'tab--active' : ''}`}
                onClick={() => setFilter(id)} key={id}>{label}</button>)}
          </div>
          <div className="search-box"><Search size={17} /><input aria-label="Rechercher un bénéficiaire"
            placeholder="Rechercher un bénéficiaire..." value={term} onChange={(e) => setTerm(e.target.value)} /></div>
        </div>
        {loading ? <div className="data-panel__body"><LoadingState rows={4} /></div> : visible.length === 0 ? (
          <EmptyState icon={UsersRound}
            title={beneficiaries.length === 0 ? 'Votre répertoire est encore vide' : 'Aucun résultat trouvé'}
            description={beneficiaries.length === 0
              ? 'Enregistrez votre premier bénéficiaire pour commencer vos virements.'
              : 'Essayez un autre nom, RIB ou filtre.'}
            action={beneficiaries.length === 0 ? <Button variant="outline" icon={Plus} onClick={onNewBeneficiary}>Ajouter un bénéficiaire</Button> : null} />
        ) : (
          <div className="responsive-table">
            <table className="data-table">
              <thead><tr><th>BÉNÉFICIAIRE</th><th>TYPE</th><th>RIB</th><th className="table-right">ACTION</th></tr></thead>
              <tbody>{visible.map((p) => <tr key={p.id}>
                <td><div className="person-line"><Avatar name={personName(p)} tint={(p.lastName?.length || 0) % 5} />
                  <div className="person-line__body"><strong>{personName(p)}</strong><small>ID : {String(p.id).slice(0, 8)}…</small></div></div></td>
                <td><span className="type-label">{p.personType === 'LEGAL' ? <Building2 size={15} /> : <UserRound size={15} />}{PERSON_LABELS[p.personType] || p.personType}</span></td>
                <td><span className="rib-text">{maskRib(p.rib)}</span></td>
                <td className="table-right"><button className="icon-button icon-button--muted" type="button"
                  onClick={() => copyRib(p.rib)} aria-label={`Copier le RIB de ${personName(p)}`} title="Copier le RIB"><ClipboardCopy size={17}/></button></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
        <div className="data-panel__footer">{visible.length} résultat{visible.length > 1 ? 's' : ''} · Données provenant du service des bénéficiaires</div>
      </section>
    </div>
  );
}
