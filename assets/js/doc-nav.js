/**
 * CGS3 AI - Documentation Navigation & ScrollSpy Helper
 */

document.addEventListener('DOMContentLoaded', () => {
  const headings = document.querySelectorAll('.doc-content h2[id], .doc-content h3[id]');
  const navLinks = document.querySelectorAll('.doc-nav-item a[href^="#"]');

  if (headings.length > 0 && navLinks.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            if (link.getAttribute('href') === `#${id}`) {
              link.classList.add('active');
            } else {
              link.classList.remove('active');
            }
          });
        }
      });
    }, {
      rootMargin: '-80px 0px -70% 0px'
    });

    headings.forEach(h => observer.observe(h));
  }
});
