// Lee un calendario iCal y devuelve los eventos que tocan el intervalo [from, to), con las repeticiones ya desplegadas.
export function expand(ICAL, text, from, to) {
  const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const lo = ymd(new Date(+from - 864e5)), hi = ymd(new Date(+to + 864e5));
  const u = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
  const day = (b, k) => (b.match(new RegExp("^" + k + "(?:;[^:\\n]*)?:(\\d{8})", "m")) || [])[1];
  // Descarta antes de analizar lo que no puede caer en el intervalo (calendarios con años de historia)
  const keep = (u.match(/BEGIN:VEVENT\n[\s\S]*?\nEND:VEVENT/g) || []).filter((b) => {
    if (/^RECURRENCE-ID/m.test(b)) return true;
    const s = day(b, "DTSTART");
    if (!s || s > hi) return false;
    if (/^RRULE|^RDATE/m.test(b)) { const un = (b.match(/^RRULE.*UNTIL=(\d{8})/m) || [])[1]; return !un || un >= lo || (day(b, "DTEND") || s) >= lo; }
    return /^DURATION/m.test(b) || (day(b, "DTEND") || s) >= lo;
  });
  const tzs = u.match(/BEGIN:VTIMEZONE\n[\s\S]*?\nEND:VTIMEZONE/g) || [];
  const root = new ICAL.Component(ICAL.parse(["BEGIN:VCALENDAR", "VERSION:2.0", ...tzs, ...keep, "END:VCALENDAR"].join("\r\n")));
  for (const z of root.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(z);
  const by = new Map();
  for (const c of root.getAllSubcomponents("vevent")) { const id = c.getFirstPropertyValue("uid"); if (!by.has(id)) by.set(id, []); by.get(id).push(c); }
  const out = [];
  const iso = (t) => t.isDate ? t.toString() : t.toJSDate().toISOString();
  const add = (ev, s, e, rid) => {
    if (String(ev.component.getFirstPropertyValue("status") || "").toUpperCase() === "CANCELLED") return;
    const a = s.toJSDate(), b = e.toJSDate();
    if (!(a < to && (b > from || (+a === +b && a >= from)))) return;
    out.push({ id: ev.uid + (rid ? "|" + rid : ""), title: ev.summary || "(Sin título)", loc: ev.location || "", desc: String(ev.description || "").replace(/\r/g, "").trim().slice(0, 3000), allDay: s.isDate, start: iso(s), end: iso(e) });
  };
  for (const comps of by.values()) {
    const master = comps.find((c) => !c.hasProperty("recurrence-id"));
    const exc = comps.filter((c) => c.hasProperty("recurrence-id"));
    try {
      if (!master) { for (const c of exc) { const e = new ICAL.Event(c); add(e, e.startDate, e.endDate, e.recurrenceId.toString()); } continue; }
      // una serie hecha solo de fechas sueltas (RDATE sin RRULE): el lector se salta el primer día, que es DTSTART. Se añade como una fecha más
      if (master.hasProperty("rdate") && !master.hasProperty("rrule")) {
        const p = new ICAL.Property("rdate", master), d = master.getFirstProperty("dtstart");
        if (d.getParameter("tzid")) p.setParameter("tzid", d.getParameter("tzid"));
        if (d.type === "date") p.resetType("date");
        p.setValue(d.getFirstValue()); master.addProperty(p);
      }
      const ev = new ICAL.Event(master, { exceptions: exc });
      if (!ev.isRecurring()) { add(ev, ev.startDate, ev.endDate, ""); continue; }
      const it = ev.iterator(), vistas = new Set(); let n, i = 0;
      while ((n = it.next()) && i++ < 20000) {
        if (n.toJSDate() >= to) break;
        if (vistas.has(n.toString())) continue; vistas.add(n.toString());
        const o = ev.getOccurrenceDetails(n);
        add(o.item, o.startDate, o.endDate, n.toString());
      }
      // una repetición movida desde más tarde hacia dentro del intervalo
      for (const c of exc) { const e = new ICAL.Event(c); if (e.recurrenceId.toJSDate() >= to) add(e, e.startDate, e.endDate, e.recurrenceId.toString()); }
    } catch (_) { /* un evento raro no debe tumbar el resto */ }
  }
  return out.sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0);
}
