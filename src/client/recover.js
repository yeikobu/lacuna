// In the head of every page, before its files (vite.config.ts puts it there). Just after a deployment a page
// can arrive before its CSS or its script; instead of staying unstyled or blank, it loads itself again, up to
// five times, waiting a little longer each time. The count travels in the tab's history entry: nothing is stored.
(function () {
  var tries = (history.state && history.state.retried) || 0;
  var failed = false;
  function count(n) {
    var state = Object.assign({}, history.state);
    if (n) state.retried = n;
    else delete state.retried;
    history.replaceState(Object.keys(state).length ? state : null, '');
  }
  addEventListener(
    'error',
    function (event) {
      var el = event.target;
      var url = el && (el.tagName === 'SCRIPT' ? el.src : el.tagName === 'LINK' && el.rel === 'stylesheet' && el.href);
      if (failed || !url || url.indexOf(location.origin + '/assets/') !== 0) return;
      if (tries >= 5 || navigator.onLine === false) return;
      failed = true;
      document.documentElement.style.visibility = 'hidden';
      count(tries + 1);
      setTimeout(function () {
        location.reload();
      }, 500 * (tries + 1));
    },
    true,
  );
  addEventListener('load', function () {
    if (tries && !failed) count(0);
  });
})();
