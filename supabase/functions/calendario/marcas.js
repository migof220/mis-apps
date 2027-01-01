// Añade a los eventos de Google las marcas guardadas en docs (app=tareas, col=sim; data: s = lo que se ve, d = primer día, h = último, incluido), como eventos de día entero.
// La app no las escribe. La que también está en Google, con el mismo título y los mismos días, sale una sola vez.
const DIA = /^\d{4}-\d\d-\d\d$/;
const t0 = (d) => DIA.test(d) ? Date.parse(d + "T00:00:00Z") : NaN;
const esDia = (d) => { const t = t0(d); return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === d; };
const clave = (e) => e.title.replace(/[\s\uFE0E\uFE0F]/g, "") + "|" + e.start + "|" + e.end;
export function conMarcas(events, filas, from, to) {
  const ya = new Set(events.filter((e) => e.allDay).map(clave)), mas = [];
  for (const f of Array.isArray(filas) ? filas : []) {
    const { s, d, h } = f?.data || {};
    // con letras o números sería una cita, no una marca
    if (typeof s !== "string" || !s.trim() || /[\p{L}\p{N}]/u.test(s) || !esDia(d) || !esDia(h) || h < d) continue;
    const e = { id: "marca:" + f.id, title: s.trim(), loc: "", desc: "", allDay: true, start: d, end: new Date(t0(h) + 864e5).toISOString().slice(0, 10) };
    // from es la medianoche de aquí, que en hora UTC aún es el día de antes: 3 h de margen para no dar la que acabó ese día
    if (t0(d) < +to && t0(e.end) > +from + 108e5 && !ya.has(clave(e))) mas.push(e);
  }
  return mas.length ? [...events, ...mas].sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0) : events;
}
