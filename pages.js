/* HealMent secondary pages: colour mood switcher. Same four moods and the same saved choice as the home page. */
(function () {
  'use strict';
  var KEY = 'healment_atmosphere';
  var root = document.documentElement;
  var THEMES = {
    dawn: { stops: ['#E06D7A', '#E59365', '#7D6FD8'], bg: '#fdf8f5' },
    forest: { stops: ['#257D63', '#48A784', '#C29B52'], bg: '#f4faf6' },
    dusk: { stops: ['#DE6D4D', '#CF5786', '#6D5EC4'], bg: '#fbf4f0' },
    midnight: { stops: ['#5EEAD4', '#A78BFA', '#F472B6'], bg: '#0b0e1c' }
  };

  function saved() {
    try {
      var t = localStorage.getItem(KEY);
      return THEMES[t] ? t : 'midnight';
    } catch (e) {
      return 'midnight';
    }
  }

  function apply(key) {
    var cfg = THEMES[key];
    root.setAttribute('data-theme', key);
    for (var i = 0; i < 3; i++) {
      var stop = document.getElementById('gt-stop-' + (i + 1));
      if (stop) stop.setAttribute('stop-color', cfg.stops[i]);
    }
    var buttons = document.querySelectorAll('.atmo-btn');
    for (var j = 0; j < buttons.length; j++) {
      buttons[j].classList.toggle('active', buttons[j].getAttribute('data-set-theme') === key);
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', cfg.bg);
  }

  apply(saved());

  var buttons = document.querySelectorAll('.atmo-btn');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      var key = this.getAttribute('data-set-theme');
      if (!THEMES[key]) return;
      apply(key);
      try { localStorage.setItem(KEY, key); } catch (e) {}
    });
  }
})();
