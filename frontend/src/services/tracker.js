import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import * as api from './api';

export const demoMode = !process.env.REACT_APP_API_URL && process.env.NODE_ENV === 'production';
export const dateKey = (date = new Date()) => format(date, 'yyyy-MM-dd');
export const frequencies = {
  daily: 'Once daily', twice_daily: 'Twice daily', three_times: 'Three times daily',
  weekly: 'Weekly', as_needed: 'As needed'
};

const storageKey = 'medtrack-demo-v1';

function initialDemo() {
  const today = new Date();
  const start_date = dateKey(addDays(today, -21));
  const examples = [
    ['Morning sample', '1 tablet', ['08:00'], 'daily'],
    ['Midday sample', '1 capsule', ['12:30'], 'daily'],
    ['Evening sample', '1 tablet', ['19:00'], 'daily']
  ];
  const medications = examples.map(([name, dosage, time_of_day, frequency], index) => ({
    id: index + 1, name, dosage, time_of_day, frequency, start_date, end_date: '', notes: ''
  }));
  const logs = [];
  for (let offset = -6; offset <= 0; offset++) {
    const date = addDays(today, offset);
    for (const dose of scheduledDoses(medications, date)) {
      if (offset === 0 && dose.medication_id !== 1) continue;
      logs.push({
        medication_id: dose.medication_id, scheduled_time: dose.scheduled_time,
        status: (offset === -2 && dose.medication_id === 2) ? 'missed' : 'taken'
      });
    }
  }
  return { medications, logs, nextId: 4 };
}

function readDemo() {
  const stored = localStorage.getItem(storageKey);
  if (stored) return JSON.parse(stored);
  const data = initialDemo();
  writeDemo(data);
  return data;
}

function writeDemo(data) {
  localStorage.setItem(storageKey, JSON.stringify(data));
}

export function scheduledDoses(medications, date) {
  const day = dateKey(date);
  return medications.flatMap(medication => {
    const start = medication.start_date.slice(0, 10);
    const end = medication.end_date?.slice(0, 10);
    if (day < start || (end && day > end) || medication.frequency === 'as_needed') return [];
    if (medication.frequency === 'weekly' && differenceInCalendarDays(date, parseISO(start)) % 7) return [];
    return [...new Set(medication.time_of_day || [])].filter(Boolean).map(time => ({
      medication_id: medication.id, scheduled_time: day + 'T' + time + ':00',
      time, name: medication.name, dosage: medication.dosage
    }));
  }).sort((first, second) => first.time.localeCompare(second.time));
}

export const doseKey = (dose) => dose.medication_id + ':' + dose.scheduled_time.slice(0, 19);

export async function loadTracker() {
  if (demoMode) return readDemo();
  const [medications, logs] = await Promise.all([api.getMedications(), api.getDoseLogs()]);
  return { medications, logs };
}

export async function saveMedication(id, medication) {
  if (!demoMode) return id ? api.updateMedication(id, medication) : api.addMedication(medication);
  const data = readDemo();
  if (id) {
    data.medications = data.medications.map(item => item.id === id ? { ...medication, id } : item);
  } else {
    data.medications.push({ ...medication, id: data.nextId++ });
  }
  writeDemo(data);
}

export async function removeMedication(id) {
  if (!demoMode) return api.deleteMedication(id);
  const data = readDemo();
  data.medications = data.medications.filter(medication => medication.id !== id);
  writeDemo(data);
}

export async function saveDose(dose, status) {
  const log = { medication_id: dose.medication_id, scheduled_time: dose.scheduled_time, status };
  if (!demoMode) return api.logAdherence(log);
  const data = readDemo();
  data.logs = data.logs.filter(item => doseKey(item) !== doseKey(log));
  data.logs.push(log);
  writeDemo(data);
}
