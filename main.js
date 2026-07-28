/**
 * Dream Team Solutions LLC — main.js
 * Handles: navbar scroll, mobile menu, scroll reveal,
 *          quote form validation + AJAX submission, active nav link, year
 */

'use strict';

/* =====================================================
   HELPERS
   ===================================================== */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* =====================================================
   CURRENT YEAR
   ===================================================== */
const yearEl = $('#current-year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* =====================================================
   NAVBAR — scroll behavior + transparency on hero
   ===================================================== 
const navbar = $('#navbar');

function updateNavbar() {
  const scrollY = window.scrollY;
  if (scrollY > 60) {
    navbar.classList.add('scrolled');
    navbar.classList.remove('transparent');
  } else {
    navbar.classList.remove('scrolled');
    // Only transparent if over hero section
    if (scrollY < 10) navbar.classList.add('transparent');
    else navbar.classList.remove('transparent');
  }
}
updateNavbar();
window.addEventListener('scroll', updateNavbar, { passive: true });*/

/* =====================================================
   MOBILE MENU
   ===================================================== */
const menuToggle   = $('#menu-toggle');
const mobileMenu   = $('#mobile-menu');
const hamburgerIcon = $('#hamburger-icon');
const closeIcon     = $('#close-icon');

function openMenu() {
  mobileMenu.classList.remove('hidden');
  hamburgerIcon.classList.add('hidden');
  closeIcon.classList.remove('hidden');
  menuToggle.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  mobileMenu.classList.add('hidden');
  hamburgerIcon.classList.remove('hidden');
  closeIcon.classList.add('hidden');
  menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.addEventListener('click', () => {
  const isOpen = !mobileMenu.classList.contains('hidden');
  isOpen ? closeMenu() : openMenu();
});

// Close menu when a mobile nav link is clicked
$$('.mobile-nav-link, #mobile-call-btn').forEach(link => {
  link.addEventListener('click', closeMenu);
});

// Close on outside click
document.addEventListener('click', (e) => {
  if (!navbar.contains(e.target)) closeMenu();
});

/* =====================================================
   ACTIVE NAV LINK — IntersectionObserver
   ===================================================== */
const sections  = $$('section[id], main[id]');
const navLinks  = $$('.nav-link');

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(link => {
          const href = link.getAttribute('href');
          if (href === `#${id}`) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });
  },
  { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
);

sections.forEach(sec => sectionObserver.observe(sec));

/* =====================================================
   SMOOTH SCROLL — for anchor links
   ===================================================== */
$$('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (href === '#') return;
    const target = $(href);
    if (!target) return;
    e.preventDefault();
    const navH = navbar.offsetHeight;
    const top = target.getBoundingClientRect().top + window.scrollY - navH - 8;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* =====================================================
   SCROLL REVEAL ANIMATION
   ===================================================== */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = parseFloat(el.style.animationDelay || el.style.transitionDelay || '0') * 1000;
        setTimeout(() => {
          el.classList.add('visible');
          revealObserver.unobserve(el);
        }, delay > 0 ? delay : 0);
      }
    });
  },
  { threshold: 0.12 }
);

$$('.reveal').forEach(el => revealObserver.observe(el));

/* =====================================================
   QUOTE FORM — Client-side validation + AJAX submit
   ===================================================== */
const form          = $('#quote-form');
const submitBtn     = $('#submit-btn');
const submitText    = $('#submit-text');
const submitSpinner = $('#submit-spinner');
const formSuccess   = $('#form-success');
const formError     = $('#form-error');

