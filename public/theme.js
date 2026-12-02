(() => {
  const key = 'morning-edition:appearance';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const paper = {light:'#fafaf7', dark:'#0b0b0e'};
  // Opened inside another app (Sky's Brief tab): that app already handles the status bar.
  let embedded = false;
  try { embedded = window.self !== window.top; } catch { embedded = true; }
  if (embedded) {
    root.dataset.embed = '';
    // Sky lays this page over the whole screen, under its own switch, and says how much room
    // its switch takes (top) and the home bar needs (bottom). Those set the insets here.
    addEventListener('message', event => {
      if (event.source !== window.parent || event.data?.type !== 'sky:frame') return;
      const px = value => typeof value === 'number' && value >= 0 && value < 400 ? `${Math.round(value)}px` : null;
      const top = px(event.data.top), bottom = px(event.data.bottom);
      if (top) root.style.setProperty('--top', top);
      if (bottom) root.style.setProperty('--bottom', bottom);
    });
    // Hello to Sky, with the bottom bar's colour so Sky can carry it on behind the home bar.
    const hello = () => {
      const bar = document.querySelector('.sectionbar');
      const color = bar ? getComputedStyle(bar).backgroundColor : '';
      try { window.parent.postMessage({type:'sky:ready', bar: color}, '*'); } catch { /* Sky also sends on load. */ }
    };
    hello();
    document.addEventListener('DOMContentLoaded', hello, {once:true});
    new MutationObserver(hello).observe(root, {attributes:true, attributeFilter:['data-appearance']});
  }
  // Dark is the default; "system" follows the device.
  const resolve = value => value === 'light' || value === 'system' ? value : 'dark';
  let choice = 'dark';
  try {
    const saved = localStorage.getItem(key);
    // Inside another app, follow the phone (as that app does) until a choice is made here.
    choice = saved === null && embedded ? 'system' : resolve(saved);
  } catch { /* Use the system appearance. */ }

  function apply() {
    const appearance = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
    root.dataset.appearance = appearance;
    themeColor.content = paper[appearance];
  }

  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const options = document.getElementById('appearance');
    const updateControls = () => {
      for (const radio of options?.querySelectorAll('input') ?? []) radio.checked = radio.value === choice;
    };
    updateControls();
    options?.addEventListener('change', event => {
      choice = resolve(event.target.value);
      apply();
      try { localStorage.setItem(key, choice); } catch { /* The setting still applies to this page. */ }
    });
    window.addEventListener('storage', event => {
      if (event.key !== key && event.key !== null) return;
      choice = resolve(event.newValue);
      apply();
      updateControls();
    });
  }, {once:true});
})();
