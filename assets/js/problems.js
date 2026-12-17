// Problems a patient can book for: the 11 story chapters plus a general check-up.
// Shared by the booking form, the Worker and the doctor page.
export const PROBLEM_SLUGS = ['stroke', 'epilepsy', 'diabetes', 'migraine', 'dementia', 'parkinsons', 'sciatica', 'restless-legs', 'muscle-pain', 'fever', 'cough', 'general'];

export const PROBLEM_TITLES = {
  stroke: { ur: 'فالج', en: 'Stroke' },
  epilepsy: { ur: 'مرگی اور دورے', en: 'Epilepsy and seizures' },
  diabetes: { ur: 'شوگر', en: 'Diabetes' },
  migraine: { ur: 'آدھے سر کا درد', en: 'Migraine' },
  dementia: { ur: 'یادداشت کی کمزوری', en: 'Dementia and memory' },
  parkinsons: { ur: 'رعشہ', en: 'Parkinson’s and tremor' },
  sciatica: { ur: 'کمر سے ٹانگ تک درد', en: 'Sciatica' },
  'restless-legs': { ur: 'بے چین ٹانگیں', en: 'Restless legs' },
  'muscle-pain': { ur: 'پٹھوں کا درد', en: 'Muscle pain' },
  fever: { ur: 'تیز بخار', en: 'High fever' },
  cough: { ur: 'پرانی کھانسی', en: 'Chronic cough' },
  general: { ur: 'عام معائنہ / کچھ اور', en: 'General check-up / something else' },
};
