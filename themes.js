// Apply the saved palette before the first paint, including on the static help pages.
(() => {
  const root = document.documentElement;
  const zh = root.lang.startsWith('zh');
  const options = {
    iris: zh ? '水光鸢尾' : 'Iris Mist',
    cherry: zh ? '樱桃苏打' : 'Cherry Pop',
    riviera: zh ? '柠檬海岸' : 'Riviera',
    velvet: zh ? '暮光丝绒' : 'Velvet Dusk',
  };
  const key = 'ianthe.site.theme';
  const valid = value => Object.hasOwn(options, value);
  function saved() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function current() {
    const requested = new URLSearchParams(location.search).get('theme');
    const preference = valid(requested) ? requested : saved();
    return valid(preference) ? preference : 'riviera';
  }
  root.dataset.theme = current();

  document.addEventListener('DOMContentLoaded', () => {
    // The renderer is a classic IIFE bundle, so the same page works over HTTPS or from disk.
    if (document.querySelector('.studio-layer')) {
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      function startScene() {
        if (motion.matches) return;
        motion.removeEventListener('change', startScene);
        const renderer = document.createElement('script');
        renderer.src = 'studio-motion.js?v=themes1';
        document.head.append(renderer);
      }
      motion.addEventListener('change', startScene);
      startScene();
    }
    const lang = document.querySelector('.language-menu');
    if (!lang) return;
    const menu = document.createElement('div');
    menu.className = 'palette';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'palette-toggle';
    trigger.setAttribute('aria-controls', 'site-themes');
    const optionsBox = document.createElement('div');
    optionsBox.id = 'site-themes';
    optionsBox.setAttribute('role', 'radiogroup');
    const title = zh ? '切换主题' : 'Change theme';
    optionsBox.setAttribute('aria-label', title);
    const choices = [];
    for (const [id, name] of Object.entries(options)) {
      const label = document.createElement('label');
      label.dataset.swatch = id;
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'site-theme';
      input.value = id;
      const text = document.createElement('span');
      text.textContent = name;
      label.append(input, text);
      choices.push(input);
      optionsBox.append(label);
    }
    menu.append(trigger, optionsBox);
    lang.before(menu);
    function expand(open) {
      trigger.setAttribute('aria-expanded', String(open));
      if (open) optionsBox.querySelector(':checked').focus({preventScroll: true});
    }
    function apply(id) {
      root.dataset.theme = id;
      choices.forEach(r => r.checked = r.value === id);
      trigger.setAttribute('aria-label', title + ' · ' + options[id]);
      document.querySelector('meta[name="theme-color"]').content =
        getComputedStyle(root).getPropertyValue('--header').trim();
      // Local previews can have a separate storage area for each file.
      if (location.protocol === 'file:' || new URLSearchParams(location.search).has('theme')) {
        for (const item of document.querySelectorAll('a[href], .language-menu option')) {
          const path = item.getAttribute('href') || item.value;
          if (!path || path.startsWith('#')) continue;
          const target = new URL(path, location.href);
          if (target.origin !== location.origin || target.protocol !== location.protocol) continue;
          if (target.pathname.endsWith('/')) target.pathname += 'index.html';
          target.searchParams.set('theme', id);
          if (item.tagName === 'A') item.href = target.href;
          else item.value = target.href;
        }
      }
      window.dispatchEvent(new Event('ianthe-theme'));
    }
    expand(false);
    apply(current());
    trigger.addEventListener('click', () => expand(trigger.getAttribute('aria-expanded') !== 'true'));
    optionsBox.addEventListener('change', event => {
      const id = event.target.value;
      if (!valid(id)) return;
      try { localStorage.setItem(key, id); } catch { /* The current page still works. */ }
      if (location.protocol !== 'file:' && new URLSearchParams(location.search).has('theme')) {
        const url = new URL(location.href);
        url.searchParams.set('theme', id);
        history.replaceState(null, '', url);
      }
      apply(id);
    });
    optionsBox.addEventListener('click', event => {
      if (event.target.type === 'radio' && trigger.offsetWidth) {
        expand(false);
        trigger.focus({preventScroll:true});
      }
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
        expand(false);
        trigger.focus();
      }
    });
    menu.addEventListener('focusout', e => {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) expand(false);
    });
    document.addEventListener('pointerdown', e => {
      if (!menu.contains(e.target)) expand(false);
    });
    window.addEventListener('pageshow', event => { if (event.persisted) apply(current()); });
  });
})();
