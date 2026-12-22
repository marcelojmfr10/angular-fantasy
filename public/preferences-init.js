// Se ejecuta antes del primer pintado para evitar un destello del tema o idioma equivocado.
(function () {
  try {
    var theme = localStorage.getItem('fantasy.theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
    var language = localStorage.getItem('fantasy.language');
    if (language === 'es' || language === 'en') document.documentElement.lang = language;
  } catch (e) {
    // Sin localStorage se usan el tema del sistema y el idioma del navegador.
  }
})();
