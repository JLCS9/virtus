import { ROUTES } from '../i18n';
import cuadro01 from '../assets/formacion/cuadro-01-caminante-friedrich.jpg';
import cuadro03 from '../assets/formacion/cuadro-03-pastoral-cuyp.jpg';
import cuadro05 from '../assets/formacion/cuadro-05-veleros-heade.jpg';
import cuadro07 from '../assets/formacion/cuadro-07-rio-corot.webp';
import cuadro08 from '../assets/formacion/cuadro-08-fel-c1.webp';
import cuadro09 from '../assets/formacion/cuadro-09-fel-c2.webp';
import cuadro10 from '../assets/formacion/cuadro-10-mel-c3.webp';

// La portada de cada curso: la misma que lleva en el portal (PORTADAS_B de formacion/Formacion.jsx),
// para que el curso se reconozca igual fuera y dentro.
export const PORTADA_CURSO = { 1: cuadro09, 2: cuadro10, 3: cuadro03, 4: cuadro08, 5: cuadro05, 6: cuadro07, 7: cuadro01 };

// URL de la ficha de un curso en el idioma activo: /es/formacion/curso-3, /en/training/curso-3…
export const rutaCurso = (lang, slug) => `/${lang}/${(ROUTES.curso_producto[lang] || ROUTES.curso_producto.es).replace(':curso', slug)}`;
