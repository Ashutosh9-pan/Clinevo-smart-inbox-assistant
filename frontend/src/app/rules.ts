// Plain text rules, kept separate so they can be tested.
export function seriousText(text: string): boolean {
  const serious = /hospitali[sz]|\bdeath\b|\bdied\b|life.threatening|anaphyla|seizure|अस्पताल में भर्ती|मृत्यु|मौत|जानलेवा/i;
  return text.split(/[.;,।\n]|\bbut\b/i).some(part => {
    const hit = serious.exec(part);
    // English negates before the word, Hindi after it.
    return !!hit && !/\b(no|not|never|without|denied|denies)\b/i.test(part.slice(0, hit.index))
      && !/नहीं/.test(part.slice(hit.index));
  });
}

// The four things a safety case needs: patient, reporter, product and event.
export function caseElements(extractedFacts: string) {
  let facts: any = {};
  try { facts = JSON.parse(extractedFacts) || {}; } catch { /* treated as all missing */ }
  const has = (...values: unknown[]) => values.some(v => !!v && !/^(not stated|unknown|)$/i.test(String(v).trim()));
  return [
    { name: 'Patient', ok: has(facts.patient?.age, facts.patient?.sex) },
    { name: 'Reporter', ok: has(facts.reporter?.name, facts.reporter?.role) },
    { name: 'Product', ok: has(facts.product?.name) },
    { name: 'Adverse event', ok: has(facts.reaction?.description) }
  ];
}
