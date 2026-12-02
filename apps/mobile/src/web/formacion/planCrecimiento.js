// «PLAN DE CRECIMIENTO PERSONAL» de Formación (Álvaro, 26-nov-2026).
//
// En la barra blanca de Formación hay dos botones:
//   · «Tus cuadernos»: los ejercicios de cada curso (antes se llamaba «Plan de crecimiento personal»).
//   · «Plan de crecimiento personal»: SOLO los ejercicios de reflexión sobre uno mismo (los tests de virtud). Esos
//     salen de «Tus cuadernos» y viven aquí. Las conclusiones de los cursos (cierre) NO van al plan.
// Para añadir o quitar un ejercicio del plan, aquí (ids de paso; nunca se renombran).
export const PLAN_CRECIMIENTO = [
  { curso: 2, pasos: ['m2-14'] },                    // Test de magnanimidad
  { curso: 3, pasos: ['m3-25', 'm3-26', 'm3-23'] },  // Tests de humildad fundamental, fraterna y fraterna en las organizaciones
];

export const PASOS_DEL_PLAN = new Set(PLAN_CRECIMIENTO.flatMap((c) => c.pasos));
