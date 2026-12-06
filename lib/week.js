// Semana do concurso: de segunda (00:00, hora de Lisboa ≈ UTC) a domingo. Devolve ex.: "2026-12-07" (a segunda-feira)
export function weekKey(t) {
  const d = new Date(t || Date.now()); const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10);
}
