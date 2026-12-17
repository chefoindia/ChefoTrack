/* HTML for map markers. Everything interpolated is escaped. Classes live in app/globals.css. */

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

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

/**
 * A person on the map: a photo/initials pin standing on the exact spot, with a name tag above it
 * that says who it is and how fresh the position is. The bottom tip of the pin is the location.
 */
export function personMarkerHtml(o: {
  name: string;
  initials: string;
  photoUrl?: string | null;
  color: string;
  status: string;
  detail?: string | null;
  live?: boolean;
  problem?: boolean;
  selected?: boolean;
  stale?: boolean;
  compact?: boolean;
}) {
  const head = o.photoUrl
    ? `<img src="${esc(o.photoUrl)}" alt="" referrerpolicy="no-referrer" />`
    : `<span>${esc(o.initials)}</span>`;
  const cls = ["ct-person", o.selected && "ct-person--selected", o.stale && "ct-person--stale", o.problem && "ct-person--problem"].filter(Boolean).join(" ");
  const shownName = o.compact && !o.selected ? o.name.split(" ")[0] : o.name;
  return `<div class="${cls}" style="--c:${o.color}">
    <div class="ct-person__tag">
      <b>${esc(shownName)}</b>
      <span><i style="background:${o.color}"></i>${esc(o.status)}${o.detail ? ` · ${esc(o.detail)}` : ""}</span>
    </div>
    <div class="ct-person__pin">
      <div class="ct-person__head">${head}</div>
      <div class="ct-person__tail"></div>
    </div>
    <div class="ct-person__ground">${o.live ? `<span class="ct-person__pulse"></span>` : ""}</div>
  </div>`;
}

/**
 * A numbered stop on a route: a round number badge sitting on the spot, with a small tag above it
 * (how long, and where). The bottom of the badge's tail is the location.
 */
export function stopMarkerHtml(o: { n: number | string; tag?: string | null; sub?: string | null; color?: string; active?: boolean }) {
  return `<div class="ct-stop${o.active ? " ct-stop--active" : ""}" style="--c:${o.color ?? "#F2B705"}">
    ${o.tag ? `<div class="ct-stop__tag"><b>${esc(o.tag)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ""}</div>` : ""}
    <div class="ct-stop__num">${esc(String(o.n))}</div>
    <div class="ct-stop__tail"></div>
  </div>`;
}
