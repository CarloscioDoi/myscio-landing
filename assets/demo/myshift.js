// Demo di MyShift. Gira tutta nel browser, niente viene inviato o salvato.
(() => {
  const D = window.DatiDemo, M = window.Motore;
  const GIORNI = ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"];
  const COLORI = { Cucina: "var(--cucina)", Sala: "var(--sala)", Bar: "var(--bar)" };
  const STRATEGIE = { risparmio: "Risparmio", equilibrato: "Equilibrato", servizio: "Servizio" };
  const $ = (s) => document.querySelector(s), vista = $("#vista");
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const { ruoli, persone } = copia(D);
  const due = (n) => String(n).padStart(2, "0");
  const num = (n, d = 1) => n.toLocaleString("it-IT", { maximumFractionDigits: d });
  const euro = (n) => Math.round(n).toLocaleString("it-IT", { useGrouping: "always" }) + " €";
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
  const oggiN = (oggi.getDay() + 6) % 7;
  const giornoData = (n) => { const d = new Date(oggi); d.setDate(d.getDate() - oggiN + n); return d; };
  const breve = (d) => d.getDate() + "/" + (d.getMonth() + 1);
  const fine = (r) => { const [h, m] = r.inizio.split(":").map(Number), t = (h * 60 + m + r.ore * 60) % 1440; return due(Math.floor(t / 60)) + ":" + due(Math.round(t % 60)); };
  const corto = (h) => h.replace(":00", "");
  const orario = (r) => corto(r.inizio) + "–" + corto(fine(r)).replace(/^00$/, "24");
  const chiave = (s) => s.giorno + "|" + s.ruolo.id + "|" + s.n;

  let quale = "turni", strategia = "equilibrato", proposta = null, scelto = null, pin = "";
  let turni = {}; // posto → indice della persona
  const timbri = []; // timbrature fatte ora, nella demo

  // La settimana parte pianificata solo per metà, come in un locale vero.
  {
    const g = M.genera(ruoli, persone, "equilibrato", []);
    g.posti.forEach((s, i) => { if (s.giorno < 3 && g.scelta[i] >= 0) turni[chiave(s)] = g.scelta[i]; });
  }

  const correnti = () => proposta || turni;
  const posti = () => M.creaPosti(ruoli);
  const scelte = (mappa) => posti().map((s) => (chiave(s) in mappa ? mappa[chiave(s)] : -1));
  const memoria = () => posti().flatMap((s) => (chiave(s) in turni ? [persone[turni[chiave(s)]].id + "|" + s.ruolo.id + "|" + s.giorno] : []));
  const oreDi = (e, mappa) => posti().reduce((t, s) => t + (mappa[chiave(s)] === e ? s.ruolo.ore : 0), 0);

  // Dopo un cambio di fabbisogno o di riposi restano solo i turni ancora validi.
  function ripulisci() {
    const validi = new Map(posti().map((s) => [chiave(s), s]));
    const usciti = Object.keys(turni).filter((k) => !validi.has(k) || !M.ammesso(persone[turni[k]], validi.get(k)));
    usciti.forEach((k) => delete turni[k]);
    persone.forEach((p, e) => { for (const k of Object.keys(turni).reverse()) if (turni[k] === e && oreDi(e, turni) > p.oreSettimana) { delete turni[k]; usciti.push(k); } });
    proposta = null;
    return usciti.length;
  }

  let timer;
  function annuncia(t) { const a = $("#annuncio"); a.textContent = t; a.classList.add("su"); clearTimeout(timer); timer = setTimeout(() => a.classList.remove("su"), 3800); }

  function perche(p, e, s, mappa) {
    if (p.riposi.includes(s.giorno)) return "a riposo";
    if (s.ruolo.ore > p.oreGiorno) return "turno troppo lungo";
    const k = chiave(s);
    if (posti().some((x) => x.giorno === s.giorno && chiave(x) !== k && mappa[chiave(x)] === e)) return "ha già un turno";
    if (mappa[k] !== e && oreDi(e, mappa) + s.ruolo.ore > p.oreSettimana) return "ore finite";
    return "";
  }

  function vTurni() {
    const mappa = correnti(), tutti = posti(), sc = scelte(mappa);
    const scoperti = sc.filter((e) => e < 0).length;
    let testa = "";
    if (proposta) {
      const v = M.punteggio(tutti, persone, sc, strategia, memoria());
      const m = [["Copertura", v.copertura], ["Risparmio", v.risparmio], ["Equità", v.equita], ["Preferenze", v.preferenze], ["Continuità", v.stabilita]];
      testa = `<section class="proposta" aria-label="Proposta di turni">
        <div class="voto">${v.totale}<small>MyShift Score</small></div>
        <dl class="misure">${m.map(([n, x]) => `<div><dt>${n}</dt><dd>${x} su 100<i style="--n:${x}%"></i></dd></div>`).join("")}<div><dt>Costo della settimana</dt><dd>${euro(v.costo)}</dd></div></dl>
        <div class="scelte"><button class="pieno" data-fai="applica">Applica</button><button class="vuoto" data-fai="scarta">Scarta</button></div></section>`;
    }
    const stato = scoperti ? `<span class="stato male">${scoperti === 1 ? "1 turno scoperto" : scoperti + " turni scoperti"}</span>` : `<span class="stato bene">Settimana coperta</span>`;
    const colonne = GIORNI.map((g, n) => {
      const righe = tutti.filter((s) => s.giorno === n).map((s) => {
        const k = chiave(s), e = k in mappa ? mappa[k] : -1, nome = s.ruolo.nome + (s.ruolo.servono > 1 ? " " + (s.n + 1) : "");
        const opz = persone.map((p, i) => ({ p, i })).filter((x) => x.p.ruoli.includes(s.ruolo.id)).map(({ p, i }) => {
          const no = perche(p, i, s, mappa);
          return `<option value="${i}"${i === e ? " selected" : ""}${no && i !== e ? " disabled" : ""}>${p.nome}${no && i !== e ? ", " + no : ""}</option>`;
        }).join("");
        const diverso = proposta && e >= 0 && turni[k] !== e;
        return `<label class="posto${e < 0 ? " scoperto" : ""}${diverso ? " nuovo" : ""}" style="--c:${COLORI[s.ruolo.reparto]}"><small>${nome}, ${orario(s.ruolo)}</small><select data-posto="${k}" aria-label="${nome}, ${g}"><option value="-1"${e < 0 ? " selected" : ""}>Scoperto</option>${opz}</select></label>`;
      }).join("");
      return `<section class="giorno${n === oggiN ? " oggi" : ""}"><h2>${g}<span>${breve(giornoData(n))}</span></h2>${righe || "<small>Nessun turno richiesto</small>"}</section>`;
    }).join("");
    return `<h1>${D.locale}</h1><p class="sotto">Settimana dal ${breve(giornoData(0))} al ${breve(giornoData(6))}. Scegli una strategia e genera i turni, oppure tocca un nome per cambiarlo a mano.</p>
      <div class="barra"><fieldset class="strategie" style="border-width:1px"><legend hidden>Strategia</legend>${Object.entries(STRATEGIE).map(([k, n]) => `<label><input type="radio" name="strategia" value="${k}"${k === strategia ? " checked" : ""}><span>${n}</span></label>`).join("")}</fieldset>
      <button class="${proposta ? "vuoto" : "pieno"}" data-fai="genera">${proposta ? "Genera di nuovo" : "Genera i turni"}</button>${stato}</div>
      ${testa}<div class="settimana">${colonne}</div>
      <p class="legenda">${Object.entries(COLORI).map(([n, c]) => `<span style="--c:${c}">${n}</span>`).join("")}</p>`;
  }

  const vRuoli = () => `<h1>Fabbisogno</h1><p class="sotto">Quante persone servono ogni giorno per ogni ruolo, e a che ora iniziano. Cambia un numero e poi genera di nuovo i turni.</p>
    <div class="carte">${ruoli.map((r, i) => `<section class="carta" style="border-top:4px solid ${COLORI[r.reparto]}"><h2>${r.nome}</h2><p>${r.reparto}, fine turno alle ${fine(r)}</p><div class="campi">
      <label>Persone<input type="number" inputmode="numeric" min="0" max="4" value="${r.servono}" data-ruolo="${i}" data-campo="servono"></label>
      <label>Inizio<input type="time" value="${r.inizio}" data-ruolo="${i}" data-campo="inizio"></label>
      <label>Ore<input type="number" inputmode="decimal" min="2" max="8" step="0.5" value="${r.ore}" data-ruolo="${i}" data-campo="ore"></label></div></section>`).join("")}</div>
    <p style="margin-top:20px"><button class="pieno" data-vai="turni">Vai ai turni</button></p>`;

  const vPersone = () => `<h1>Personale</h1><p class="sotto">Ruoli, ore di contratto e giorni di riposo. MyShift non mette mai un turno in un giorno di riposo e non supera le ore del contratto.</p>
    <div class="carte">${persone.map((p, i) => { const o = oreDi(i, turni); return `<section class="carta"><h2>${p.nome}</h2><p>${p.ruoli.map((r) => ruoli.find((x) => x.id === r).nome).join(", ")}, ${num(p.costo, 2)} € l’ora</p>
      <div class="ore"><span>${num(o)} ore questa settimana</span><span>su ${p.oreSettimana}</span></div><div class="pieni"><i style="width:${Math.min(100, (100 * o) / p.oreSettimana)}%"></i></div>
      <small>Giorni di riposo</small><div class="riposi">${GIORNI.map((g, n) => `<button data-riposo="${i}|${n}" aria-pressed="${p.riposi.includes(n)}" aria-label="${g}">${g.slice(0, 2)}</button>`).join("")}</div></section>`; }).join("")}</div>`;

  const turnoOggi = (e) => posti().find((s) => s.giorno === oggiN && turni[chiave(s)] === e);
  const ultimo = (e) => timbri.filter((t) => t.e === e).at(-1);
  function vTimbra() {
    const lista = persone.map((p, i) => ({ p, i, t: turnoOggi(i), u: ultimo(i) })).filter((x) => x.t || x.u);
    if (!lista.some((x) => x.i === scelto)) { scelto = null; pin = ""; }
    if (!lista.length) return `<h1>Timbratura</h1><p class="sotto">Per oggi non ci sono ancora turni. Genera la settimana, applicala e poi torna qui a timbrare.</p><button class="pieno" data-vai="turni">Vai ai turni</button>`;
    const s = scelto === null ? null : persone[scelto], dentro = s && ultimo(scelto)?.tipo === "entrata";
    return `<h1>Timbratura</h1><p class="sotto">Il tablet all’ingresso. Ognuno sceglie il proprio nome e scrive il PIN.</p>
      <div class="timbro"><div class="elenco">${lista.map(({ p, i, t, u }) => `<button data-chi="${i}" aria-pressed="${i === scelto}"><span><b>${p.nome}</b><small>${t ? `${t.ruolo.nome}, ${t.ruolo.inizio}–${fine(t.ruolo)}` : "Turno cambiato"}</small></span><em class="${u?.tipo === "entrata" ? "dentro" : ""}">${u ? (u.tipo === "entrata" ? "Entrata alle " : "Uscita alle ") + u.ora : "Da timbrare"}</em></button>`).join("")}</div>
      <div class="tastiera"><h2>${s ? s.nome : "Scegli un nome"}</h2><p>${s ? `Scrivi il PIN per ${dentro ? "l’uscita" : "l’entrata"}. In questa demo è ${s.pin}.` : "Tocca un nome dall’elenco, poi scrivi il PIN."}</p>
      <div class="punti" aria-hidden="true">${[0, 1, 2, 3].map((n) => `<i class="${n < pin.length ? "on" : ""}"></i>`).join("")}</div>
      <div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-tasto="${n}"${s ? "" : " disabled"}>${n}</button>`).join("")}<button class="testo" data-tasto="tutto"${s ? "" : " disabled"}>Azzera</button><button data-tasto="0"${s ? "" : " disabled"}>0</button><button class="testo" data-tasto="via"${s ? "" : " disabled"}>Indietro</button></div></div></div>`;
  }

  // Due settimane passate di esempio, sempre uguali a ogni visita.
  const storico = (() => {
    const righe = [], g = M.genera(D.ruoli, D.persone, "equilibrato", []);
    let n = 5; const caso = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let sett = 2; sett >= 1; sett--) g.posti.forEach((s, i) => {
      const e = g.scelta[i]; if (e < 0) return;
      const d = giornoData(s.giorno); d.setDate(d.getDate() - 7 * sett);
      const scarto = Math.round(caso() * 6 - 2) * 5; // da 10 minuti in meno a 20 in più
      righe.push({ d, e, previste: s.ruolo.ore, fatte: s.ruolo.ore + scarto / 60 });
    });
    return righe.sort((a, b) => a.d - b.d || a.e - b.e);
  })();
  const totali = () => D.persone.map((p, e) => {
    const r = storico.filter((x) => x.e === e), previste = r.reduce((t, x) => t + x.previste, 0), fatte = r.reduce((t, x) => t + x.fatte, 0);
    return { nome: p.nome, turni: r.length, previste, fatte, scarto: fatte - previste };
  });
  const segno = (n) => (Math.abs(n) < 0.05 ? "0" : (n > 0 ? "+" : "−") + num(Math.abs(n)));
  const data = (d) => due(d.getDate()) + "/" + due(d.getMonth() + 1) + "/" + d.getFullYear();
  function vPresenze() {
    return `<h1>Presenze</h1><p class="sotto">Le ultime due settimane, dal ${data(storico[0].d)} al ${data(storico.at(-1).d)}. Le ore previste dai turni accanto a quelle timbrate.</p>
      <div class="barra"><button class="pieno" data-fai="scarica">Scarica per Excel</button><button class="vuoto" data-fai="stampa">Stampa o salva in PDF</button></div>
      <div class="tabella"><table><thead><tr><th scope="col">Nome</th><th scope="col">Turni</th><th scope="col">Previste</th><th scope="col">Timbrate</th><th scope="col">Differenza</th></tr></thead><tbody>${totali().map((t) => `<tr><td>${t.nome}</td><td>${t.turni}</td><td>${num(t.previste)}</td><td>${num(t.fatte)}</td><td class="${t.scarto < -0.05 ? "meno" : ""}">${segno(t.scarto)}</td></tr>`).join("")}</tbody></table></div>
      ${timbri.length ? `<h2>Timbrature di oggi</h2><div class="tabella"><table><thead><tr><th scope="col">Nome</th><th scope="col">Tipo</th><th scope="col">Ora</th></tr></thead><tbody>${timbri.map((t) => `<tr><td>${persone[t.e].nome}</td><td>${t.tipo}</td><td>${t.ora}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
  }
  function scarica() {
    const v = (n) => n.toFixed(2).replace(".", ",");
    const righe = [["Data", "Nome", "Ore previste", "Ore timbrate"], ...storico.map((r) => [data(r.d), D.persone[r.e].nome, v(r.previste), v(r.fatte)])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + righe.map((r) => r.join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    a.download = "myshift-presenze-demo.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    annuncia("File scaricato, si apre con Excel.");
  }

  const VISTE = { turni: vTurni, ruoli: vRuoli, persone: vPersone, timbra: vTimbra, presenze: vPresenze };
  // Ridisegna e rimette il cursore dov’era, per chi usa la tastiera.
  function disegna() {
    const a = document.activeElement, attr = vista.contains(a) && [...a.attributes].filter((x) => x.name.startsWith("data-"));
    const segna = attr && attr.length ? attr.map((x) => `[${x.name}="${x.value}"]`).join("") : a?.name === "strategia" ? `[name=strategia][value=${a.value}]` : "";
    vista.innerHTML = VISTE[quale]();
    if (segna) vista.querySelector(segna)?.focus({ preventScroll: true });
  }
  function vai(v) {
    quale = v; $("#annuncio").classList.remove("su");
    document.querySelectorAll("#nav button").forEach((b) => { const si = b.dataset.vista === v; si ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); if (si) b.scrollIntoView({ block: "nearest", inline: "center" }); });
    disegna(); window.scrollTo(0, 0); vista.focus({ preventScroll: true });
  }

  function genera() {
    const g = M.genera(ruoli, persone, strategia, memoria());
    proposta = {};
    // Chi aveva già quel turno resta sulla sua riga, gli altri riempiono i posti rimasti.
    for (let giorno = 0; giorno < 7; giorno++) for (const r of ruoli) {
      const righe = g.posti.map((s, i) => ({ k: chiave(s), e: g.scelta[i], s })).filter((x) => x.s.giorno === giorno && x.s.ruolo === r);
      const chi = righe.map((x) => x.e).filter((e) => e >= 0);
      righe.forEach((x) => { const n = chi.indexOf(turni[x.k]); if (n >= 0) { proposta[x.k] = turni[x.k]; chi.splice(n, 1); } });
      righe.forEach((x) => { if (!(x.k in proposta) && chi.length) proposta[x.k] = chi.shift(); });
    }
    disegna();
    const vuoti = g.scelta.filter((e) => e < 0).length;
    annuncia(vuoti ? `Proposta pronta, ma ${vuoti === 1 ? "un turno resta scoperto" : vuoti + " turni restano scoperti"}. Le persone o le ore non bastano.` : "Proposta pronta, tutti i turni sono coperti.");
  }

  function tasto(t) {
    if (scelto === null) return;
    if (t === "tutto") pin = ""; else if (t === "via") pin = pin.slice(0, -1); else if (pin.length < 4) pin += t;
    if (pin.length === 4) {
      if (pin === persone[scelto].pin) {
        const tipo = ultimo(scelto)?.tipo === "entrata" ? "uscita" : "entrata", o = new Date(), ora = due(o.getHours()) + ":" + due(o.getMinutes());
        timbri.push({ e: scelto, tipo, ora });
        annuncia(`${persone[scelto].nome}, ${tipo} registrata alle ${ora}.`);
        scelto = null;
      } else annuncia("PIN sbagliato, riprova.");
      pin = "";
    }
    disegna();
  }

  $("#nav").addEventListener("click", (e) => { const b = e.target.closest("[data-vista]"); if (b) vai(b.dataset.vista); });
  vista.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.vai) vai(d.vai);
    else if (d.fai === "genera") genera();
    else if (d.fai === "applica") { turni = { ...proposta }; proposta = null; disegna(); annuncia("Turni applicati. Ora puoi provare la timbratura."); }
    else if (d.fai === "scarta") { proposta = null; disegna(); annuncia("Proposta scartata, i turni di prima sono al loro posto."); }
    else if (d.fai === "scarica") scarica();
    else if (d.fai === "stampa") window.print();
    else if (d.chi) { scelto = +d.chi; pin = ""; disegna(); if (matchMedia("(max-width:760px)").matches) $(".tastiera").scrollIntoView({ block: "center" }); }
    else if (d.tasto) tasto(d.tasto);
    else if (d.riposo) {
      const [i, g] = d.riposo.split("|").map(Number), r = persone[i].riposi;
      r.includes(g) ? r.splice(r.indexOf(g), 1) : r.push(g);
      const via = ripulisci(); disegna();
      annuncia(via ? `${via === 1 ? "Un turno è rimasto scoperto" : via + " turni sono rimasti scoperti"}. Genera di nuovo per coprire.` : "Riposo aggiornato.");
    }
  });
  vista.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset;
    if (t.name === "strategia") { strategia = t.value; if (proposta) genera(); }
    else if (d.posto) { const m = correnti(); +t.value < 0 ? delete m[d.posto] : (m[d.posto] = +t.value); disegna(); }
    else if (d.ruolo) {
      const r = ruoli[+d.ruolo];
      if (d.campo === "inizio") { if (t.value) r.inizio = t.value; }
      else { const n = Number(t.value), min = +t.min, max = +t.max; r[d.campo] = t.value === "" || isNaN(n) ? r[d.campo] : Math.min(max, Math.max(min, d.campo === "servono" ? Math.round(n) : Math.round(n * 2) / 2)); }
      ripulisci(); disegna(); annuncia("Fabbisogno aggiornato.");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (quale !== "timbra" || scelto === null || e.ctrlKey || e.metaKey) return;
    if (/^\d$/.test(e.key)) tasto(e.key); else if (e.key === "Backspace") tasto("via");
  });
  disegna();
})();
