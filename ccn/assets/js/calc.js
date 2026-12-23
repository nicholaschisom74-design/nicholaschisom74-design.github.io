// Pure calculator functions (unit tested) and their form definitions.
export const F = {
  map: (s, d) => (s + 2 * d) / 3,
  cpp: (map, icp) => map - icp,
  shock: (hr, sbp) => hr / sbp,
  pbw: (cm, male) => (male ? 50 : 45.5) + 2.3 * (cm / 2.54 - 60),
  pf: (pao2, fio2) => pao2 / (fio2 / 100),
  rate: (dose, kg, mg, ml) => dose * kg * 60 / (mg * 1000 / ml),       // mcg/kg/min to mL/h
  rateNoKg: (dose, mg, ml) => dose * 60 / (mg * 1000 / ml),            // mcg/min to mL/h
  dose: (mlh, kg, mg, ml) => mlh * (mg * 1000 / ml) / (kg * 60),
  ag: (na, cl, hco3) => na - (cl + hco3),
  agCorr: (ag, alb) => ag + 2.5 * (4 - alb),
  winters: h => 1.5 * h + 8,
  cca: (ca, alb) => ca + 0.8 * (4 - alb),
  cna: (na, glu) => na + 1.6 * (glu - 100) / 100,
  osm: (na, glu, bun) => 2 * na + glu / 18 + bun / 2.8,
  crcl: (age, kg, cr, female) => (140 - age) * kg / (72 * cr) * (female ? 0.85 : 1),
  uo: (ml, kg, h) => ml / kg / h,
  qtc: (qt, hr) => qt / Math.sqrt(60 / hr),
  svr: (map, cvp, co) => 80 * (map - cvp) / co,
  bsa: (cm, kg) => Math.sqrt(cm * kg / 3600),
  rsbi: (rr, vt) => rr / (vt / 1000),
  dp: (plat, peep) => plat - peep,
  cstat: (vt, plat, peep) => vt / (plat - peep),
  rox: (spo2, fio2, rr) => spo2 / (fio2 / 100) / rr,
  parkland: (ml, kg, tbsa) => ml * kg * tbsa,
};
export function abg(ph, co2, hco3) {
  const out = [];
  const acid = ph < 7.35, alk = ph > 7.45, rA = co2 > 45, rB = co2 < 35, mA = hco3 < 22, mB = hco3 > 26;
  if (acid) {
    if (rA && mA) out.push('Mixed respiratory and metabolic acidosis');
    else if (rA) out.push(`Respiratory acidosis${mB ? ' with metabolic compensation' : ''}`);
    else if (mA) out.push(`Metabolic acidosis${rB ? ' with respiratory compensation' : ''}`);
    else out.push('Acidemia without a clear single cause; recheck the sample');
  } else if (alk) {
    if (rB && mB) out.push('Mixed respiratory and metabolic alkalosis');
    else if (rB) out.push(`Respiratory alkalosis${mA ? ' with metabolic compensation' : ''}`);
    else if (mB) out.push(`Metabolic alkalosis${rA ? ' with respiratory compensation' : ''}`);
    else out.push('Alkalemia without a clear single cause; recheck the sample');
  } else if (rA && mB) out.push('Normal pH with high CO2 and high bicarbonate: compensated or mixed disorder. Check the history and baseline');
  else if (rB && mA) out.push('Normal pH with low CO2 and low bicarbonate: compensated or mixed disorder. Check the history and anion gap');
  else if (rA || rB || mA || mB) out.push('pH is normal with one value outside range; repeat and correlate');
  else out.push('Values are within the usual range');
  if (acid && mA) { const e = F.winters(hco3); out.push(`Expected PaCO2 for metabolic acidosis: ${(e - 2).toFixed(0)} to ${(e + 2).toFixed(0)} mm Hg`); if (co2 > e + 2) out.push('PaCO2 is higher than expected: added respiratory acidosis'); if (co2 < e - 2) out.push('PaCO2 is lower than expected: added respiratory alkalosis'); }
  return out;
}
const r = (v, d = 0) => Number(v).toFixed(d);
export const CALCS = [
  { id: 'map', t: 'Mean arterial pressure', f: [['sbp', 'Systolic (mm Hg)'], ['dbp', 'Diastolic (mm Hg)']], run: v => [r(F.map(v.sbp, v.dbp)) + ' mm Hg', 'Estimate. An arterial line measures it directly.'] },
  { id: 'rate', t: 'Infusion rate (mcg/kg/min)', f: [['dose', 'Ordered dose (mcg/kg/min)'], ['kg', 'Dosing weight (kg)'], ['mg', 'Drug in bag (mg)'], ['ml', 'Bag volume (mL)']], run: v => [r(F.rate(v.dose, v.kg, v.mg, v.ml), 1) + ' mL/h', `Concentration ${r(v.mg * 1000 / v.ml, 1)} mcg/mL. Independently double check high-alert drugs.`] },
  { id: 'rate2', t: 'Infusion rate (mcg/min)', f: [['dose', 'Ordered dose (mcg/min)'], ['mg', 'Drug in bag (mg)'], ['ml', 'Bag volume (mL)']], run: v => [r(F.rateNoKg(v.dose, v.mg, v.ml), 1) + ' mL/h', `Concentration ${r(v.mg * 1000 / v.ml, 1)} mcg/mL.`] },
  { id: 'dose', t: 'Dose from pump rate', f: [['mlh', 'Pump rate (mL/h)'], ['kg', 'Dosing weight (kg)'], ['mg', 'Drug in bag (mg)'], ['ml', 'Bag volume (mL)']], run: v => [r(F.dose(v.mlh, v.kg, v.mg, v.ml), 3) + ' mcg/kg/min', ''] },
  { id: 'abg', t: 'Blood gas interpreter', f: [['ph', 'pH'], ['co2', 'PaCO2 (mm Hg)'], ['hco3', 'HCO3 (mEq/L)']], run: v => { const o = abg(v.ph, v.co2, v.hco3); return [o[0], o.slice(1).join('. ')]; } },
  { id: 'vt', t: 'Predicted body weight and tidal volume', f: [['cm', 'Height (cm)'], ['sex', 'Sex', ['Female', 'Male']]], run: v => { const w = F.pbw(v.cm, v.sex === 'Male'); return [r(w, 1) + ' kg', `4 mL/kg = ${r(4 * w)} mL; 6 mL/kg = ${r(6 * w)} mL; 8 mL/kg = ${r(8 * w)} mL.`]; } },
  { id: 'pf', t: 'P/F ratio', f: [['pao2', 'PaO2 (mm Hg)'], ['fio2', 'FiO2 (%)']], run: v => { const x = F.pf(v.pao2, v.fio2); return [r(x), x > 300 ? 'Above the ARDS oxygenation range.' : x > 200 ? 'Mild range (needs the full ARDS criteria).' : x > 100 ? 'Moderate range (needs the full ARDS criteria).' : 'Severe range (needs the full ARDS criteria).']; } },
  { id: 'vent', t: 'Driving pressure and compliance', f: [['vt', 'Tidal volume (mL)'], ['plat', 'Plateau (cm H2O)'], ['peep', 'PEEP (cm H2O)']], run: v => v.plat > v.peep ? [r(F.dp(v.plat, v.peep)) + ' cm H2O driving pressure', `Static compliance ${r(F.cstat(v.vt, v.plat, v.peep))} mL/cm H2O. Aim for driving pressure of 15 or less.`] : ['Check values', 'Plateau must be above PEEP.'] },
  { id: 'rsbi', t: 'Rapid shallow breathing index', f: [['rr', 'Respiratory rate'], ['vt', 'Tidal volume (mL)']], run: v => [r(F.rsbi(v.rr, v.vt)), 'Under 105 favors liberation, with the whole clinical picture.'] },
  { id: 'rox', t: 'ROX index (high-flow oxygen)', f: [['spo2', 'SpO2 (%)'], ['fio2', 'FiO2 (%)'], ['rr', 'Respiratory rate']], run: v => [r(F.rox(v.spo2, v.fio2, v.rr), 2), '4.88 or more is associated with success. A low or falling value needs prompt review.'] },
  { id: 'cpp', t: 'Cerebral perfusion pressure', f: [['map', 'MAP (mm Hg)'], ['icp', 'ICP (mm Hg)']], run: v => [r(F.cpp(v.map, v.icp)) + ' mm Hg', 'Often 60 to 70 mm Hg in traumatic brain injury.'] },
  { id: 'shock', t: 'Shock index', f: [['hr', 'Heart rate'], ['sbp', 'Systolic (mm Hg)']], run: v => [r(F.shock(v.hr, v.sbp), 2), 'Usual about 0.5 to 0.7.'] },
  { id: 'svr', t: 'Systemic vascular resistance', f: [['map', 'MAP'], ['cvp', 'CVP'], ['co', 'Cardiac output (L/min)']], run: v => [r(F.svr(v.map, v.cvp, v.co)) + ' dyn·s/cm⁵', 'Usual 800 to 1,200.'] },
  { id: 'ci', t: 'Body surface area and cardiac index', f: [['cm', 'Height (cm)'], ['kg', 'Weight (kg)'], ['co', 'Cardiac output (L/min)']], run: v => { const a = F.bsa(v.cm, v.kg); return [r(v.co / a, 2) + ' L/min/m²', `BSA ${r(a, 2)} m². Usual index 2.5 to 4.`]; } },
  { id: 'qtc', t: 'Corrected QT (Bazett)', f: [['qt', 'QT (ms)'], ['hr', 'Heart rate']], run: v => [r(F.qtc(v.qt, v.hr)) + ' ms', 'Over about 500 ms raises concern.'] },
  { id: 'ag', t: 'Anion gap', f: [['na', 'Sodium'], ['cl', 'Chloride'], ['hco3', 'Bicarbonate'], ['alb', 'Albumin (g/dL)']], run: v => { const a = F.ag(v.na, v.cl, v.hco3); return [r(a) + ' mEq/L', `Albumin-corrected ${r(F.agCorr(a, v.alb), 1)}. Usual about 8 to 12.`]; } },
  { id: 'lytes', t: 'Corrected calcium and sodium', f: [['ca', 'Total calcium (mg/dL)'], ['alb', 'Albumin (g/dL)'], ['na', 'Sodium (mEq/L)'], ['glu', 'Glucose (mg/dL)']], run: v => [`Ca ${r(F.cca(v.ca, v.alb), 1)} mg/dL, Na ${r(F.cna(v.na, v.glu))} mEq/L`, 'Prefer an ionized calcium when it matters.'] },
  { id: 'osm', t: 'Serum osmolality', f: [['na', 'Sodium'], ['glu', 'Glucose (mg/dL)'], ['bun', 'BUN (mg/dL)']], run: v => [r(F.osm(v.na, v.glu, v.bun)) + ' mOsm/kg', 'Usual 275 to 295.'] },
  { id: 'crcl', t: 'Creatinine clearance', f: [['age', 'Age (years)'], ['kg', 'Weight (kg)'], ['cr', 'Creatinine (mg/dL)'], ['sex', 'Sex', ['Female', 'Male']]], run: v => [r(F.crcl(v.age, v.kg, v.cr, v.sex === 'Female')) + ' mL/min', 'Unreliable when creatinine is still changing.'] },
  { id: 'uo', t: 'Urine output', f: [['ml', 'Urine (mL)'], ['kg', 'Weight (kg)'], ['h', 'Hours']], run: v => [r(F.uo(v.ml, v.kg, v.h), 2) + ' mL/kg/h', 'Under 0.5 for several hours needs assessment and escalation.'] },
  { id: 'burn', t: 'Burn fluid starting estimate', f: [['ml', 'mL per kg per % (2 to 4)'], ['kg', 'Weight (kg)'], ['tbsa', 'Burned area (% TBSA)']], run: v => { const x = F.parkland(v.ml, v.kg, v.tbsa); return [r(x) + ' mL in 24 h', `${r(x / 2)} mL in the first 8 hours from the burn (${r(x / 16)} mL/h), then titrate to urine output.`]; } },
];
