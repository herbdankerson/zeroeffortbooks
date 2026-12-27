window.selectUxSection = function(key) {
    uxActiveSection = key;
    document.querySelectorAll('.ux-sec-card').forEach(el => {
      el.classList.toggle('active', el.getAttribute('onclick')?.includes(`'${key}'`));
    });
    renderUxSectionDetail();
  };
