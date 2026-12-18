const marking = (text: string) => ({ en: text, pl: text });

export const rack = {
  title: marking("Vanilia Lab"),
  plate: marking("VANILIA LAB"),
  router: marking("DYNALINK"),
  network: marking("tp-link     8-Port Gigabit Switch                                      TL-SG108"),
  ports: marking("AUDIO       USB       USB      TYPE-C"),
  hint: { en: "Drag to rotate", pl: "Przeciągnij, aby obrócić" },
  description: {
    en: "3D rack with Dynalink router, ACEMAGIC mini PC, TP-Link switch and Synology NAS. Use arrow keys to rotate.",
    pl: "Rack 3D z routerem Dynalink, mini PC ACEMAGIC, switchem TP-Link i NAS-em Synology. Obracaj strzałkami.",
  },
  remove: { en: "Remove side panels", pl: "Zdejmij boki" },
  attach: { en: "Fit side panels", pl: "Załóż boki" },
  reset: { en: "Reset view", pl: "Przywróć widok" },
  closer: { en: "Zoom in", pl: "Przybliż" },
  farther: { en: "Zoom out", pl: "Oddal" },
  loading: { en: "Loading 3D model…", pl: "Ładowanie modelu 3D…" },
  fallback: { en: "3D view unavailable", pl: "Widok 3D niedostępny" },
};
