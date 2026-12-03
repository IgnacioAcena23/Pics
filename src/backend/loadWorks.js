import { getEvents, urlFor } from './sanityClient.js';

async function loadWorksList() {
    const carouselContainer = document.querySelector('.works-carousel');

    if (!carouselContainer) return;

    try {
        const works = await getEvents();

        if (works.length === 0) {
            console.log("No hay proyectos en Sanity.");
            return;
        }

        carouselContainer.innerHTML = '';

        works.forEach((work, index) => {
            const imageUrl = work.image ? urlFor(work.image).width(800).quality(80).url() : '';
            const nombre = work.name || 'Proyecto sin nombre';
            const subtitulo = work.subtitle || 'Fotografía';
            const slugFinal = (typeof work.slug === 'string') ? work.slug : (work.slug?.current || "");
            const workCard = document.createElement('a');
            workCard.href = `proyecto.html?slug=${slugFinal}`;
            workCard.className = 'work-card dynamic-card';
            workCard.style.animationDelay = `${0.1 + (index * 0.12)}s`;

            workCard.innerHTML = `
                <img src="${imageUrl}" alt="${nombre} - ${subtitulo}" width="800" height="600" loading="lazy" decoding="async" />
                <div class="work-info">
                    <h3>${nombre}</h3>
                    <p>${subtitulo}</p>
                </div>
            `;

            workCard.addEventListener('click', (e) => {
                if (!slugFinal) {
                    e.preventDefault();
                    return;
                }

                sessionStorage.setItem('activeProjectSlug', slugFinal);
            });

            carouselContainer.appendChild(workCard);
        });

    } catch (error) {
        console.error("Error cargando los proyectos desde Sanity: ", error);
    }
}

document.addEventListener('DOMContentLoaded', loadWorksList);

window.addEventListener('pageshow', (event) => {
    const carouselContainer = document.querySelector('.works-carousel');
    if (!carouselContainer) return;

    if (event.persisted && carouselContainer.querySelector('.initial-loading')) {
        loadWorksList();
    } else if (event.persisted) {
        carouselContainer.querySelectorAll('.work-card').forEach((card) => {
            card.style.opacity = '1';
        });
    }
});
