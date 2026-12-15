/* HTML for map markers. Everything interpolated is escaped. Classes live in app/globals.css. */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function employeeMarkerHtml(o: { initials: string; color: string; pulse?: boolean; ring?: boolean; label?: string | null; selected?: boolean; faded?: boolean }) {
  return `<div class="ct-marker${o.selected ? " ct-marker--selected" : ""}" style="${o.faded ? "opacity:.8" : ""}">
    <div class="ct-marker__dot" style="background:${o.color}">
      ${o.pulse ? `<span class="ct-marker__pulse" style="background:${o.color}"></span>` : ""}
      ${o.ring ? `<span class="ct-marker__ring"></span>` : ""}
      <span style="position:relative">${esc(o.initials)}</span>
    </div>
    ${o.label ? `<div class="ct-marker__label">${esc(o.label)}</div>` : ""}
  </div>`;
}

export function pinHtml(color: string, text = "") {
  return `<div class="ct-pin"><div class="ct-pin__head" style="background:${color}"><span>${esc(text)}</span></div></div>`;
}

export function dotHtml(color: string, size = 14) {
  return `<div class="ct-small" style="background:${color};width:${size}px;height:${size}px"></div>`;
}
