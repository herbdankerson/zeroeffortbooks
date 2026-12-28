document.addEventListener('DOMContentLoaded', function () {
  var navBtn = document.querySelector('.nav-item[data-tab="review"]');
  if (navBtn) {
    navBtn.addEventListener('click', function () {
      setTimeout(function () { setReviewWalkthroughStep(_reviewWalkthroughStep || 1); }, 80);
    });
  }
  setReviewWalkthroughStep(1);
});
