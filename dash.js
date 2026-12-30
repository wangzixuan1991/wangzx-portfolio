(() => {
  const detail = document.getElementById('moreDash');
  const system = detail.querySelector('#dash-system');
  const steps = [...system.querySelectorAll('.dc-system-copy section')];
  const pane = system.querySelector('.dc-sticky');
  const stage = system.querySelector('.dc-stage');
  const artwork = pane.querySelector('.dc-assembly');
  const short = matchMedia('(max-height:520px)');
  const narrow = matchMedia('(max-width:760px)');
  const reduceMotion = matchMedia('(prefers-reduced-motion:reduce)');

  const expand = document.querySelector('#more0 .zoom svg');
  for (const button of detail.querySelectorAll('.zoom')) {
    button.title = 'Enlarge image';
    button.setAttribute('aria-label', 'Enlarge: ' + button.querySelector('img').alt);
    button.append(expand.cloneNode(true));
  }

  function openDash() {
    if (location.hash !== '#dash-case') return;
    for (const project of document.querySelectorAll('.chapter .extra')) {
      project.hidden = project !== detail;
      project.closest('.chapter').querySelector('.enter').setAttribute('aria-expanded', String(!project.hidden));
    }
    detail.scrollIntoView({behavior:'instant'});
  }
  addEventListener('hashchange', openDash);
  if (location.hash === '#dash-case') requestAnimationFrame(openDash);
  new MutationObserver(() => {
    if (detail.hidden && location.hash === '#dash-case') history.replaceState(null, '', location.href.split('#')[0]);
  }).observe(detail, {attributeFilter:['hidden']});

  function draw(target, phase) {
    ['--layout', '--parts', '--styles'].forEach((name, index) => {
      const fraction = Math.max(0, Math.min(1, (phase - index - .17) / .66));
      const eased = fraction * fraction * (3 - 2 * fraction);
      target.style.setProperty(name, eased.toFixed(4));
    });
  }

  const fitDiagram = new ResizeObserver(entries => {
    for (const {target,contentRect} of entries) {
      const height = target === artwork ? pane.clientHeight - (narrow.matches ? 60 : 112) : contentRect.height;
      target.style.setProperty('--fit', Math.min(1.1, contentRect.width / 600, height / 540));
    }
  });
  fitDiagram.observe(artwork);
  // In short windows each paragraph has its own illustration.
  function layout() {
    steps.forEach((step, index) => {
      const current = step.querySelector('.dc-static');
      if (!short.matches && current) {
        fitDiagram.unobserve(current);
        current.remove();
      }
      else if (short.matches && !current) {
        const diagram = pane.firstElementChild.cloneNode(true);
        diagram.classList.add('dc-static');
        draw(diagram, index + 1);
        step.append(diagram);
        fitDiagram.observe(diagram);
      }
    });
    if (short.matches && !system.querySelector('.dc-wide')) {
      const still = artwork.querySelector('img').cloneNode();
      still.className = 'dc-wide';
      still.alt = 'Copilot Dash product overview';
      stage.before(still);
    } else if (!short.matches) system.querySelector('.dc-wide')?.remove();
    update();
  }

  let visible = false;
  let previous;
  function update() {
    if (!visible || detail.hidden || short.matches) return;
    const mobile = narrow.matches;
    const center = (innerHeight + (mobile ? pane.offsetHeight : 0)) / 2;
    const top = stage.getBoundingClientRect().top;
    // Start at full width below the intro, then dock the same image beside the text.
    const t = mobile ? 1 : Math.max(0, Math.min(1, (.08 - top / innerHeight) / .62));
    const wide = reduceMotion.matches ? Number(t < .5) : 1 - t * t * (3 - 2 * t);
    const width = artwork.offsetWidth;
    if (!width) return;
    const scale = Math.min(stage.clientWidth, innerHeight * 1.5) / width;
    const dx = (pane.clientWidth - width - (stage.clientWidth - width * scale)) / 2;
    const dy = artwork.offsetTop;
    const offsets = steps.map(step => {
      const rect = step.getBoundingClientRect();
      return rect.top + rect.height / 2 - center;
    });
    offsets.unshift(top + (mobile ? 0 : .4 * innerHeight));
    const next = offsets.findIndex(n => n >= 0);
    let phase = next < 0 ? offsets.length - 1 : 0;
    if (next > 0) phase = next - offsets[next] / (offsets[next] - offsets[next - 1]);
    if (reduceMotion.matches) phase = Math.round(phase);
    pane.style.setProperty('--scale',1 + wide * (scale - 1));
    pane.style.setProperty('--dx',wide * dx + 'px');
    pane.style.setProperty('--dy',-wide * dy + 'px');
    if (phase !== previous) draw(pane, phase);
    previous = phase;
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(system);
  new ResizeObserver(update).observe(system);
  addEventListener('scroll', update, {passive:true});
  short.addEventListener('change', layout);
  reduceMotion.addEventListener('change', update);
  layout();
})();
