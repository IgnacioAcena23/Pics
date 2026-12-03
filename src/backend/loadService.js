import { getServicePage, urlFor } from './sanityClient.js';

function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
}

document.addEventListener('DOMContentLoaded', async () => {
    const serviceKey = document.body.dataset.service;
    if (!serviceKey) return;

    const titleEl = document.getElementById('service-title');
    const subtitleEl = document.getElementById('service-subtitle');
    const descEl = document.getElementById('service-description');
    const packagesContainer = document.getElementById('service-packages');
    const projectsContainer = document.getElementById('service-projects');

    try {
        const data = await getServicePage(serviceKey);

        if (!data) {
            if (packagesContainer) {
                packagesContainer.innerHTML = '';
                packagesContainer.appendChild(
                    createEl('p', 'service-empty-note', 'Los paquetes y tarifas de este servicio estarán disponibles próximamente. Puedes escribir directamente para solicitar una cotización personalizada.')
                );
            }
            if (projectsContainer) {
                projectsContainer.innerHTML = '';
                packagesContainer && projectsContainer.appendChild(
                    createEl('p', 'service-empty-note', 'Próximamente se publicarán trabajos seleccionados de esta categoría.')
                );
            }
            return;
        }

        if (data.title && titleEl) titleEl.textContent = data.title;
        if (data.subtitle && subtitleEl) subtitleEl.textContent = data.subtitle;
        if (data.description && descEl) descEl.textContent = data.description;

        if (packagesContainer) {
            packagesContainer.innerHTML = '';
            if (Array.isArray(data.packages) && data.packages.length > 0) {
                data.packages.forEach((pkg) => {
                    const card = createEl('article', `pricing-card${pkg.featured ? ' is-featured' : ''}`);
                    if (pkg.featured) {
                        card.appendChild(createEl('span', 'pricing-badge', 'Recomendado'));
                    }
                    card.appendChild(createEl('h3', 'pricing-name', pkg.name || 'Plan'));
                    card.appendChild(createEl('p', 'pricing-price', pkg.price || 'Consultar'));
                    if (pkg.billingNote) {
                        card.appendChild(createEl('p', 'pricing-note', pkg.billingNote));
                    }

                    if (Array.isArray(pkg.features) && pkg.features.length > 0) {
                        const ul = createEl('ul', 'pricing-features');
                        pkg.features.forEach((feat) => {
                            if (feat) ul.appendChild(createEl('li', '', feat));
                        });
                        card.appendChild(ul);
                    }

                    const cta = createEl('a', 'pricing-cta', pkg.ctaLabel || 'Solicitar información');
                    const subject = encodeURIComponent(`Cotización ${data.title || serviceKey} - ${pkg.name || ''}`);
                    const body = encodeURIComponent(`Hola Armando, me interesa conocer más sobre el plan "${pkg.name || ''}" de ${data.title || serviceKey}.`);
                    cta.href = `mailto:ftsaevc@gmail.com?subject=${subject}&body=${body}`;
                    card.appendChild(cta);

                    packagesContainer.appendChild(card);
                });
            } else {
                packagesContainer.appendChild(
                    createEl('p', 'service-empty-note', 'Solicita una cotización personalizada según el alcance de tu proyecto.')
                );
            }
        }

        if (projectsContainer) {
            projectsContainer.innerHTML = '';
            if (Array.isArray(data.projects) && data.projects.length > 0) {
                data.projects.forEach((proj) => {
                    const card = createEl('article', 'service-work-card');
                    const asset = proj.image?.asset;

                    if (asset) {
                        const imgWrap = createEl('div', 'service-work-media');
                        const img = document.createElement('img');
                        img.src = urlFor(asset).width(1000).auto('format').url();
                        img.alt = proj.title || 'Proyecto de Armando Villegas';
                        img.loading = 'lazy';
                        img.decoding = 'async';
                        const dims = asset.metadata?.dimensions;
                        if (dims?.width) img.width = dims.width;
                        if (dims?.height) img.height = dims.height;
                        imgWrap.appendChild(img);
                        card.appendChild(imgWrap);
                    }

                    const body = createEl('div', 'service-work-body');
                    if (proj.category) {
                        body.appendChild(createEl('span', 'service-work-category', proj.category));
                    }
                    body.appendChild(createEl('h3', 'service-work-title', proj.title || 'Proyecto'));
                    if (proj.description) {
                        body.appendChild(createEl('p', 'service-work-desc', proj.description));
                    }
                    if (proj.liveUrl) {
                        const link = createEl('a', 'service-work-link', 'Ver proyecto →');
                        link.href = proj.liveUrl;
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                        body.appendChild(link);
                    }
                    card.appendChild(body);
                    projectsContainer.appendChild(card);
                });
            } else {
                projectsContainer.appendChild(
                    createEl('p', 'service-empty-note', 'Próximamente se publicarán trabajos seleccionados de este servicio.')
                );
            }
        }
    } catch (error) {
        console.error('Error cargando la página de servicio desde Sanity:', error);
    }
});
