// Dati di esempio della demo di MyShift. Persone e locale sono inventati.
(function (root) {
  const dati = {
    locale: "Trattoria Demo",
    ruoli: [
      { id: "chef", nome: "Chef", reparto: "Cucina", servono: 1, inizio: "18:00", ore: 5 },
      { id: "aiuto", nome: "Aiuto chef", reparto: "Cucina", servono: 1, inizio: "18:00", ore: 5 },
      { id: "lava", nome: "Lavapiatti", reparto: "Cucina", servono: 1, inizio: "19:00", ore: 5 },
      { id: "maitre", nome: "Maître", reparto: "Sala", servono: 1, inizio: "19:00", ore: 5 },
      { id: "sala", nome: "Cameriere", reparto: "Sala", servono: 2, inizio: "19:00", ore: 5 },
      { id: "bar", nome: "Barman", reparto: "Bar", servono: 1, inizio: "18:30", ore: 5.5 },
    ],
    // riposi e preferiti usano 0 per lunedì e 6 per domenica
    persone: [
      { id: "giulia", nome: "Giulia Bianchi", ruoli: ["chef"], oreSettimana: 30, oreGiorno: 8, costo: 14, riposi: [0], preferiti: [], pin: "1111" },
      { id: "marco", nome: "Marco Rossi", ruoli: ["aiuto", "chef"], oreSettimana: 30, oreGiorno: 8, costo: 13, riposi: [1], preferiti: [], pin: "2222" },
      { id: "paolo", nome: "Paolo Neri", ruoli: ["aiuto", "lava"], oreSettimana: 30, oreGiorno: 8, costo: 12, riposi: [], preferiti: [], pin: "3333" },
      { id: "davide", nome: "Davide Greco", ruoli: ["lava"], oreSettimana: 25, oreGiorno: 8, costo: 9, riposi: [3], preferiti: [], pin: "4444" },
      { id: "elena", nome: "Elena Conti", ruoli: ["maitre", "sala"], oreSettimana: 30, oreGiorno: 8, costo: 12, riposi: [], preferiti: [5], pin: "5555" },
      { id: "luca", nome: "Luca Ferrari", ruoli: ["sala"], oreSettimana: 30, oreGiorno: 8, costo: 8.5, riposi: [2], preferiti: [], pin: "6666" },
      { id: "anna", nome: "Anna Villa", ruoli: ["sala", "maitre"], oreSettimana: 30, oreGiorno: 8, costo: 10, riposi: [], preferiti: [], pin: "7777" },
      { id: "chiara", nome: "Chiara Serra", ruoli: ["sala"], oreSettimana: 30, oreGiorno: 8, costo: 9, riposi: [], preferiti: [4], pin: "8888" },
      { id: "sara", nome: "Sara Romano", ruoli: ["bar"], oreSettimana: 30, oreGiorno: 8, costo: 11, riposi: [], preferiti: [6], pin: "9999" },
      { id: "nico", nome: "Nico Ricci", ruoli: ["bar", "sala"], oreSettimana: 25, oreGiorno: 8, costo: 14, riposi: [], preferiti: [], pin: "1234" },
    ],
  };
  if (typeof module !== "undefined") module.exports = dati; else root.DatiDemo = dati;
})(typeof window !== "undefined" ? window : globalThis);
