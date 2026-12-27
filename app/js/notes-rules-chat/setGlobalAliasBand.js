window.setGlobalAliasBand = function (band) {
    grState.band = band;
    document.querySelectorAll('#gr-band-pills .zeb-band-pill').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-band') === band);
    });
    window.renderOwnerGlobalRules();
  };
