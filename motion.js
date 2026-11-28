(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const filterGroups = [...document.querySelectorAll('[data-menu]')];
  for (const group of filterGroups.length ? filterGroups : [document]) {
    const filters = [...group.querySelectorAll('[data-filter]')];
    const cards = [...group.querySelectorAll('[data-category]')];
    if (!filters.length || !cards.length) continue;

    function selectFilter(selected) {
      for (const button of filters) button.setAttribute('aria-pressed', String(button === selected));
      for (const card of cards) {
        card.hidden = selected.dataset.filter !== 'all'
          && !card.dataset.category.split(/\s+/).includes(selected.dataset.filter);
      }
    }

    for (const button of filters) button.addEventListener('click', () => selectFilter(button));
    selectFilter(filters.find((button) => button.getAttribute('aria-pressed') === 'true') ?? filters[0]);
  }


  const hero = document.querySelector('.hero');
  const phoneLayout = window.matchMedia('(max-width: 740px)');
  const milk = document.querySelector('.milk-track');
  const milkStage = milk.querySelector('.milk-stage');
  const menu = milk.querySelector('[data-menu]');
  const sloganCopy = milk.querySelector('.slogan-copy');
  const menuAnchor = milk.querySelector('.menu-anchor');
  const track = document.querySelector('.spill-track');
  const stage = track.querySelector('.spill-stage');
  const reviewsPanel = track.querySelector('.reviews');
  const reviews = reviewsPanel.querySelector('.shell');
  const anchor = track.querySelector('.reviews-anchor');
  const pour = window.createCoffeePour?.(track.querySelector('.pour-canvas'));
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const smooth = (value) => {
    const x = clamp(value);
    return x * x * (3 - 2 * x);
  };
  let frame = null;
  let pinTop = 0;
  let hold = 1;
  let pourStart = 0;
  let milkHold = 1;
  let viewHeight = 0;
  let lastMilk = -1;
  let lastFlow = -1;
  let lastCoffee = -1;
  let coffeeProgress = 0;
  let coffeeTarget = 0;
  let turnDistance = 0;
  let lastTime = null;
  const spillDuration = 2200;

  function paintMilkFlow(flow) {
    if (flow === lastFlow) return;
    lastFlow = flow;
    const front = 122 - flow * 153;
    let mask = 'inset(0 0 0 100%)';
    if (flow === 1) {
      mask = 'inset(0)';
    } else if (flow > 0) {
      const edge = Array.from({ length: 33 }, (_, index) => {
        const y = 100 - index * 100 / 32;
        const crest = 13 * Math.sin(y * .062 + flow * 2.4)
          + 6 * Math.cos(y * .135 - flow * 3);
        return `${Math.min(100, front + crest).toFixed(2)}% ${y.toFixed(2)}%`;
      });
      mask = `polygon(100% 0%, 100% 100%, ${edge.join(', ')})`;
    }
    milk.style.setProperty('--milk-pool', mask);
    milk.style.setProperty('--milk-front', `${front}%`);
    milk.style.setProperty('--milk-gloss', flow === 1 ? 0 : Math.sin(flow * Math.PI) * .85);
  }

  function paintMilk() {
    if (!milk.classList.contains('is-animated')) return;
    const p = clamp(-milk.getBoundingClientRect().top / milkHold);
    if (p === lastMilk) return;
    lastMilk = p;
    const flow = smooth((p - .03) / .53);
    const lift = smooth((p - .60) / .37);
    paintMilkFlow(flow);
    milk.style.setProperty('--slogan-visibility', lift === 1 ? 'hidden' : 'visible');
    milk.style.setProperty('--menu-visibility', lift > 0 ? 'visible' : 'hidden');
    milk.style.setProperty('--menu-y', `${(1 - lift) * viewHeight}px`);
  }

  function paintCoffee(progress) {
    if (progress === lastCoffee) return;
    lastCoffee = progress;
    pour.render(progress);
    const text = smooth((progress - .84) / .14);
    track.style.setProperty('--review-visibility', text > 0 ? 'visible' : 'hidden');
    reviewsPanel.inert = text !== 1;
    track.style.setProperty('--review-alpha', text);
    track.style.setProperty('--review-interaction', text === 1 ? 'auto' : 'none');
    track.style.setProperty('--review-lift', `${(1 - text) * 22}px`);
  }

  function aimCoffee(distance) {
    if (distance <= 1 || distance >= hold - 2) {
      coffeeTarget = distance <= 1 ? 0 : 1;
      coffeeProgress = coffeeTarget;
      turnDistance = distance <= 1 ? 0 : hold;
      return;
    }
    // A small reversal dead zone absorbs touch drift without restarting the pour.
    if (coffeeTarget === 1) {
      turnDistance = Math.max(turnDistance, distance);
      if (turnDistance - distance < 12) return;
      coffeeTarget = 0;
    } else {
      turnDistance = Math.min(turnDistance, distance);
      if (distance < pourStart || distance - turnDistance < 12) return;
      coffeeTarget = 1;
    }
    turnDistance = distance;
  }

  function paint(now) {
    frame = null;
    paintMilk();
    if (!track.classList.contains('is-animated')) return;
    aimCoffee(pinTop - track.getBoundingClientRect().top);
    if (coffeeProgress !== coffeeTarget && lastTime !== null) {
      const step = Math.min(Math.max(now - lastTime, 0), 50) / spillDuration;
      coffeeProgress = coffeeTarget === 1
        ? Math.min(1, coffeeProgress + step)
        : Math.max(0, coffeeProgress - step);
    }
    paintCoffee(coffeeProgress);
    lastTime = coffeeProgress === coffeeTarget ? null : now;
    if (lastTime !== null) queuePaint();
  }

  function queuePaint() {
    if (frame === null) frame = requestAnimationFrame(paint);
  }

  function measure() {
    if (motion.matches || !CSS.supports('position', 'sticky')) {
      milk.classList.remove('is-animated');
      track.classList.remove('has-menu-anchor');
      milkStage.insertBefore(menuAnchor, menu);
      track.classList.remove('is-animated');
      reviewsPanel.inert = false;
      stage.insertBefore(anchor, reviewsPanel);
      return;
    }
    const layoutHeight = document.documentElement.clientHeight;
    const height = phoneLayout.matches
      ? parseFloat(getComputedStyle(hero).minHeight) || layoutHeight
      : layoutHeight;
    viewHeight = height;
    const milkScrollLength = parseFloat(getComputedStyle(milk).getPropertyValue('--milk-scroll-length')) || 1.35;
    milkHold = Math.round(height * milkScrollLength);
    milk.style.setProperty('--milk-view', `${height}px`);
    milk.style.setProperty('--milk-hold', `${milkHold}px`);
    milk.classList.add('is-animated');
    if (sloganCopy.offsetHeight + 64 > height) {
      milk.classList.remove('is-animated');
      track.classList.remove('has-menu-anchor');
      if (menuAnchor.parentElement !== milkStage) {
        milkStage.insertBefore(menuAnchor, menu);
      }
    } else {
      // This anchor must stay at its document position while the spill stage pins.
      track.classList.add('has-menu-anchor');
      track.style.setProperty('--menu-anchor', `${milkHold}px`);
      if (menuAnchor.parentElement !== track) track.append(menuAnchor);
    }
    lastMilk = -1;
    paintMilk();
    track.style.setProperty('--view', `${height}px`);
    track.classList.add('is-animated');
    const reviewLayout = getComputedStyle(reviewsPanel);
    const reviewPadding = parseFloat(reviewLayout.paddingTop) + parseFloat(reviewLayout.paddingBottom);
    if (!pour || reviews.offsetHeight + reviewPadding > height) {
      track.classList.remove('is-animated');
      reviewsPanel.inert = false;
      stage.insertBefore(anchor, reviewsPanel);
      return;
    }
    if (anchor.parentElement !== track) track.append(anchor);
    hold = Math.round(height * .68);
    // The menu anchor can land at the very start of the pinned scene.
    pourStart = Math.min(128, Math.round(height * .17));
    pinTop = Math.min(0, height - stage.offsetHeight);
    track.style.setProperty('--pin-top', `${pinTop}px`);
    track.style.setProperty('--hold', `${hold}px`);
    track.style.setProperty('--review-anchor', `${hold - pinTop}px`);
    pour.resize(stage.clientWidth, height);
    lastCoffee = -1;
    queuePaint();
  }

  for (const photo of document.querySelectorAll('.hero img, .brand-mark')) {
    function updatePhoto() {
      const loaded = photo.naturalWidth > 0;
      photo.hidden = !loaded;
      photo.closest('.brand')?.classList.toggle('has-logo', loaded);
    }
    photo.addEventListener('load', updatePhoto, { once: true });
    photo.addEventListener('error', updatePhoto, { once: true });
    if (photo.complete) updatePhoto();
  }

  measure();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(menu);
    if (phoneLayout.matches) observer.observe(hero);
  }
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', queuePaint, { passive: true });
  motion.addEventListener('change', measure);
})();
