import { defineField, defineType } from 'sanity'

export const servicePageType = defineType({
  name: 'servicePage',
  title: 'Servicios y Precios',
  type: 'document',
  fields: [
    defineField({
      name: 'serviceKey',
      title: 'Servicio',
      type: 'string',
      description: 'Selecciona a qué página de servicio pertenece este contenido.',
      options: {
        list: [
          { title: 'Desarrollo web', value: 'desarrollo-web' },
          { title: 'Fotografía', value: 'fotografia' },
          { title: 'Creatividad y contenido visual', value: 'creatividad' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Título del Servicio',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtítulo',
      type: 'string',
      description: 'Frase breve debajo del título principal.',
    }),
    defineField({
      name: 'description',
      title: 'Descripción general',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'packages',
      title: 'Paquetes y Precios',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: 'Nombre del paquete / plan',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'price',
              title: 'Precio (ej. $250 USD o Desde $150)',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'billingNote',
              title: 'Nota (ej. Pago único / Por sesión / Entrega en 7 días)',
              type: 'string',
            }),
            defineField({
              name: 'featured',
              title: 'Destacar este paquete',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'features',
              title: 'Qué incluye',
              type: 'array',
              of: [{ type: 'string' }],
            }),
            defineField({
              name: 'ctaLabel',
              title: 'Texto del botón (ej. Solicitar paquete)',
              type: 'string',
              initialValue: 'Solicitar información',
            }),
          ],
          preview: {
            select: {
              title: 'name',
              subtitle: 'price',
            },
          },
        },
      ],
    }),
    defineField({
      name: 'projects',
      title: 'Trabajos realizados de este servicio',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Nombre del trabajo / proyecto',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'category',
              title: 'Categoría o etiqueta (ej. Landing Page / Editorial)',
              type: 'string',
            }),
            defineField({
              name: 'description',
              title: 'Descripción breve',
              type: 'text',
              rows: 3,
            }),
            defineField({
              name: 'image',
              title: 'Imagen / Captura',
              type: 'image',
              options: { hotspot: true },
            }),
            defineField({
              name: 'liveUrl',
              title: 'Enlace al proyecto (opcional)',
              type: 'url',
            }),
          ],
          preview: {
            select: {
              title: 'title',
              subtitle: 'category',
              media: 'image',
            },
          },
        },
      ],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'serviceKey',
    },
  },
})
