/* ⚠ DATI INVENTATI DI PROVA (22/12/2026) — da togliere quando arrivano quelli veri.
   Il calendario completo su tuttocampo e' visibile solo agli utenti registrati: per vedere il sito «pieno»
   1) alle partite gia' giocate senza risultato si da' un risultato inventato;
   2) si aggiungono partite future inventate (sabati, alternando casa e trasferta) contro le squadre del girone.
   Ogni partita inventata ha «demo: true». Per spegnere tutto: togliere lo <script> di questo file dalle pagine. */
(function () {
  const D = window.FC5; if (!D) return;
  const FER = 'Real Ferentino Calcio a 5', CASA = { campo: 'ITIS Don Giuseppe Morosini', indirizzo: 'Via Casilina Sud 189, Ferentino (FR)' };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; // sempre gli stessi numeri a ogni caricamento
  const score = () => `${Math.floor(rnd() * 7)}-${Math.floor(rnd() * 7)}`;
  const plan = { prima: { n: 12, ora: ['18:00', '20:30'] }, u21: { n: 8, ora: ['16:00', '17:30'] } };
  for (const c of D.categorie) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    // 1) risultati inventati per le partite gia' giocate
    for (const m of c.partite) if (!m.risultato && new Date(m.data + 'T23:59') < today) { m.risultato = score(); m.demo = true; }
    // 2) partite future inventate
    const p = plan[c.id]; if (!p || !c.classifica || !c.classifica.length) continue;
    const used = new Set(c.partite.filter(m => new Date(m.data) >= today).map(m => m.casa === FER ? m.ospite : m.casa));
    const rivals = c.classifica.filter(t => t.squadra !== FER && !used.has(t.squadra));
    const last = c.partite.map(m => new Date(m.data + 'T12:00')).sort((a, b) => b - a)[0] || new Date();
    const d = new Date(last); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); // il sabato dopo l'ultima partita
    for (let i = 0; i < p.n && i < rivals.length; i++, d.setDate(d.getDate() + 7)) {
      const t = rivals[i], home = i % 2 === 0;
      c.partite.push({
        data: iso(d), ora: p.ora[home ? 0 : 1],
        casa: home ? FER : t.squadra, ospite: home ? t.squadra : FER,
        stemma_casa: home ? 'assets/logo/stemma.png' : t.stemma, stemma_ospite: home ? t.stemma : 'assets/logo/stemma.png',
        risultato: null, campo: home ? CASA.campo : (t.campo || 'Campo da definire'), indirizzo: home ? CASA.indirizzo : (t.indirizzo || ''), demo: true,
      });
    }
  }
})();
