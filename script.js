// ===== XFBARBER Academy =====

// Header border on scroll
const header = document.getElementById('header');
addEventListener('scroll', () => {
  header.classList.toggle('scrolled', scrollY > 10);
}, { passive: true });

// Mobile menu
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }
});

// Scroll reveal
const io = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      io.unobserve(entry.target);
    }
  }
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Signup form — ponytail: no backend yet, show confirmation; wire to CRM/Telegram bot when TZ arrives
const form = document.getElementById('signup-form');
const status = document.getElementById('form-status');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  if (!name || phone.replace(/\D/g, '').length < 10) {
    status.textContent = 'Укажите имя и телефон — перезвоним в течение часа.';
    return;
  }
  form.hidden = true;
  status.textContent = `${name}, заявка принята! Перезвоним в течение часа.`;
});
