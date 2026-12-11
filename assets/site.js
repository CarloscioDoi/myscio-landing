// Menu su telefono
const tasto = document.querySelector('.apri-menu'), menu = document.getElementById('menu');
tasto?.addEventListener('click', () => {
  const aperto = menu.classList.toggle('aperto');
  tasto.setAttribute('aria-expanded', aperto);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('aperto')) { menu.classList.remove('aperto'); tasto.setAttribute('aria-expanded', false); tasto.focus(); }
});

// Mappa a costellazione in home
const mappa = document.getElementById('mappa');
if (mappa) {
  const nodi = {
    core: { x: 50, y: 50, c: 'centro', h: 'MySciò', u: '/about', d: 'Un unico modo di pensare, molte forme.' },
    think: { x: 50, y: 21, c: 'nodo', h: '<small>THINK</small><b>System<br>Thinking</b>', u: '/system-thinking', d: 'Sistemi, territorio e innovazione.' },
    imagine: { x: 79, y: 50, c: 'nodo', h: '<small>IMAGINE</small><b>Visual<br>AI</b>', u: '/visual-ai', d: 'Storie, immagini e cinema.' },
    feel: { x: 50, y: 79, c: 'nodo', h: '<small>FEEL</small><b>Sound<br>Lab</b>', u: '/sound-lab', d: 'Musica originale e identità sonore.' },
    build: { x: 21, y: 50, c: 'nodo', h: '<small>BUILD</small><b>Digital<br>Lab</b>', u: '/digital-lab', d: 'Sette applicazioni, su richiesta.' },
    turtle: { x: 20, y: 14, c: 'punto', i: 'turtles/29.webp', u: '/progetti/vietri-turtles', d: 'VietriTurtles, raccontare e proteggere il mare.' },
    vizzy: { x: 84, y: 17, c: 'punto', i: 'film/vizzyenz.jpg', u: '/visual-ai#vizzyenz', d: 'Vizzyenz, un film per le Luci d’Artista.' },
    vice: { x: 93, y: 74, c: 'punto', i: 'film/vice-actually.jpg', u: '/visual-ai#vice-actually', d: 'Vice Actually, il Natale di Viziati.' },
    incubo: { x: 73, y: 91, c: 'punto', i: 'film/da-incubo-01-stella-michelin.jpg', u: '/visual-ai#da-incubo-01-stella-michelin', d: 'Viziati da Incubo, la serie.' },
    haccp: { x: 9, y: 76, c: 'punto', i: 'img/haccpplay.png', u: '/digital-lab#haccpplay', d: 'HACCPPLAY, autocontrollo senza pensieri.' },
    globish: { x: 27, y: 91, c: 'punto', i: 'img/globish.png', u: '/digital-lab#globish', d: 'Globish Essenziale, parlare davvero.' },
  };
  const legami = [['core','think'],['core','imagine'],['core','feel'],['core','build'],['think','turtle'],['turtle','imagine'],['imagine','vizzy'],['imagine','vice'],['vice','feel'],['feel','incubo'],['incubo','imagine'],['build','haccp'],['build','globish'],['globish','feel'],['build','turtle'],['think','vizzy']];
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<circle class="ring" cx="50" cy="50" r="29"/><circle class="ring spin" cx="50" cy="50" r="47"/>';
  mappa.prepend(svg);
  const linee = legami.map(([a, b]) => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', nodi[a].x); l.setAttribute('y1', nodi[a].y);
    l.setAttribute('x2', nodi[b].x); l.setAttribute('y2', nodi[b].y);
    svg.appendChild(l);
    return { l, a, b };
  });
  const didascalia = document.getElementById('didascalia');
  for (const [k, n] of Object.entries(nodi)) {
    const el = document.createElement('a');
    el.className = 'n ' + n.c;
    el.href = n.u;
    if (k !== 'core') { el.style.left = n.x + '%'; el.style.top = n.y + '%'; }
    el.innerHTML = n.i ? `<img src="/assets/${n.i}" alt="${n.d}">` : n.h;
    const accendi = () => { didascalia.textContent = n.d; linee.forEach(o => o.l.classList.toggle('on', o.a === k || o.b === k)); };
    el.addEventListener('mouseenter', accendi);
    el.addEventListener('focus', accendi);
    mappa.appendChild(el);
  }
}

// Un solo video alla volta
document.addEventListener('play', e => {
  if (e.target.tagName !== 'VIDEO') return;
  document.querySelectorAll('video').forEach(v => v !== e.target && v.pause());
}, true);

