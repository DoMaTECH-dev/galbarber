(() => {
  const intro = document.createElement('div');
  intro.className = 'entry-intro';
  intro.setAttribute('role', 'status');
  intro.setAttribute('aria-label', 'Abertura Gal Barber');
  const logoUrl = new URL('images/logo-hero.png', document.currentScript.src).href;
  intro.innerHTML = `
    <div class="entry-intro__background"></div>
    <canvas class="entry-intro__canvas" aria-hidden="true"></canvas>
    <div class="entry-intro__sweep"></div>
    <div class="entry-intro__pole entry-intro__pole--left" aria-hidden="true"><div class="entry-intro__stripes"></div></div>
    <div class="entry-intro__pole entry-intro__pole--right" aria-hidden="true"><div class="entry-intro__stripes"></div></div>
    <div class="entry-intro__title"><img class="entry-intro__logo" src="${logoUrl}" alt=""><h1>Gal Barber</h1><p>Since 2022</p></div>
  `;
  document.body.classList.add('entry-animation-active');
  document.body.prepend(intro);

  const canvas = intro.querySelector('.entry-intro__canvas');
  const context = canvas.getContext('2d');
  const particles = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let active = true;

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.width = window.innerWidth * ratio;
    height = canvas.height = window.innerHeight * ratio;
    particles.length = 0;
    for (let i = 0; i < Math.round(window.innerWidth / 12); i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: (Math.random() * 2 + 0.5) * ratio,
        speed: Math.random() * 0.5 + 0.15,
        phase: Math.random() * 6.28,
        alpha: Math.random() * 0.6 + 0.2
      });
    }
  }

  function animate(time) {
    if (!active) return;
    context.clearRect(0, 0, width, height);
    for (const particle of particles) {
      particle.y -= particle.speed;
      particle.x += Math.sin(time / 1500 + particle.phase) * 0.3;
      if (particle.y < -10) {
        particle.y = height + 10;
        particle.x = Math.random() * width;
      }
      const opacity = particle.alpha * (0.6 + 0.4 * Math.sin(time / 600 + particle.phase));
      context.beginPath();
      context.fillStyle = `rgba(212,168,75,${opacity})`;
      context.shadowColor = '#d4a84b';
      context.shadowBlur = 8;
      context.arc(particle.x, particle.y, particle.size, 0, 6.28);
      context.fill();
    }
    frame = window.requestAnimationFrame(animate);
  }

  if (context) {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    frame = window.requestAnimationFrame(animate);
  }

  const introDelay = window.matchMedia('(max-width: 720px)').matches ? 2350 : 1350;

  window.setTimeout(() => {
    if (document.body.classList.contains('customer-page')) {
      intro.classList.add('entry-intro--persistent');
      intro.removeAttribute('role');
      intro.removeAttribute('aria-label');
      intro.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('entry-animation-active');
      const title = intro.querySelector('.entry-intro__title');
      window.setTimeout(() => {
        if (title) title.remove();
        intro.classList.add('entry-intro--background-ready');
      }, 650);
      return;
    }

    intro.classList.add('entry-intro--leaving');
    window.setTimeout(() => {
      active = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resizeCanvas);
      intro.remove();
      document.body.classList.remove('entry-animation-active');
    }, 650);
  }, introDelay);
})();
