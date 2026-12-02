/**
 * ==========================================================================
 * FIT UP ACADEMIA - JAVASCRIPT & MOTION ENGINE
 * Desenvolvido com GSAP 3, ScrollTrigger, Lenis & Vanilla ES6+
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. INICIALIZAÇÃO DOS ÍCONES VETORIAIS (LUCIDE)
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // 2. CONFIGURAÇÃO DO SMOOTH SCROLL (LENIS) SINCRONIZADO AO GSAP
  let lenis = null;
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
      infinite: false
    });

    lenis.on('scroll', () => {
      if (window.ScrollTrigger) {
        ScrollTrigger.update();
      }
      handleHeaderScroll();
    });

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  } else {
    window.addEventListener('scroll', handleHeaderScroll);
  }

  // 3. HEADER SCROLL EFFECT
  const header = document.getElementById('header');
  function handleHeaderScroll() {
    if (!header) return;
    if (window.scrollY > 300) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }

  // 4. MENU MOBILE TOGGLE
  const mobileToggle = document.getElementById('mobileToggle');
  const canvasBurger = document.getElementById('canvasBurger');
  const mobileMenu = document.getElementById('mobileMenu');

  function toggleMobileMenu() {
    if (!mobileMenu || !mobileToggle) return;
    const isOpen = mobileMenu.classList.toggle('open');
    mobileToggle.innerHTML = isOpen
      ? '<i data-lucide="x"></i>'
      : '<i data-lucide="menu"></i>';
    if (window.lucide) window.lucide.createIcons();
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', toggleMobileMenu);
  }

  if (canvasBurger) {
    canvasBurger.addEventListener('click', toggleMobileMenu);
  }

  if (mobileMenu) {
    const mobileLinks = mobileMenu.querySelectorAll('.mobile-nav-link');
    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        if (mobileToggle) {
          mobileToggle.innerHTML = '<i data-lucide="menu"></i>';
        }
        if (window.lucide) window.lucide.createIcons();
      });
    });
  }

  // 5. MODAL DE AGENDAMENTO RÁPIDO
  const modal = document.getElementById('agendarModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const openModalBtns = document.querySelectorAll('.open-modal-btn');
  const agendarForm = document.getElementById('agendarForm');

  function openModal() {
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (lenis) lenis.stop();
    }
  }

  function closeModal() {
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lenis) lenis.start();
    }
  }

  openModalBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
      closeModal();
    }
  });

  // SUBMISSÃO DO FORMULÁRIO DE AGENDAMENTO -> REDIRECIONA PARA WHATSAPP
  if (agendarForm) {
    agendarForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nome = document.getElementById('formNome')?.value.trim() || 'Amigo(a)';
      const whatsapp = document.getElementById('formWhatsapp')?.value.trim() || '';
      const modalidade = document.getElementById('formModalidade')?.value || 'Musculação';
      const periodo = document.getElementById('formPeriodo')?.value || 'Manhã';
      const querAvaliacao = document.getElementById('formAvaliacao')?.checked;

      let msg = `Olá, Fit Up Academia! Me chamo *${nome}*.\n`;
      msg += `Gostaria de agendar minha *Aula Experimental Gratuita*!\n\n`;
      msg += `• *Modalidade:* ${modalidade}\n`;
      msg += `• *Melhor período:* ${periodo}\n`;
      if (whatsapp) {
        msg += `• *Meu WhatsApp:* ${whatsapp}\n`;
      }
      if (querAvaliacao) {
        msg += `• *Interesse especial:* Gostaria de incluir a Avaliação Física Visual!\n`;
      }
      msg += `\nAguardo a confirmação da recepção. Obrigado!`;

      const encodedMsg = encodeURIComponent(msg);
      const waUrl = `https://wa.me/5511940884628?text=${encodedMsg}`;

      window.open(waUrl, '_blank');
      closeModal();
      agendarForm.reset();
    });
  }

  // 6. FILTRO DE CATEGORIAS DE MODALIDADES
  const filterBtns = document.querySelectorAll('.filter-btn');
  const modalityCards = document.querySelectorAll('.modality-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      modalityCards.forEach((card) => {
        const category = card.getAttribute('data-category');
        if (filterValue === 'all' || category === filterValue) {
          card.style.display = 'flex';
          gsap.fromTo(
            card,
            { opacity: 0, scale: 0.95 },
            { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }
          );
        } else {
          card.style.display = 'none';
        }
      });

      if (window.ScrollTrigger) {
        ScrollTrigger.refresh();
      }
    });
  });

  // 7. FAQ ACCORDION
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const questionBtn = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');

    if (questionBtn && answer) {
      questionBtn.addEventListener('click', () => {
        const isActive = item.classList.contains('active');

        // Fecha outros itens
        faqItems.forEach((other) => {
          other.classList.remove('active');
          const otherAns = other.querySelector('.faq-answer');
          if (otherAns) otherAns.style.maxHeight = null;
        });

        // Alterna o atual
        if (!isActive) {
          item.classList.add('active');
          answer.style.maxHeight = answer.scrollHeight + 'px';
        }
      });
    }
  });

  // 8. GSAP SCROLLTRIGGER REVEAL ANIMATIONS
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    // Entrada do Hero Fullscreen
    if (document.querySelector('.hero-canvas-headline')) {
      gsap.from('.hero-canvas-headline', {
        opacity: 0,
        y: 30,
        duration: 0.85,
        ease: 'power3.out'
      });
    }

    if (document.querySelector('.canvas-cta-row')) {
      gsap.from('.canvas-cta-row', {
        opacity: 0,
        y: 20,
        duration: 0.75,
        delay: 0.2,
        ease: 'power2.out'
      });
    }

    // Entrada dos Widgets Flutuantes
    if (document.querySelector('.floating-widget')) {
      gsap.fromTo('.floating-widget', 
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, stagger: 0.2, duration: 0.85, delay: 0.35, ease: 'back.out(1.2)', clearProps: 'all' }
      );
    }

    // Revelação dos Passos da Avaliação Física
    gsap.from('.step-card', {
      scrollTrigger: {
        trigger: '.avaliacao-steps',
        start: 'top 80%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      x: -30,
      stagger: 0.15,
      duration: 0.7,
      ease: 'power2.out'
    });

    // Revelação do Card do Dashboard de Avaliação
    gsap.from('.assessment-dashboard-card', {
      scrollTrigger: {
        trigger: '.assessment-dashboard-card',
        start: 'top 80%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      scale: 0.92,
      duration: 0.85,
      ease: 'back.out(1.2)'
    });

    // Cards de Parcerias TotalPass & Wellhub
    gsap.from('.partner-card', {
      scrollTrigger: {
        trigger: '.parcerias-cards-grid',
        start: 'top 85%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      y: 35,
      stagger: 0.2,
      duration: 0.8,
      ease: 'power2.out'
    });

    // Cards de Modalidades
    gsap.from('.modality-card', {
      scrollTrigger: {
        trigger: '.modalities-grid',
        start: 'top 85%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      y: 30,
      stagger: 0.1,
      duration: 0.65,
      ease: 'power2.out'
    });
  }

  // 9. SMOOTH ANCHOR SCROLL
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId && targetId !== '#' && !targetId.includes('modal')) {
        const targetElem = document.querySelector(targetId);
        if (targetElem) {
          e.preventDefault();
          if (lenis) {
            lenis.scrollTo(targetElem, { offset: -70 });
          } else {
            targetElem.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }
    });
  });
});
