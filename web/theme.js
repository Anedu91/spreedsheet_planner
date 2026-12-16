const bindTheme = (() => {
  const key = 'sheetgen-theme';
  const { dataset } = document.documentElement;

  try {
    const saved = window.localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') dataset.theme = saved;
  } catch (err) {
    if (err.name !== 'SecurityError') throw err;
  }

  return (select) => {
    select.value = dataset.theme ?? 'system';

    select.addEventListener('change', () => {
      const choice = select.value;
      if (choice === 'system') delete dataset.theme;
      else dataset.theme = choice;

      try {
        const storage = window.localStorage;
        if (choice === 'system') storage.removeItem(key);
        else storage.setItem(key, choice);
      } catch (err) {
        if (err.name !== 'SecurityError' && err.name !== 'QuotaExceededError') throw err;
      }
    });
  };
})();
