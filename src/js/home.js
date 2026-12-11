/* Grant Propel homepage: smooth scroll, org toggle, state select, signup submit. No dependencies. */
(function () {
  'use strict';

  // ---- Config: see docs/signup-backend.md ----------------------------------
  var API_BASE = 'https://api.grantpropel.com';
  var SIGNUP_ENDPOINT = API_BASE + '/api/waitlist/';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var HELPER = 'Free. Opportunities and guidance for your type of organization, delivered by email.';

  // ---- Smooth scroll -------------------------------------------------------
  function scrollToTarget(hash, focusSelector) {
    var id = hash.replace('#', '');
    var el = id === 'top' ? document.body : document.getElementById(id);
    if (!el) return;
    if (id === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
    else el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (focusSelector) {
      var target = el.querySelector(focusSelector);
      if (target) setTimeout(function () { target.focus({ preventScroll: true }); }, 450);
    }
    if (history.replaceState) history.replaceState(null, '', id === 'top' ? ' ' : '#' + id);
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      scrollToTarget(a.getAttribute('href'), a.getAttribute('data-focus'));
    });
  });

  // ---- Org toggle ----------------------------------------------------------
  function initToggle(root) {
    var options = Array.prototype.slice.call(root.querySelectorAll('.toggle__option'));
    function select(i, focus) {
      root.setAttribute('data-active', i);
      options.forEach(function (o, j) {
        o.classList.toggle('is-active', i === j);
        o.setAttribute('aria-checked', String(i === j));
        o.tabIndex = i === j ? 0 : -1;
      });
      if (focus) options[i].focus();
    }
    options.forEach(function (o, i) {
      o.addEventListener('click', function () { select(i); });
      o.addEventListener('keydown', function (e) {
        var n = options.length;
        var cur = Number(root.getAttribute('data-active'));
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (cur + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (cur - 1 + n) % n;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = n - 1;
        if (next === null) return;
        e.preventDefault();
        select(next, true);
      });
    });
    return function () {
      return options[Number(root.getAttribute('data-active'))].getAttribute('data-value');
    };
  }

  // ---- State select (accessible listbox with typeahead) --------------------
  function initSelect(root) {
    var button = root.querySelector('.select__button');
    var valueEl = root.querySelector('.select__value');
    var list = root.querySelector('.select__list');
    var items = Array.prototype.slice.call(list.children);
    var value = valueEl.textContent;
    var highlight = 0;
    var ta = { text: '', t: 0 };

    function isOpen() { return !list.hidden; }
    function paint() {
      items.forEach(function (li, i) {
        li.classList.toggle('is-highlighted', i === highlight);
        li.classList.toggle('is-selected', li.textContent === value);
        li.setAttribute('aria-selected', String(li.textContent === value));
      });
      if (isOpen()) items[highlight].scrollIntoView({ block: 'nearest' });
    }
    function open() {
      highlight = Math.max(0, items.map(function (li) { return li.textContent; }).indexOf(value));
      list.hidden = false;
      root.classList.add('is-open');
      button.setAttribute('aria-expanded', 'true');
      paint();
    }
    function close() {
      list.hidden = true;
      root.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
    }
    function choose(i) {
      value = items[i].textContent;
      valueEl.textContent = value;
      button.setAttribute('aria-label', 'State: ' + value);
      close();
      paint();
      button.focus();
    }

    button.addEventListener('click', function () { isOpen() ? close() : open(); });
    items.forEach(function (li, i) {
      li.addEventListener('pointerenter', function () { highlight = i; paint(); });
      li.addEventListener('click', function () { choose(i); });
    });
    document.addEventListener('pointerdown', function (e) {
      if (isOpen() && !root.contains(e.target)) close();
    });
    button.addEventListener('keydown', function (e) {
      if (!isOpen()) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) > -1) { e.preventDefault(); open(); }
        return;
      }
      var last = items.length - 1;
      if (e.key === 'ArrowDown') { e.preventDefault(); highlight = Math.min(last, highlight + 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); highlight = Math.max(0, highlight - 1); paint(); }
      else if (e.key === 'Home') { e.preventDefault(); highlight = 0; paint(); }
      else if (e.key === 'End') { e.preventDefault(); highlight = last; paint(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(highlight); }
      else if (e.key === 'Escape' || e.key === 'Tab') { close(); }
      else if (e.key.length === 1) {
        var now = Date.now();
        ta.text = now - ta.t > 600 ? e.key.toLowerCase() : ta.text + e.key.toLowerCase();
        ta.t = now;
        for (var i = 0; i < items.length; i++) {
          if (items[i].textContent.toLowerCase().indexOf(ta.text) === 0) { highlight = i; paint(); break; }
        }
      }
    });
    paint();
    return function () { return value; };
  }

  // ---- Signup forms --------------------------------------------------------
  function initForm(form) {
    var getOrg = initToggle(form.querySelector('[data-org-toggle]'));
    var getState = initSelect(form.querySelector('[data-state-select]'));
    var emailWrap = form.querySelector('.signup__email');
    var input = form.querySelector('input[type="email"]');
    var submit = form.querySelector('.signup__submit');
    var helper = form.querySelector('[data-helper]');

    function setHelper(status, msg) {
      helper.className = 'signup__helper is-' + status;
      helper.textContent = msg;
      emailWrap.classList.toggle('has-error', status === 'error');
      input.setAttribute('aria-invalid', String(status === 'error'));
    }

    input.addEventListener('input', function () {
      if (emailWrap.classList.contains('has-error')) setHelper('idle', HELPER);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!email) return setHelper('error', 'Enter your email address.');
      if (!EMAIL_RE.test(email)) return setHelper('error', 'That email doesn’t look right — check it and try again.');

      var org = getOrg();
      var state = getState();
      submit.disabled = true;
      submit.textContent = 'Sending…';
      setHelper('idle', HELPER);

      // Same transport as the old waitlist form: form-encoded POST, JSON reply.
      var body = new URLSearchParams({
        email: email,
        org_type: org,
        state: state,
        source: form.getAttribute('data-source') || 'landing'
      });

      fetch(SIGNUP_ENDPOINT, { method: 'POST', mode: 'cors', headers: { Accept: 'application/json' }, body: body })
        .then(function (res) {
          return res.json().catch(function () { return null; }).then(function (payload) {
            if (!res.ok) throw new Error(payload && typeof payload.message === 'string' ? payload.message : 'fail');
          });
        })
        .then(function () {
          setHelper('success', 'You’re in. We’ll send ' + (org === 'nonprofit' ? 'nonprofit' : 'small business') +
            ' grants for ' + state + ' to ' + email + '.');
          input.value = '';
          if (window.AhrefsAnalytics != null) {
            window.AhrefsAnalytics.sendEvent('waitlist_signup', { props: { org_type: org, state: state } });
          }
        })
        .catch(function (err) {
          setHelper('error', err && err.message && err.message !== 'fail' && err.message !== 'Failed to fetch'
            ? err.message
            : 'Something went wrong on our side. Please try again in a moment.');
        })
        .then(function () {
          submit.disabled = false;
          submit.textContent = 'Send me grants';
        });
    });
  }

  document.querySelectorAll('[data-signup]').forEach(initForm);
})();
