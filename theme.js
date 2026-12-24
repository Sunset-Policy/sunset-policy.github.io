// Not deferred: a stored choice must apply before the first paint. Dark is the default.
{
  const root = document.documentElement;
  // Storage can throw when the reader blocks it; the button still works for that page.
  try { if (localStorage.getItem('theme') === 'light') root.dataset.theme = 'light'; } catch {}

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.createElement('button');
    const label = () => { button.textContent = root.dataset.theme === 'light' ? 'Dark mode' : 'Light mode'; };
    button.type = 'button';
    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      root.dataset.theme = theme;
      try { localStorage.setItem('theme', theme); } catch {}
      label();
    });
    label();
    document.querySelector('nav').append(button);
  });
}
