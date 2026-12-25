import React, { useState } from 'react';
import { addDays, format, isToday, startOfWeek } from 'date-fns';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, CheckCircle2,
  Clock3, MoreHorizontal, ListChecks, Pencil, Pill, Plus, Trash2, X
} from 'lucide-react';
import {
  dateKey, demoMode, doseKey, frequencies, removeMedication, saveDose, saveMedication, scheduledDoses
} from '../services/tracker';
import { checkInteractions } from '../services/api';

const statusLabels = { taken: 'Taken', skipped: 'Skipped', missed: 'Missed', pending: 'Pending' };

function Heading({ title, description, action }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Metric({ Icon, color, title, value, caption }) {
  return <article className="metric card">
    <span className={'tile-icon ' + color}><Icon size={20} /></span>
    <div><p>{title}</p><strong>{value}</strong><small>{caption}</small></div>
  </article>;
}

function Empty({ Icon = Pill, title, children }) {
  return <div className="empty"><span className="tile-icon green"><Icon size={22} /></span><strong>{title}</strong><p>{children}</p></div>;
}

function AddButton({ onClick }) {
  return <button className="primary" onClick={onClick}><Plus size={18} /> Add medication</button>;
}

function Overview({ data, add, changeDose, busy }) {
  const [selected, setSelected] = useState(() => new Date());
  const [openMenu, setOpenMenu] = useState(null);
  const week = startOfWeek(selected, { weekStartsOn: 1 });
  const today = new Date();
  const active = data.medications.filter(med => med.start_date.slice(0, 10) <= dateKey(today) &&
    (!med.end_date || med.end_date.slice(0, 10) >= dateKey(today)));
  const logMap = new Map(data.logs.map(log => [doseKey(log), log.status]));
  const doses = scheduledDoses(data.medications, selected);
  const todayDoses = scheduledDoses(data.medications, today);
  const todayTaken = todayDoses.filter(dose => logMap.get(doseKey(dose)) === 'taken').length;
  const remaining = todayDoses.filter(dose => !logMap.has(doseKey(dose)));
  const progress = todayDoses.length ? Math.round(todayTaken * 100 / todayDoses.length) : 0;
  const canLog = dateKey(selected) <= dateKey(today);
  const changeDay = (day) => { setSelected(day); setOpenMenu(null); };

  return <>
    <Heading title="Medication overview" description="See what’s scheduled and keep track of each dose." action={<AddButton onClick={add} />} />
    <section className="progress-hero" aria-label="Today’s progress">
      <div><p><CheckCircle2 size={16} /> Today’s progress</p><h2>{todayTaken} of {todayDoses.length} doses taken</h2>
        <div className="progress-track" role="progressbar" aria-label="Scheduled doses taken today" aria-valuenow={progress}><span style={{ width: progress + '%' }} /></div>
        <small>{remaining.length ? remaining.length + ' pending today' : todayDoses.length ? 'All scheduled doses logged' : 'No doses scheduled today'}</small>
      </div>
      <div className="hero-art" aria-hidden="true"><div><Pill /></div></div>
    </section>

    <section className="metrics" aria-label="Medication summary">
      <Metric Icon={Pill} color="purple" title="Active medications" value={active.length} caption="In your current routine" />
      <Metric Icon={CheckCircle2} color="green" title="Taken today" value={todayTaken} caption={todayDoses.length + ' scheduled today'} />
      <Metric Icon={Clock3} color="peach" title="Next pending dose" value={remaining.length ? format(new Date(remaining[0].scheduled_time), 'h:mm a') : '—'} caption={remaining[0]?.name || 'No pending doses today'} />
    </section>

    <section className="card schedule" aria-labelledby="schedule-title">
      <div className="section-head">
        <div><h2 id="schedule-title">Dose schedule</h2><p>{format(selected, 'EEEE, MMMM d')}</p></div>
        <div className="calendar-nav">
          <button className="outline icon-button" aria-label="Previous week" onClick={() => changeDay(addDays(selected, -7))}><ChevronLeft size={17} /></button>
          <button className="outline" onClick={() => changeDay(new Date())}>Today</button>
          <button className="outline icon-button" aria-label="Next week" onClick={() => changeDay(addDays(selected, 7))}><ChevronRight size={17} /></button>
        </div>
      </div>
      <div className="week">
        {Array.from({ length: 7 }, (_, index) => {
          const day = addDays(week, index);
          return <button key={dateKey(day)} aria-label={format(day, 'EEEE, MMMM d')} aria-current={isToday(day) ? 'date' : undefined}
            aria-pressed={dateKey(day) === dateKey(selected)} onClick={() => changeDay(day)}>
            <span>{format(day, 'EEE')}</span><strong>{format(day, 'd')}</strong>
          </button>;
        })}
      </div>
      {doses.length ? <ul className="dose-list">{doses.map((dose, index) => {
        const key = doseKey(dose);
        const status = logMap.get(key) || 'pending';
        return <li key={key}>
          <span className={'tile-icon ' + ['purple', 'green', 'peach'][index % 3]}><Pill size={19} /></span>
          <div className="dose-name"><strong>{dose.name}</strong><small>{dose.dosage} <span>·</span> {format(new Date(dose.scheduled_time), 'h:mm a')}</small></div>
          <span className={'status ' + status}>{status === 'taken' && <Check size={14} />}{statusLabels[status]}</span>
          {canLog && <div className="dose-actions">
            {status === 'pending' && <button className="quiet-button mark" disabled={busy} onClick={() => changeDose(dose, 'taken')} aria-label={'Mark ' + dose.name + ' at ' + dose.time + ' taken'}>Mark taken</button>}
            <button className="icon-button outline" aria-label={'More options for ' + dose.name + ' at ' + dose.time} aria-expanded={key === openMenu}
              onClick={() => setOpenMenu(key === openMenu ? null : key)}><MoreHorizontal size={18} /></button>
            {key === openMenu && <div className="dose-menu">
              {Object.entries(statusLabels).filter(([value]) => value !== 'pending' && value !== status).map(([value, label]) =>
                <button key={value} disabled={busy} onClick={() => { setOpenMenu(null); changeDose(dose, value); }}>Mark {label.toLowerCase()}</button>)}
            </div>}
          </div>}
        </li>;
      })}</ul> : <Empty Icon={CalendarDays} title="No doses scheduled">Add a medication with scheduled times to see it here.</Empty>}
      <Link className="section-link" to="/medications">Manage medications <ArrowRight size={16} /></Link>
    </section>
  </>;
}

function MedicationList({ medications, add, edit, remove, busy }) {
  const [query, setQuery] = useState('');
  const [interaction, setInteraction] = useState(null);
  const [checking, setChecking] = useState(false);
  const filtered = medications.filter(med => med.name.toLowerCase().includes(query.trim().toLowerCase()));
  async function lookUpInteractions() {
    setChecking(true);
    try { setInteraction((await checkInteractions(medications.map(med => med.name))).interactions); }
    catch { setInteraction('error'); }
    finally { setChecking(false); }
  }

  return <>
    <Heading title="Medications" description="Manage your prescriptions, schedules and notes." action={<AddButton onClick={add} />} />
    <section className="card schedule">
      <div className="section-head"><div><h2>Your medications</h2><p>{medications.length} in your list</p></div>
        <input type="search" aria-label="Search medications" placeholder="Search medications" value={query} onChange={event => setQuery(event.target.value)} />
      </div>
      {filtered.length ? <ul className="dose-list">{filtered.map((med, index) => <li key={med.id}>
        <span className={'tile-icon ' + ['purple', 'green', 'peach'][index % 3]}><Pill size={19} /></span>
        <div className="dose-name"><strong>{med.name}</strong><small>{med.dosage} · {frequencies[med.frequency] || med.frequency}
          {med.time_of_day?.length ? ' · ' + med.time_of_day.join(', ') : ''}</small>{med.notes && <small>{med.notes}</small>}</div>
        <button className="icon-button outline" aria-label={'Edit ' + med.name} disabled={busy} onClick={() => edit(med)}><Pencil size={16} /></button>
        <button className="icon-button outline" aria-label={'Remove ' + med.name} disabled={busy} onClick={() => remove(med)}><Trash2 size={16} /></button>
      </li>)}</ul> : <Empty title={query ? 'No matching medications' : 'No medications yet'}>{query ? 'Try a different search.' : 'Add a medication to start tracking it.'}</Empty>}
    </section>
    {!demoMode && medications.length >= 2 && <section className="card schedule">
      <div className="section-head"><div><h2>Drug label lookup</h2><p>Ask a pharmacist to review medication combinations.</p></div>
        <button className="outline" disabled={checking} onClick={lookUpInteractions}>{checking ? 'Searching…' : 'Search labels'}</button>
      </div>
      {interaction === 'error' && <p role="alert">The lookup is unavailable. Try again later.</p>}
      {Array.isArray(interaction) && (interaction.length ?
        <ul>{interaction.map(item => <li key={item.drug1 + item.drug2}><strong>{item.drug1} / {item.drug2}</strong><p>{item.description}</p></li>)}</ul> :
        <p role="status">The label lookup returned no matches. A pharmacist can review your full list.</p>)}
    </section>}
  </>;
}

function Adherence({ logs }) {
  const [range, setRange] = useState(7);
  const today = new Date();
  const days = Array.from({ length: range }, (_, index) => addDays(today, index - range + 1));
  const totals = { taken: 0, missed: 0, skipped: 0 };
  const byDay = new Map(days.map(day => [dateKey(day), { taken: 0, missed: 0, skipped: 0 }]));
  for (const log of new Map(logs.map(item => [doseKey(item), item])).values()) {
    if (!Object.hasOwn(totals, log.status)) continue;
    const counts = byDay.get(log.scheduled_time.slice(0, 10));
    if (counts) { counts[log.status]++; totals[log.status]++; }
  }
  const total = totals.taken + totals.missed + totals.skipped;
  return <>
    <Heading title="Adherence" description="See the history of the doses you’ve logged." action={
      <div className="segmented" aria-label="Date range">{[7, 14, 30].map(value =>
        <button key={value} aria-pressed={range === value} onClick={() => setRange(value)}>{value} days</button>)}</div>} />
    <section className="metrics" aria-label="Adherence summary">
      <Metric Icon={Activity} color="purple" title="Taken rate" value={total ? Math.round(totals.taken / total * 100) + '%' : '—'} caption="Share of logged doses" />
      <Metric Icon={CheckCircle2} color="green" title="Taken" value={totals.taken} caption={'Last ' + range + ' days'} />
      <Metric Icon={ListChecks} color="peach" title="Doses logged" value={total} caption={totals.missed + ' missed · ' + totals.skipped + ' skipped'} />
    </section>
    <section className="card schedule">
      <div className="section-head"><div><h2>Dose history</h2><p>{format(days[0], 'MMM d')} – {format(today, 'MMM d, yyyy')}</p></div></div>
      {total ? <ul className="history">{[...days].reverse().map(day => {
        const counts = byDay.get(dateKey(day));
        const sum = counts.taken + counts.missed + counts.skipped;
        return <li key={dateKey(day)}>
          <span>{format(day, 'EEE, MMM d')}</span>
          <div className="history-bar" aria-hidden="true">{Object.entries(counts).map(([status, value]) =>
            <span key={status} className={status} style={{ width: sum ? value * 100 / sum + '%' : 0 }} />)}</div>
          <small>{counts.taken} taken · {counts.missed} missed · {counts.skipped} skipped</small>
        </li>;
      })}</ul> : <Empty Icon={Activity} title="No doses logged in this range">Log a dose from the overview to see it here.</Empty>}
    </section>
  </>;
}

function MedicationForm({ medication, close, submit, busy }) {
  const [record, setRecord] = useState(() => ({
    name: medication?.name || '', dosage: medication?.dosage || '', frequency: medication?.frequency || 'daily',
    start_date: medication?.start_date.slice(0, 10) || dateKey(), end_date: medication?.end_date?.slice(0, 10) || '',
    notes: medication?.notes || '', time_of_day: medication?.time_of_day?.length ? medication.time_of_day : ['08:00']
  }));
  const set = (key, value) => setRecord(previous => ({ ...previous, [key]: value }));
  return <section className="card schedule medication-form" aria-labelledby="form-title">
    <div className="section-head"><h2 id="form-title">{medication ? 'Edit medication' : 'Add medication'}</h2>
      <button className="icon-button outline" aria-label="Close form" disabled={busy} onClick={close}><X size={19} /></button></div>

    <form onSubmit={event => { event.preventDefault(); submit({
      ...record, name: record.name.trim(), dosage: record.dosage.trim(),
      time_of_day: record.frequency === 'as_needed' ? [] : [...new Set(record.time_of_day)].sort()
    }); }}>
      <fieldset disabled={busy}>
        <div className="form-grid">
          <label>Medication name<input value={record.name} onChange={event => set('name', event.target.value)} required maxLength={200} pattern=".*\S.*" autoFocus /></label>
          <label>Dosage<input value={record.dosage} onChange={event => set('dosage', event.target.value)} required maxLength={100} pattern=".*\S.*" /></label>
          <label>Frequency<select value={record.frequency} onChange={event => set('frequency', event.target.value)}>
            {Object.entries(frequencies).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>Start date<input type="date" value={record.start_date} onChange={event => set('start_date', event.target.value)} required /></label>
          <label>End date (optional)<input type="date" value={record.end_date} min={record.start_date} onChange={event => set('end_date', event.target.value)} /></label>
        </div>
        {record.frequency !== 'as_needed' && <div className="time-form">
          <strong>Scheduled times</strong>
          {record.time_of_day.map((time, index) => <div key={index}>
            <input type="time" required aria-label={'Scheduled time ' + (index + 1)} value={time} onChange={event =>
              set('time_of_day', record.time_of_day.map((value, position) => position === index ? event.target.value : value))} />
            {record.time_of_day.length > 1 && <button type="button" className="outline icon-button" aria-label={'Remove scheduled time ' + (index + 1)}
              onClick={() => set('time_of_day', record.time_of_day.filter((_, position) => position !== index))}><X size={16} /></button>}
          </div>)}
          <button type="button" className="quiet-button" onClick={() => set('time_of_day', [...record.time_of_day, '12:00'])}><Plus size={16} /> Add time</button>
        </div>}
        <label>Notes (optional)<textarea rows="3" value={record.notes} onChange={event => set('notes', event.target.value)} /></label>
        <div className="form-actions"><button type="button" className="outline" onClick={close}>Cancel</button><button className="primary" type="submit">{busy ? 'Saving…' : 'Save medication'}</button></div>
      </fieldset>
    </form>
  </section>;
}

export default function Tracker({ data, refresh }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const add = () => navigate('/medications/new');
  const close = () => navigate('/medications');
  const edit = (med) => navigate('/medications/edit/' + med.id);
  const editingId = location.pathname.match(/^\/medications\/edit\/(\d+)$/)?.[1];
  const editing = data.medications.find(med => String(med.id) === editingId);

  async function run(operation, complete) {
    setBusy(true);
    setError('');
    try { await operation(); await refresh(); complete?.(); }
    catch (err) { setError(err.response?.data?.error || 'Could not save your changes. Please try again.'); }
    finally { setBusy(false); }
  }

  const remove = med => {
    if (window.confirm('Remove ' + med.name + ' from your medication list?')) run(() => removeMedication(med.id));
  };

  return <>
    {error && <div role="alert" className="notice">{error} <button className="quiet-button" onClick={() => setError('')}>Dismiss</button></div>}
    <Routes>
      <Route path="/dashboard" element={<Overview data={data} add={add} busy={busy} changeDose={(dose, status) => run(() => saveDose(dose, status))} />} />
      <Route path="/medications" element={<MedicationList medications={data.medications} add={add} edit={edit} remove={remove} busy={busy} />} />
      <Route path="/medications/new" element={<MedicationForm key="new" close={close} busy={busy} submit={record => run(() => saveMedication(null, record), close)} />} />
      <Route path="/medications/edit/:id" element={editing ? <MedicationForm key={editing.id} medication={editing} close={close} busy={busy}
        submit={record => run(() => saveMedication(editing.id, record), close)} /> : <Navigate to="/medications" replace />} />
      <Route path="/analytics" element={<Adherence logs={data.logs} />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </>;
}