// Lettore musicale
const lettore = document.querySelector('.lettore');
if (lettore) {
  const audio = lettore.querySelector('audio');
  const brani = [...document.querySelectorAll('.album li button')];
  const play = lettore.querySelector('[data-a=play]');
  const posizione = lettore.querySelector('.posizione'), volume = lettore.querySelector('.volume');
  const tempo = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  let corrente = null;
  const suona = b => {
    corrente?.classList.remove('suona');
    corrente = b;
    b.classList.add('suona');
    audio.src = b.dataset.src;
    audio.volume = volume.value / 100;
    lettore.hidden = false;
    document.body.classList.add('con-lettore');
    lettore.querySelector('.ora strong').textContent = b.dataset.titolo;
    lettore.querySelector('.ora small').textContent = b.dataset.album;
    audio.play().catch(() => {});
  };
  // avanti e indietro restano dentro la compilation, che ricomincia quando finisce
  const salta = passo => {
    const lista = brani.filter(b => b.dataset.album === corrente.dataset.album);
    suona(lista[(lista.indexOf(corrente) + passo + lista.length) % lista.length]);
  };
  brani.forEach(b => b.addEventListener('click', () => suona(b)));
  document.querySelectorAll('.album').forEach(a => a.querySelector('.ascolta').addEventListener('click', () => suona(a.querySelector('li button'))));
  play.addEventListener('click', () => audio.paused ? audio.play() : audio.pause());
  lettore.querySelector('[data-a=prima]').addEventListener('click', () => salta(-1));
  lettore.querySelector('[data-a=dopo]').addEventListener('click', () => salta(1));
  audio.addEventListener('ended', () => salta(1));
  audio.addEventListener('play', () => play.textContent = '⏸');
  audio.addEventListener('pause', () => play.textContent = '▶');
  audio.addEventListener('timeupdate', () => {
    lettore.querySelector('[data-t=ora]').textContent = tempo(audio.currentTime);
    if (audio.duration) posizione.value = audio.currentTime / audio.duration * 1000;
  });
  audio.addEventListener('loadedmetadata', () => lettore.querySelector('[data-t=tot]').textContent = tempo(audio.duration));
  posizione.addEventListener('input', () => { if (audio.duration) audio.currentTime = posizione.value / 1000 * audio.duration; });
  volume.addEventListener('input', () => audio.volume = volume.value / 100);
}

// Modulo contatti: prepara l'email nel programma di posta del visitatore
const modulo = document.getElementById('modulo');
modulo?.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(modulo);
  const corpo = `${d.get('messaggio')}\n\n${d.get('nome')}\n${d.get('email')}`;
  location.href = `mailto:${modulo.dataset.email}?subject=${encodeURIComponent('Dal sito, ' + d.get('area'))}&body=${encodeURIComponent(corpo)}`;
  modulo.querySelector('.esito').textContent = `Si apre la tua posta con il messaggio pronto, premi Invia. Se non si apre, scrivi a ${modulo.dataset.email}.`;
});
document.querySelector('.modulo .copia')?.addEventListener('click', async e => {
  const m = e.target.closest('.modulo'), esito = m.querySelector('.esito');
  try { await navigator.clipboard.writeText(m.dataset.email); esito.textContent = `Ho copiato l’indirizzo ${m.dataset.email}`; }
  catch { esito.textContent = `Scrivi a ${m.dataset.email}`; }
});

document.querySelectorAll('.pezzo').forEach(function(p){
  var foto=p.querySelector('.pz-foto'), tasti=p.querySelectorAll('.pz-viste button');
  tasti.forEach(function(b){b.addEventListener('click',function(){
    foto.src=b.dataset.foto; tasti.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
  })});
});


// Avviso per i contenuti originali; i materiali di terzi mantengono le proprie licenze.
const bloccoLegale = [...document.querySelectorAll('footer h2')].find(
  titolo => titolo.textContent.trim() === 'Note legali'
)?.parentElement;
if (bloccoLegale && !bloccoLegale.querySelector('.avviso-copyright')) {
  const nota = document.createElement('p');
  nota.className = 'avviso-copyright';
  nota.append('© 2026 Carlo Maria Sciortino. Tutti i diritti riservati sui contenuti originali di sua titolarità. Per richieste di riutilizzo: ');
  const recapito = document.createElement('a');
  recapito.href = 'mailto:info@myscio.it';
  recapito.textContent = 'info@myscio.it';
  nota.append(recapito, '.');
  bloccoLegale.append(nota);
}
