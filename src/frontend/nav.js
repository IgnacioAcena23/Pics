document.addEventListener('DOMContentLoaded', () => {
    const hamburgerBtn = document.querySelector('.hamburger-btn');
    const navLinksContainer = document.querySelector('.nav-links');

    if (hamburgerBtn) {
        hamburgerBtn.addEventListener('click', () => {
            hamburgerBtn.classList.toggle('is-active');
            navLinksContainer.classList.toggle('is-open');
        });
    }

    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (hamburgerBtn && hamburgerBtn.classList.contains('is-active')) {
                hamburgerBtn.classList.remove('is-active');
                navLinksContainer.classList.remove('is-open');
            }
        });
    });

    const header = document.querySelector('header');
    let lastScrollY = window.scrollY;

    if (header) {
        window.addEventListener('scroll', () => {
            const currentScrollY = window.scrollY;
            const isMenuOpen = navLinksContainer && navLinksContainer.classList.contains('is-open');

            if (isMenuOpen || currentScrollY < 80) {
                header.classList.remove('header-hidden');
                lastScrollY = currentScrollY <= 0 ? 0 : currentScrollY;
                return;
            }

            if (currentScrollY > lastScrollY + 6) {
                header.classList.add('header-hidden');
            } else if (currentScrollY < lastScrollY - 6) {
                header.classList.remove('header-hidden');
            }

            lastScrollY = currentScrollY <= 0 ? 0 : currentScrollY;
        }, { passive: true });
    }
});
