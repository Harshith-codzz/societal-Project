/* UI behaviour for stories.html (S6) */
(function () {
  'use strict';

  var tabs = document.querySelectorAll('#storiesTabs .tab-btn');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#storiesGrid .story-card'));
  var emptyState = document.getElementById('storiesEmpty');
  var modal = document.getElementById('storyModal');

  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.classList.remove('on');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('on');
      btn.setAttribute('aria-selected', 'true');

      var type = btn.getAttribute('data-type');
      var shown = 0;
      cards.forEach(function (card) {
        var match = type === 'all' || card.getAttribute('data-type') === type;
        card.classList.toggle('hidden', !match);
        if (match) shown++;
      });
      emptyState.classList.toggle('hidden', shown > 0);
    });
  });

  function openStory(data) {
    document.getElementById('storyModalTitle').textContent = data.title;
    document.getElementById('storyModalPerson').textContent = data.person + ' · ' + data.village;
    document.getElementById('storyModalDate').textContent = data.date;
    document.getElementById('storyModalScheme').textContent = data.scheme || 'Community Initiative';
    document.getElementById('storyModalBody').textContent = data.full;
    var badge = document.getElementById('storyModalBadge');
    badge.textContent = data.typeLabel;
    badge.className = 'ticker-badge ' + (data.type === 'achievement' ? 'badge-achievement' : 'badge-story');
    modal.classList.remove('hidden');
  }

  document.getElementById('storiesGrid').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-read-story]');
    if (!btn) return;
    var card = btn.closest('.story-card');
    openStory({
      title: card.querySelector('h4').textContent,
      person: card.getAttribute('data-person'),
      village: card.getAttribute('data-village'),
      date: card.querySelector('time').textContent,
      scheme: card.getAttribute('data-scheme'),
      type: card.getAttribute('data-type'),
      typeLabel: card.getAttribute('data-type') === 'achievement' ? 'Achievement' : 'Success Story',
      full: card.getAttribute('data-full-text')
    });
  });

  var featuredBtn = document.getElementById('readFeaturedStory');
  if (featuredBtn) {
    featuredBtn.addEventListener('click', function () {
      openStory({
        title: featuredBtn.getAttribute('data-title'),
        person: featuredBtn.getAttribute('data-person'),
        village: featuredBtn.getAttribute('data-village'),
        date: featuredBtn.getAttribute('data-date'),
        scheme: featuredBtn.getAttribute('data-scheme'),
        type: 'story',
        typeLabel: 'Success Story',
        full: featuredBtn.getAttribute('data-full-text')
      });
    });
  }
})();
