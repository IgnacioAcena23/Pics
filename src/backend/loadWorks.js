import { getEvents, urlFor } from './sanityClient.js';

document.addEventListener('DOMContentLoaded', async () => {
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
            const imageUrl = work.image ? urlFor(work.image).width(800).url() : '';
            const nombre = work.name || 'Proyecto sin nombre';
            const subtitulo = work.subtitle || 'Fotografía';
            const slugFinal = (typeof work.slug === 'string') ? work.slug : (work.slug?.current || "");
            const workCard = document.createElement('a');
            workCard.href = `proyecto.html?slug=${slugFinal}`;
            workCard.className = 'work-card dynamic-card';
            workCard.style.animationDelay = `${2.4 + (index * 0.2)}s`;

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
});
