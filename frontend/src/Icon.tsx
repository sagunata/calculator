const paths = {
  calculator: <><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 7.5h7M8.5 11.5h1m5 0h1m-7 3.5h1m5 0h1m-7 3.5h1m5 0h1"/></>,
  keyboard: <><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5.5 9h.25m3.75 0h.25m3.75 0h.25m3.75 0h.25M5.5 12.5h.25m3.75 0h.25m3.75 0h.25m3.75 0h.25M8.5 16h7"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  check: <path d="m4.5 12.5 5 5 10-11"/>,
  history: <><path d="M3 10a9 9 0 1 1 1.7 7.2M3 4v6h6"/><path d="M12 7v5l3.5 2"/></>,
  receipt: <><path d="M5.2 3.5 7.5 5l2.2-1.5L12 5l2.3-1.5L16.5 5l2.3-1.5v17L16.5 19l-2.2 1.5L12 19l-2.3 1.5L7.5 19l-2.3 1.5z"/><path d="M9 9h6m-6 3h6m-6 3h3"/></>,
  backspace: <><path d="M9 5h10.5a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H9l-7-7z"/><path d="m11 9 6 6m0-6-6 6"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {paths[name]}
  </svg>;
}
