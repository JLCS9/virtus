// «Colabora con nosotros» dentro del portal (/app/colaborar; Álvaro, 30-nov-2026): qué le falta a la cuenta para
// cada nivel del Programa de Colaboradores (amigo, embajador, formador), como un camino con requisitos que se van
// marcando. Puro: lo pinta app/colaborar/Colaborar.jsx y lo prueban colaborar.test.js.
//
// Requisitos (PENDIENTES DE CONFIRMAR con Álvaro los de embajador y formador):
//   · Amigo      → los 7 cursos de la formación completados.
//   · Embajador  → ser Amigo y acercar a 10 personas con tu código (REGLAS.objetivoAmigo de lib/colaboradores.js).
//   · Formador   → los 7 cursos y la certificación de formador con el equipo de Virtuous Leadership.
import { REGLAS } from './colaboradores.js';

export const TOTAL_CURSOS = 7;

/**
 * Estado de cada nivel → [{ clave, requisitos: [{ id, texto, hecho, valor?, meta? }], desbloqueado, faltan, siguiente }].
 * `cursos`: cursos completados (0-7). `esAmigo`: ya es colaborador (Amigo o más). `acercados`: personas que han
 * comprado con su código (0 si no es colaborador).
 */
export function nivelesColaborar({ cursos = 0, esAmigo = false, acercados = 0 } = {}) {
  const c = Math.max(0, Math.min(TOTAL_CURSOS, Number(cursos) || 0));
  const formacion = {
    id: 'formacion', texto: 'Completa los 7 cursos de la formación', hecho: c >= TOTAL_CURSOS, valor: c, meta: TOTAL_CURSOS,
  };
  const meta = REGLAS.objetivoAmigo;
  const lista = [
    { clave: 'amigo', requisitos: [formacion] },
    {
      clave: 'embajador',
      requisitos: [
        formacion,
        { id: 'amigo', texto: 'Hazte Amigo de Virtuous Leadership', hecho: Boolean(esAmigo) },
        { id: 'acercados', texto: `Acerca a ${meta} personas con tu código`, hecho: acercados >= meta, valor: Math.min(acercados, meta), meta },
      ],
    },
    {
      clave: 'formador',
      requisitos: [
        formacion,
        { id: 'certificacion', texto: 'Certifícate como formador con el equipo de Virtuous Leadership', hecho: false },
      ],
    },
  ];
  return lista.map((n) => {
    const pendientes = n.requisitos.filter((r) => !r.hecho);
    return { ...n, desbloqueado: pendientes.length === 0, faltan: pendientes.length, siguiente: pendientes[0] ?? null };
  });
}

/** Frase corta de lo que le falta para ser Amigo («Te faltan 3 cursos para ser Amigo»). */
export function fraseAmigo(cursos = 0) {
  const faltan = TOTAL_CURSOS - Math.max(0, Math.min(TOTAL_CURSOS, Number(cursos) || 0));
  if (faltan === 0) return 'Ya puedes ser Amigo de Virtuous Leadership.';
  return `Te ${faltan === 1 ? 'falta 1 curso' : `faltan ${faltan} cursos`} para ser Amigo.`;
}
