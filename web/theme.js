(() => {
  const key = 'sheetgen-theme';
  const { dataset } = document.documentElement;
  const saved = localStorage.getItem(key);

  if (saved === 'light' || saved === 'dark') dataset.theme = saved;

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.querySelector('#theme');
    select.value = dataset.theme ?? 'system';

    select.addEventListener('change', () => {
      if (select.value === 'system') {
        delete dataset.theme;
        localStorage.removeItem(key);
      } else {
        dataset.theme = select.value;
        localStorage.setItem(key, select.value);
      }
    });
  });
})();
