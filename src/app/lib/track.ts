/**
 * Counts page views and presses on links to our other sites (api/track.ts). No cookies and nothing stored in the browser.
 * Browsers that send "Do Not Track" or Global Privacy Control are not counted.
 */
const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
const off = nav.doNotTrack === "1" || nav.globalPrivacyControl === true;

const send = (data: Record<string, unknown>) => {
  if (off) return;
  void fetch("/api/track", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).catch(() => {});
};

let last = "";
export function trackView(path: string) {
  if (path === last) return;
  let first = !last; // arrived from outside; a reload or a full page load inside the site is not an arrival
  last = path;
  let from = "";
  try {
    from = first && document.referrer ? new URL(document.referrer).hostname : "";
    if (from === location.hostname) {
      first = false;
      from = "";
    }
  } catch {
    /* no usable referrer */
  }
  send({ type: "view", path, first, from });
}

/** One listener for the whole page: links that lead to another site. */
export function trackOutgoing() {
  const on = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (a && /^https?:$/.test(a.protocol) && a.hostname !== location.hostname) send({ type: "out", site: a.hostname });
  };
  document.addEventListener("click", on);
  return () => document.removeEventListener("click", on);
}
