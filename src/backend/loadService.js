import { getServicePage, urlFor } from './sanityClient.js';

function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
}

function ensureQuoteModal() {
    let modal = document.getElementById('quote-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'quote-modal';
    modal.className = 'quote-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
        <div class="quote-modal-backdrop" data-close-modal></div>
        <div class="quote-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="quote-modal-title">
            <button type="button" class="quote-modal-close" aria-label="Cerrar" data-close-modal>&times;</button>

            <div id="quote-form-view">
                <p class="quote-modal-eyebrow" id="quote-service-label">Servicio</p>
                <h2 id="quote-modal-title">Solicitar cotización</h2>
                <p class="quote-modal-package" id="quote-package-summary"></p>

                <form id="quote-form" class="quote-form">
                    <input type="hidden" name="serviceKey" id="q-service-key">
                    <input type="hidden" name="serviceName" id="q-service-name">
                    <input type="hidden" name="packageName" id="q-package-name">
                    <input type="hidden" name="packagePrice" id="q-package-price">

                    <label class="quote-field">
                        <span>Nombre completo *</span>
                        <input type="text" name="clientName" required placeholder="Tu nombre">
                    </label>

                    <label class="quote-field">
                        <span>Correo electrónico *</span>
                        <input type="email" name="clientEmail" required placeholder="tu@correo.com">
                    </label>

                    <label class="quote-field">
                        <span>WhatsApp / Teléfono (opcional)</span>
                        <input type="tel" name="clientPhone" placeholder="+58 ...">
                    </label>

                    <label class="quote-field">
                        <span>Detalles del proyecto *</span>
                        <textarea name="projectDetails" rows="4" required placeholder="Cuéntame qué necesitas, fecha estimada o referencias..."></textarea>
                    </label>

                    <p id="quote-error-msg" class="quote-error-msg" hidden></p>

                    <button type="submit" id="quote-submit-btn" class="quote-submit-btn">
                        Enviar cotización
                    </button>
                </form>
            </div>

            <div id="quote-success-view" class="quote-success-view" hidden>
                <div class="quote-success-icon" aria-hidden="true">&#10003;</div>
                <h2>¡Cotización enviada con éxito!</h2>
                <p id="quote-success-text">
                    Registramos tu solicitud y te enviamos una confirmación a tu correo. Te responderé muy pronto.
                </p>
                <button type="button" class="quote-submit-btn" data-close-modal>Cerrar</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };

    modal.querySelectorAll('[data-close-modal]').forEach((el) => {
        el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('is-open')) {
            closeModal();
        }
    });

    const form = modal.querySelector('#quote-form');
    const errorEl = modal.querySelector('#quote-error-msg');
    const submitBtn = modal.querySelector('#quote-submit-btn');
    const formView = modal.querySelector('#quote-form-view');
    const successView = modal.querySelector('#quote-success-view');
    const successText = modal.querySelector('#quote-success-text');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.hidden = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';

        const payload = {
            serviceKey: form.serviceKey.value,
            serviceName: form.serviceName.value,
            packageName: form.packageName.value,
            packagePrice: form.packagePrice.value,
            clientName: form.clientName.value.trim(),
            clientEmail: form.clientEmail.value.trim(),
            clientPhone: form.clientPhone.value.trim(),
            projectDetails: form.projectDetails.value.trim(),
        };

        try {
            const res = await fetch('/api/quote', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const result = await res.json();

            if (!res.ok) {
                throw new Error(result.error || 'No se pudo enviar la cotización.');
            }

            successText.textContent = result.emailSent
                ? `Registramos tu solicitud y enviamos una confirmación a ${payload.clientEmail}. Te responderé muy pronto.`
                : 'Registramos tu solicitud correctamente. Te responderé muy pronto.';

            formView.hidden = true;
            successView.hidden = false;
            form.reset();
        } catch (err) {
            errorEl.textContent = err.message || 'Ocurrió un error al enviar. Intenta nuevamente.';
            errorEl.hidden = false;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar cotización';
        }
    });

    return modal;
}

function openQuoteModal({ serviceKey, serviceName, packageName, packagePrice }) {
    const modal = ensureQuoteModal();
    modal.querySelector('#quote-form-view').hidden = false;
    modal.querySelector('#quote-success-view').hidden = true;
    modal.querySelector('#quote-error-msg').hidden = true;

    modal.querySelector('#q-service-key').value = serviceKey || '';
    modal.querySelector('#q-service-name').value = serviceName || '';
    modal.querySelector('#q-package-name').value = packageName || '';
    modal.querySelector('#q-package-price').value = packagePrice || '';

    modal.querySelector('#quote-service-label').textContent = serviceName || 'Servicio';
    const summaryEl = modal.querySelector('#quote-package-summary');
    summaryEl.textContent = packageName
        ? `Paquete seleccionado: ${packageName}${packagePrice ? ` (${packagePrice})` : ''}`
        : 'Cotización personalizada';

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

document.addEventListener('DOMContentLoaded', async () => {
    const serviceKey = document.body.dataset.service;
    if (!serviceKey) return;

    const titleEl = document.getElementById('service-title');
    const subtitleEl = document.getElementById('service-subtitle');
    const descEl = document.getElementById('service-description');
    const packagesContainer = document.getElementById('service-packages');
    const projectsContainer = document.getElementById('service-projects');

    const fallbackServiceName = titleEl ? titleEl.textContent : serviceKey;

    const appendCustomQuoteFallback = (container, serviceName, msg) => {
        container.innerHTML = '';
        const wrap = createEl('div', 'service-empty-wrap');
        wrap.appendChild(createEl('p', 'service-empty-note', msg));
        const btn = createEl('button', 'pricing-cta quote-trigger-inline', 'Solicitar cotización personalizada');
        btn.type = 'button';
        btn.addEventListener('click', () => {
            openQuoteModal({ serviceKey, serviceName, packageName: '', packagePrice: '' });
        });
        wrap.appendChild(btn);
        container.appendChild(wrap);
    };

    try {
        const data = await getServicePage(serviceKey);
        const serviceName = data?.title || fallbackServiceName;

        if (!data) {
            if (packagesContainer) {
                appendCustomQuoteFallback(
                    packagesContainer,
                    serviceName,
                    'Los paquetes de este servicio se están actualizando. Puedes solicitar una cotización personalizada ahora mismo.'
                );
            }
            if (projectsContainer) {
                projectsContainer.innerHTML = '';
                projectsContainer.appendChild(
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

                    const cta = createEl('button', 'pricing-cta', pkg.ctaLabel || 'Realizar Cotización');
                    cta.type = 'button';
                    cta.addEventListener('click', () => {
                        openQuoteModal({
                            serviceKey,
                            serviceName,
                            packageName: pkg.name || '',
                            packagePrice: pkg.price || '',
                        });
                    });
                    card.appendChild(cta);

                    packagesContainer.appendChild(card);
                });
            } else {
                appendCustomQuoteFallback(
                    packagesContainer,
                    serviceName,
                    'Solicita una cotización personalizada según el alcance de tu proyecto.'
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