if (form) {
  // Validation rules
  const validators = {
    name:    { test: v => v.trim().length >= 2,                    msg: 'Please enter your full name (min 2 characters).' },
    phone:   { test: v => /^[\d\s\(\)\-\+]{7,20}$/.test(v.trim()), msg: 'Please enter a valid phone number.' },
    email:   { test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),   msg: 'Please enter a valid email address.' },
    service: { test: v => v !== '',                                 msg: 'Please select a service type.' },
  };

  function showError(fieldId, msg) {
    const input = $(`#${fieldId}`);
    const errEl = $(`#${fieldId}-error`);
    if (input)  input.classList.add('error-state');
    if (errEl)  errEl.textContent = msg;
  }

  function clearError(fieldId) {
    const input = $(`#${fieldId}`);
    const errEl = $(`#${fieldId}-error`);
    if (input)  input.classList.remove('error-state');
    if (errEl)  errEl.textContent = '';
  }

  // Validate on blur
  Object.keys(validators).forEach(fieldId => {
    const input = $(`#${fieldId}`);
    if (!input) return;
    input.addEventListener('blur', () => {
      const { test, msg } = validators[fieldId];
      if (!test(input.value)) showError(fieldId, msg);
      else clearError(fieldId);
    });
    input.addEventListener('input', () => clearError(fieldId));
  });

  function validateAll() {
    let valid = true;
    Object.entries(validators).forEach(([fieldId, { test, msg }]) => {
      const input = $(`#${fieldId}`);
      if (!input) return;
      if (!test(input.value)) {
        showError(fieldId, msg);
        valid = false;
      } else {
        clearError(fieldId);
      }
    });
    return valid;
  }

  function setLoading(on) {
    submitBtn.disabled = on;
    submitText.textContent = on ? 'Sending...' : 'Send My Quote Request';
    submitSpinner.classList.toggle('hidden', !on);
    submitBtn.style.opacity = on ? '0.75' : '1';
  }

  function showFormMsg(type) {
    formSuccess.classList.add('hidden');
    formError.classList.add('hidden');
    if (type === 'success') formSuccess.classList.remove('hidden');
    if (type === 'error')   formError.classList.remove('hidden');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formSuccess.classList.add('hidden');
    formError.classList.add('hidden');

    if (!validateAll()) {
      // Focus first invalid field
      const firstInvalid = $$('.error-state')[0];
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    setLoading(true);
    const data = new FormData(form);

    try {
      const res = await fetch('contact.php', {
        method: 'POST',
        body: data,
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      });
      const json = await res.json();

      if (json.success) {
        showFormMsg('success');
        form.reset();
        // Scroll to success message
        formSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        showFormMsg('error');
      }
    } catch (err) {
      // Network error or server not available — fallback to direct call
      showFormMsg('error');
    } finally {
      setLoading(false);
    }
  });
}

/* =====================================================
   STATS BAR — counter animation on scroll
   ===================================================== */
const statsBar = $('.stats-bar');
let statsAnimated = false;

function animateStats() {
  if (statsAnimated) return;
  statsAnimated = true;
}

const statsObserver = new IntersectionObserver(
  (entries) => {
    if (entries[0].isIntersecting) {
      animateStats();
      statsObserver.disconnect();
    }
  },
  { threshold: 0.5 }
);
if (statsBar) statsObserver.observe(statsBar);

/* =====================================================
   BACK TO TOP — hide floating btn when in hero
   ===================================================== */
const floatingBtn = $('#floating-call-btn');
if (floatingBtn) {
  window.addEventListener('scroll', () => {
    // Shown only on mobile (CSS handles desktop)
    const scrollY = window.scrollY;
    if (scrollY < 300) {
      floatingBtn.style.opacity = '0';
      floatingBtn.style.pointerEvents = 'none';
    } else {
      floatingBtn.style.opacity = '1';
      floatingBtn.style.pointerEvents = 'auto';
    }
  }, { passive: true });
  // Initial state
  floatingBtn.style.opacity = '0';
  floatingBtn.style.pointerEvents = 'none';
  floatingBtn.style.transition = 'opacity 0.3s ease';
}

/* =====================================================
   HERO SCROLL INDICATOR — fade out on scroll
   ===================================================== */
const scrollIndicator = $('.scroll-indicator');
if (scrollIndicator) {
  window.addEventListener('scroll', () => {
    const opacity = Math.max(0, 1 - window.scrollY / 150);
    scrollIndicator.style.opacity = opacity;
  }, { passive: true });
}
