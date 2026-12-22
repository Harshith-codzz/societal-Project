/* UI behaviour for news.html (S5) */
(function () {
  'use strict';

  var talukSel = document.getElementById('newsTaluk');
  var gramSel = document.getElementById('newsGram');
  var villageSel = document.getElementById('newsVillage');
  if (window.gpInitCascade) {
    window.gpInitCascade(talukSel, gramSel, villageSel, applyFilters);
  }

  var cards = Array.prototype.slice.call(document.querySelectorAll('#newsGrid .news-card'));
  var tabs = document.querySelectorAll('#newsTabs .tab-btn');
  var emptyState = document.getElementById('newsEmpty');
  var loadMoreWrap = document.getElementById('newsLoadMoreWrap');
  var loadMoreBtn = document.getElementById('newsLoadMoreBtn');
  var activeLevel = 'all';
  var visibleLimit = 6;

  function applyFilters() {
    var taluk = talukSel.value;
    var gram = gramSel.value;
    var village = villageSel.value;

    var matched = cards.filter(function (card) {
      var lv = card.getAttribute('data-level');
      if (activeLevel !== 'all' && lv !== activeLevel) return false;
      if (village) {
        return card.getAttribute('data-village') === village ||
               card.getAttribute('data-gram') === gram ||
               card.getAttribute('data-taluk') === taluk ||
               lv === 'district';
      }
      if (gram) {
        return card.getAttribute('data-gram') === gram ||
               card.getAttribute('data-taluk') === taluk ||
               lv === 'district';
      }
      if (taluk) {
        return card.getAttribute('data-taluk') === taluk || lv === 'district';
      }
      return true;
    });

    cards.forEach(function (c) { c.classList.add('hidden'); });
    matched.slice(0, visibleLimit).forEach(function (c) { c.classList.remove('hidden'); });

    emptyState.classList.toggle('hidden', matched.length > 0);
    loadMoreWrap.classList.toggle('hidden', matched.length <= visibleLimit);
  }

  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.classList.remove('on');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('on');
      btn.setAttribute('aria-selected', 'true');
      activeLevel = btn.getAttribute('data-level');
      visibleLimit = 6;
      applyFilters();
    });
  });

  document.getElementById('clearNewsFilter').addEventListener('click', function () {
    talukSel.value = '';
    talukSel.dispatchEvent(new Event('change'));
    activeLevel = 'all';
    visibleLimit = 6;
    tabs.forEach(function (t) {
      var isAll = t.getAttribute('data-level') === 'all';
      t.classList.toggle('on', isAll);
      t.setAttribute('aria-selected', isAll ? 'true' : 'false');
    });
    applyFilters();
  });

  loadMoreBtn.addEventListener('click', function () {
    visibleLimit += 6;
    applyFilters();
  });

  // Read More modal
  var modal = document.getElementById('newsModal');
  document.getElementById('newsGrid').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-read-news]');
    if (!btn) return;
    var card = btn.closest('.news-card');
    document.getElementById('newsModalTitle').textContent = card.querySelector('h4').textContent;
    document.getElementById('newsModalMeta').textContent =
      card.querySelector('.news-card-place').textContent + ' · ' + card.querySelector('time').textContent;
    document.getElementById('newsModalLevel').textContent = card.querySelector('.badge-level').textContent;
    document.getElementById('newsModalLevel').className = card.querySelector('.badge-level').className;
    document.getElementById('newsModalBody').textContent = card.getAttribute('data-full-text');
    modal.classList.remove('hidden');
  });

  applyFilters();
})();
