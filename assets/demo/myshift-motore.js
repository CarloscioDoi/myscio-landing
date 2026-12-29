// Motore dei turni della demo di MyShift. Stesse regole del motore originale
// (services/scheduler/scheduler.py), riscritte per girare nel browser.
(function (root) {
  const PESI = {
    risparmio: { costo: 6, preferenze: 1, stabilita: 1, equita: 1 },
    equilibrato: { costo: 3, preferenze: 2, stabilita: 1, equita: 2 },
    servizio: { costo: 1, preferenze: 3, stabilita: 2, equita: 1 },
  };
  const COPERTURA = 1e8; // coprire i turni vince sempre su tutto il resto
  // Peso di un’ora di differenza fra chi lavora di più e chi lavora di meno. Più leggero che
  // nel motore originale, così le tre strategie portano a turni davvero diversi.
  const EQUITA = 2000;

  // Gli stessi numeri a ogni prova, così il risultato non cambia a caso.
  function dado(seme) {
    return () => {
      seme = (seme + 0x6d2b79f5) | 0;
      let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ammesso = (p, posto) =>
    p.ruoli.includes(posto.ruolo.id) && !p.riposi.includes(posto.giorno) && posto.ruolo.ore <= p.oreGiorno;
  const gradito = (p, posto) => (p.preferiti || []).includes(posto.giorno);

  function creaPosti(ruoli) {
    const posti = [];
    for (let giorno = 0; giorno < 7; giorno++)
      for (const ruolo of ruoli)
        for (let n = 0; n < ruolo.servono; n++) posti.push({ giorno, ruolo, n });
    return posti;
  }

  function valore(posti, persone, scelta, strategia, prima) {
    const w = PESI[strategia];
    const ore = persone.map(() => 0);
    let v = 0;
    scelta.forEach((e, i) => {
      if (e < 0) return;
      const p = persone[e], r = posti[i].ruolo;
      ore[e] += r.ore;
      v += COPERTURA - w.costo * r.ore * p.costo * 100;
      if (gradito(p, posti[i])) v += w.preferenze * 500 * 2;
      if (prima && prima.has(p.id + "|" + r.id + "|" + posti[i].giorno)) v += w.stabilita * 500 * 4;
    });
    const attivi = ore.filter((_, e) => posti.some((s) => ammesso(persone[e], s)));
    if (attivi.length) v -= w.equita * EQUITA * (Math.max(...attivi) - Math.min(...attivi));
    return v;
  }

  function genera(ruoli, persone, strategia, precedenti) {
    const posti = creaPosti(ruoli);
    const w = PESI[strategia];
    const prima = new Set(precedenti || []);
    const candidati = posti.map((s) => persone.map((p, e) => (ammesso(p, s) ? e : -1)).filter((e) => e >= 0));
    const attivi = persone.map((_, e) => candidati.some((c) => c.includes(e)));
    const guadagno = posti.map((s) => persone.map((p) =>
      COPERTURA - w.costo * s.ruolo.ore * p.costo * 100 + (gradito(p, s) ? w.preferenze * 1000 : 0) +
      (prima.has(p.id + "|" + s.ruolo.id + "|" + s.giorno) ? w.stabilita * 2000 : 0)));
    const usabili = posti.map((_, i) => i).filter((i) => candidati[i].length);
    let migliore = posti.map(() => -1), valMigliore = -Infinity;

    const divario = (ore) => {
      let max = -Infinity, min = Infinity;
      for (let e = 0; e < ore.length; e++) if (attivi[e]) { if (ore[e] > max) max = ore[e]; if (ore[e] < min) min = ore[e]; }
      return max === -Infinity ? 0 : max - min;
    };
    const GIRI = 60000, PARTENZE = 6;
    for (let partenza = 0; partenza < PARTENZE && usabili.length; partenza++) {
      const caso = dado(2026 + partenza * 97);
      const scelta = posti.map(() => -1);
      const ore = persone.map(() => 0);
      const giornata = persone.map(() => Array(7).fill(-1)); // quale posto occupa quel giorno
      let val = -w.equita * EQUITA * divario(ore);
      const ordine = [...usabili].sort((a, b) => candidati[a].length - candidati[b].length || caso() - 0.5);
      const metti = (i, e) => { scelta[i] = e; if (e >= 0) { ore[e] += posti[i].ruolo.ore; giornata[e][posti[i].giorno] = i; } };
      const togli = (i) => { const e = scelta[i]; if (e >= 0) { ore[e] -= posti[i].ruolo.ore; giornata[e][posti[i].giorno] = -1; } scelta[i] = -1; };
      const calcola = () => { let v = 0; for (const i of usabili) if (scelta[i] >= 0) v += guadagno[i][scelta[i]]; return v - w.equita * EQUITA * divario(ore); };
      for (const i of ordine) {
        const liberi = candidati[i].filter((e) => giornata[e][posti[i].giorno] < 0 && ore[e] + posti[i].ruolo.ore <= persone[e].oreSettimana);
        if (liberi.length) metti(i, liberi.sort((a, b) => ore[a] - ore[b])[0]);
      }
      val = calcola();
      if (val > valMigliore) { valMigliore = val; migliore = [...scelta]; }
      for (let g = 0; g < GIRI; g++) {
        // La temperatura parte alta abbastanza da spostare anche un turno intero, poi scende.
        const caldo = g < GIRI * 0.35 ? COPERTURA * 0.35 * (1 - g / (GIRI * 0.35)) + 60000 : 60000 * Math.pow(1 - g / GIRI, 2) + 1;
        const i = usabili[(caso() * usabili.length) | 0];
        const era = scelta[i], e = candidati[i][(caso() * candidati[i].length) | 0];
        if (e === era) continue;
        const giorno = posti[i].giorno;
        const j = giornata[e][giorno]; // il posto che quella persona lascia
        const scambio = j >= 0 && era >= 0 && candidati[j].includes(era);
        togli(i); if (j >= 0) togli(j);
        metti(i, e); if (scambio) metti(j, era);
        const ok = ore[e] <= persone[e].oreSettimana && (!scambio || ore[era] <= persone[era].oreSettimana);
        const nuovo = ok ? calcola() : -Infinity;
        if (ok && (nuovo >= val || caso() < Math.exp((nuovo - val) / caldo))) {
          val = nuovo;
          if (val > valMigliore) { valMigliore = val; migliore = [...scelta]; }
        } else {
          togli(i); if (scambio) togli(j);
          if (era >= 0) metti(i, era);
          if (j >= 0) metti(j, e);
        }
      }
    }
    return { posti, scelta: migliore };
  }

  function punteggio(posti, persone, scelta, strategia, precedenti) {
    const w = PESI[strategia], prima = new Set(precedenti || []);
    const presi = scelta.map((e, i) => ({ e, i })).filter((x) => x.e >= 0);
    const pct = (n) => Math.round(Math.max(0, Math.min(100, n)));
    const copertura = posti.length ? (100 * presi.length) / posti.length : 100;
    const costo = presi.reduce((t, x) => t + posti[x.i].ruolo.ore * persone[x.e].costo, 0);
    const caro = Math.max(...persone.map((p) => p.costo));
    const costoMax = posti.reduce((t, s) => t + s.ruolo.ore * caro, 0);
    const ore = {};
    presi.forEach((x) => { ore[x.e] = (ore[x.e] || 0) + posti[x.i].ruolo.ore; });
    const lista = Object.values(ore);
    const equita = lista.length > 1 ? 100 * (1 - (Math.max(...lista) - Math.min(...lista)) / Math.max(...persone.map((p) => p.oreSettimana))) : 100;
    let voluti = 0, dati = 0;
    persone.forEach((p, e) => (p.preferiti || []).forEach((g) => {
      if (p.riposi.includes(g)) return;
      voluti++; if (presi.some((x) => x.e === e && posti[x.i].giorno === g)) dati++;
    }));
    const preferenze = voluti ? (100 * dati) / voluti : 100;
    const stabilita = prima.size ? (100 * presi.filter((x) => prima.has(persone[x.e].id + "|" + posti[x.i].ruolo.id + "|" + posti[x.i].giorno)).length) / prima.size : 100;
    const risparmio = costoMax ? 100 * (1 - costo / costoMax) : 100;
    const totale = (copertura * 4 + risparmio * w.costo + preferenze * w.preferenze + stabilita * w.stabilita + equita * w.equita) /
      (4 + w.costo + w.preferenze + w.stabilita + w.equita);
    return { copertura: pct(copertura), risparmio: pct(risparmio), equita: pct(equita), preferenze: pct(preferenze), stabilita: pct(stabilita), totale: pct(totale), costo, scoperti: posti.length - presi.length };
  }

  const api = { PESI, creaPosti, ammesso, genera, punteggio, valore };
  if (typeof module !== "undefined") module.exports = api; else root.Motore = api;
})(typeof window !== "undefined" ? window : globalThis);
