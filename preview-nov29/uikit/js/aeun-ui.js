/* AEUN UI — tiny interaction helpers (vanilla JS, no dependencies)
   Powers: mobile nav, accordion, modal, tabs. */
(function () {
  // Mobile nav toggle
  document.querySelectorAll('[data-ui-nav-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.querySelector(btn.getAttribute('data-ui-nav-toggle'));
      if (target) target.classList.toggle('ui-open');
    });
  });

  // Accordion
  document.querySelectorAll('.ui-acc__item').forEach(function (item) {
    var btn = item.querySelector('.ui-acc__btn');
    var panel = item.querySelector('.ui-acc__panel');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
      var open = item.classList.contains('ui-open');
      var acc = item.closest('.ui-acc');
      if (acc && acc.hasAttribute('data-ui-acc-single')) {
        acc.querySelectorAll('.ui-acc__item.ui-open').forEach(function (o) {
          o.classList.remove('ui-open');
          o.querySelector('.ui-acc__panel').style.maxHeight = null;
        });
      }
      if (!open) {
        item.classList.add('ui-open');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });

  // Modal
  window.uiOpenModal = function (id) {
    var m = document.getElementById(id);
    if (m) { m.classList.add('ui-open'); document.body.style.overflow = 'hidden'; }
  };
  window.uiCloseModal = function (m) {
    m.classList.remove('ui-open'); document.body.style.overflow = '';
  };
  document.querySelectorAll('.ui-modal').forEach(function (m) {
    m.addEventListener('click', function (e) {
      if (e.target === m || e.target.classList.contains('ui-modal__backdrop') || e.target.closest('.ui-modal__close')) {
        window.uiCloseModal(m);
      }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('.ui-modal.ui-open').forEach(window.uiCloseModal);
  });

  // Tabs
  document.querySelectorAll('[data-ui-tabs]').forEach(function (wrap) {
    var btns = wrap.querySelectorAll('.ui-tabs__btn');
    var panes = wrap.querySelectorAll('.ui-tabs__pane');
    btns.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        btns.forEach(function (b) { b.classList.remove('ui-active'); });
        panes.forEach(function (p) { p.classList.remove('ui-active'); });
        btn.classList.add('ui-active');
        if (panes[i]) panes[i].classList.add('ui-active');
      });
    });
  });
})();
