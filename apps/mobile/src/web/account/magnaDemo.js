// Copia de mentira de la API de Magna, en memoria, SOLO para desarrollo (`?magna=demo`): permite ver las
// pantallas de misión, sesión y cuaderno sin la API ni el modelo. Los textos son inventados y nada se
// guarda. No reproduce el guion real: solo lo justo para recorrer las pantallas.
const ORDEN = ['historia', 'talentos', 'desafio', 'mision', 'accion'];
const ETAPA_DE = { historia: 'historia', talentos: 'talentos', desafio: 'desafio', mision: 'borrador', accion: 'prueba' };
const PREGUNTA = {
  historia: '¿Quién te ha dejado huella, y qué viste en esa persona?',
  talentos: '¿Qué se te da bien?',
  desafio: '¿Qué situación a tu alrededor te duele o te indigna?',
  borrador: 'Con tus palabras, en una o dos frases: ¿qué quieres hacer, y por quién?',
  prueba: '¿De qué momento de tu historia nace esa frase?',
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export function crearDemo() {
  let entradas = [
    { tipo: 'historia', texto: 'Don Julián leyó mi redacción en clase y desde entonces levanto la mano.', origen: 'sesion', fecha: new Date(Date.now() - 6 * 86400000).toISOString() },
    // Una misión ya definida, para ver cómo queda en Hoy (encima de la semana) y en Camino.
    { tipo: 'mision', texto: '(Ejemplo) Ayudar a los jóvenes de mi entorno a descubrir de qué son capaces, empezando por mis hijos y mi equipo.', origen: 'persona', fecha: new Date(Date.now() - 2 * 86400000).toISOString() },
  ];
  let sesion = null;
  let hojasMision = []; // las hojas de misión cerradas en esta visita: { etapa, pregunta, texto }
  let abierta = null;
  let casoMision = null;
  const diarias = new Set(); // fechas con la reflexión diaria hecha
  const error = (status, codigo) => { const e = new Error(codigo); e.status = status; e.codigo = codigo; e.extra = {}; throw e; };

  return async function pedir(metodo, ruta, cuerpo) {
    await espera(250);
    const [camino, consulta = ''] = ruta.split('?');
    const [recurso, id, accion] = camino.split('/');
    if (recurso === 'citas') {
      return { disponible: true, idioma: 'es', citas: [
        { id: 'DEMO-1', virtud: 'humildad', texto: '(Ejemplo) La humildad no es virtud de débiles, sino de fuertes.', autor: null },
        { id: 'DEMO-2', virtud: 'magnanimidad', texto: '(Ejemplo) La magnanimidad no teme el error: teme la inacción.', autor: null },
        { id: 'DEMO-3', virtud: 'prudencia', texto: '(Ejemplo) La prudencia no es inacción cautelosa, sino acción sabia.', autor: null },
        { id: 'DEMO-4', virtud: 'fortaleza', texto: '(Ejemplo) La fortaleza es audacia y es aguante.', autor: null },
        { id: 'DEMO-5', virtud: 'dominio', texto: '(Ejemplo) El dominio de sí es señorío del corazón.', autor: null },
        { id: 'DEMO-6', virtud: 'justicia', texto: '(Ejemplo) La justicia es dar a cada uno lo suyo.', autor: null },
        { id: 'DEMO-7', virtud: null, texto: '(Ejemplo) Las virtudes, no las reglas, hacen grandes a las personas.', autor: null },
      ] };
    }
    if (recurso === 'para-ti') {
      if (!cuerpo?.generar) return { disponible: true, tarjetas: [], cupo: 2 };
      await espera(2500); // lo que tarda el modelo
      return { disponible: true, cupo: 0, tarjetas: [
        { id: 'demo-pt-1', virtud: cuerpo.virtud, tipo: 'idea', pregunta: '(Ejemplo, para ti) ¿Qué haces cuando alguien hace mejor que tú algo que te importa?', subtexto: 'Piensa en una situación de esta semana.' },
        { id: 'demo-pt-2', virtud: cuerpo.virtud, tipo: 'idea', pregunta: '(Ejemplo, para ti) ¿A quién te cuesta pedir ayuda, y qué temes que piense?', subtexto: '' },
      ] };
    }
    if (recurso === 'virtud') {
      if (id === 'ideas') {
        await espera(2500); // lo que tarda el modelo
        return { ideas: ['(Ejemplo) ¿Qué haces cuando alguien hace mejor que tú algo que te importa?', '(Ejemplo) ¿A quién te cuesta pedir ayuda, y qué temes que piense?', '(Ejemplo) ¿Cuándo fue la última vez que reconociste un error sin explicarlo?'].map((pregunta) => ({ pregunta, subtexto: 'Piensa en una situación reciente. Empieza por la escena. Escribe sin orden y sin filtro.' })), citas: (cuerpo.citas ?? []).slice(2, 4).map((c) => ({ id: c.id, pregunta: '(Ejemplo) ¿Qué te dice esta frase de la reunión en la que te callaste?' })) };
      }
      if (id) { await espera(500); return { guardada: true, id: 'demo-guardada' }; }
      if (cuerpo.semilla) { await espera(300); return { id: 'demo-semilla', virtud: cuerpo.virtud, aspecto: null, pregunta: cuerpo.semilla.pregunta ?? '¿Qué te dice hoy esta frase?', subtexto: '' }; }
      await espera(900);
      const n = cuerpo.descartadas?.length ?? 0;
      const m = cuerpo.material?.[n % Math.max(1, cuerpo.material?.length ?? 1)];
      const PREGUNTAS = ['(Ejemplo) ¿Cuándo te cuesta más reconocer que otro tiene razón?', '(Ejemplo) ¿Qué haces cuando nadie va a ver lo que has hecho?', '(Ejemplo) ¿De qué manera recibes una corrección?'];
      return { id: `demo-${n}`, virtud: cuerpo.virtud, aspecto: m?.aspecto ?? null, pregunta: PREGUNTAS[n % PREGUNTAS.length], subtexto: 'Piensa en una situación reciente. Puedes empezar por lo que pasó, por lo que hiciste o por lo que evitaste. Escribe sin orden y sin filtro.' };
    }
    if (recurso === 'libre') { await espera(300); return id ? { guardada: true, id: 'demo-guardada' } : { id: 'demo-libre' }; }
    // La misión en sesiones (api/magnaMisionSesiones.mjs), recortada para recorrerla rápido.
    // `?caso=nuevo` en la dirección empieza sin nada; `?caso=formular`, con los tres resúmenes; `?caso=revision`, con la misión de hace más de un mes.
    if (recurso === 'mision') {
      const caso = new URLSearchParams(window.__vlBusqueda()).get('caso');
      if (caso && caso !== casoMision) {
        casoMision = caso;
        hojasMision = [];
        if (caso === 'nuevo') entradas = [];
        if (caso === 'formular') entradas = [['historia', 'Tu abuela cuidaba de un vecino sin decirlo.\nDesde entonces te fijas en quien está solo.'], ['talentos', 'Escuchas a cada parte antes de opinar.\nTe buscan cuando hay un conflicto.'], ['desafio', 'Te duele que en tu equipo nadie escuche a los más jóvenes.']].map(([tipo, texto]) => ({ tipo, texto: `(Ejemplo) ${texto}`, origen: 'persona', fecha: new Date().toISOString() }));
        if (caso === 'revision') entradas = entradas.map((e) => (e.tipo === 'mision' ? { ...e, fecha: new Date(Date.now() - 40 * 86400000).toISOString() } : e));
      }
      if (id) { await espera(400); hojasMision.push({ ...abierta, texto: cuerpo.bloques.filter((b) => b.tipo === 'texto').map((b) => b.valor).join(' ') }); return { guardada: true, id: 'demo-guardada' }; }
      const de = (tipo) => entradas.find((e) => e.tipo === tipo);
      const mision = de('mision');
      const abrir = (extra) => { abierta = extra; return { tipo: 'pregunta', id: `demo-mision-${hojasMision.length}-${extra.tema ?? ''}`, subtexto: null, k: null, de: null, ...extra }; };
      if (!mision) {
        // El cuaderno de misión, recortado: dos sesiones por capítulo (la segunda de historia, opcional). Textos de ejemplo.
        const CAPS = ['historia', 'talentos', 'desafio'];
        const sesion = CAPS.findIndex((e) => !de(e)) + 1;
        if (!sesion) {
          await espera(1500);
          return { tipo: 'formular', fase: 'descubrir', etapa: 'mision', sesion: 4, total: 4, revision: false, lectura: '(Ejemplo) Mi misión debe formularse de tal manera que:\n1. Destaque el reto al que respondo.\n2. Pueda cumplirla de formas muy distintas cada día.', pruebas: ['¿Nace de tu historia o de un capricho?', '¿Admite varias formas de cumplirse?', '¿Te interpela cada día?', '¿Es una misión o un objetivo que se tacha?'], resumenes: CAPS.map((etapa) => ({ etapa, texto: de(etapa).texto })), formulaciones: ['(Ejemplo) Ayudar a que la gente se entienda', '(Ejemplo) Que nadie en mi equipo se quede sin ser escuchado', '(Ejemplo) Devolver la calma donde hay conflicto'] };
        }
        const etapa = CAPS[sesion - 1];
        const SESIONES = {
          historia: [
            { tema: 'personas', titulo: 'Las personas que viven en mí', lectura: '(Ejemplo) Mi historia no es sólo mi historia. Es también la historia de las personas que viven en mí.', pregunta: '¿Quiénes han dejado en ti una huella profunda? Empieza por una.', subtexto: '¿Qué le viste hacer exactamente?', encargo: '(Ejemplo) Estos días, cuando te venga a la cabeza una persona que te marcó, apúntala con una línea.' },
            { tema: 'pais', titulo: 'Mi país y mis raíces', lectura: '(Ejemplo) Cada país tiene unos dones propios y una misión en la historia.', pregunta: '¿Qué hay de excepcional en tu país y en su tradición?', subtexto: '¿Dónde lo has visto de cerca?', opcional: true },
          ],
          talentos: [
            { tema: 'temperamento', titulo: 'Lo que me da mi temperamento', lectura: '(Ejemplo) El sanguíneo es un comunicador nato: sabe reunir a la gente.', pregunta: '¿Qué talentos te da tu temperamento?', subtexto: 'Cuenta una vez concreta en que lo hayas visto.' },
            { tema: 'excelencia', titulo: 'Lo que hago de forma excelente', lectura: '(Ejemplo) Mi misión está donde está mi excelencia.', pregunta: '¿Qué haces de forma excelente?', subtexto: '¿En qué te piden ayuda? Cuenta la última vez.', encargo: '(Ejemplo) Pregunta esta semana a dos o tres personas que te conozcan bien: «¿En qué me has visto aportar algo especial?».' },
          ],
          desafio: [{ tema: 'mundo', titulo: 'Lo que me duele del mundo', lectura: '(Ejemplo) Tu misión nace del contraste entre quién eres y lo que pasa en el mundo.', pregunta: '¿Qué pasa en el mundo que te disgusta profundamente y contra lo que quieres luchar?', subtexto: '¿A quién afecta, en concreto?' }],
        }[etapa];
        const APERTURA = { historia: '(Ejemplo) Para responder a la pregunta «¿Quién soy?» necesito conocer bien mi historia y contemplarla.\nEs mi historia, y no mis caprichos, la que define mi misión.', talentos: '(Ejemplo) Hablar de tus talentos no es orgullo: es humildad, vivir en la verdad sobre ti mismo.' };
        const CIERRE = { historia: { titulo: 'El hilo', lectura: '(Ejemplo) Escribo para conocerme y comprenderme, no para que otros me lean.', pregunta: 'Mira todo lo que has escrito hasta ahora. ¿Qué vuelve una y otra vez en tu historia?', ayuda: 'Si contaras tu historia en cinco líneas, como un drama, ¿qué dirías?' }, talentos: { titulo: 'Mis talentos', lectura: null, pregunta: '¿Cuáles son tus dos o tres talentos?', ayuda: 'Escribe cada uno con un hecho que lo muestre.' }, desafio: { titulo: 'Mi desafío', lectura: null, pregunta: '¿Cuál es el reto cultural o social al que te sientes llamado a responder?', ayuda: 'Di también a quién quieres servir.' } }[etapa];
        const hechas = hojasMision.filter((h) => h.etapa === etapa);
        const saltadas = cuerpo.saltar ?? [];
        const lista = SESIONES.filter((x) => !(x.opcional && saltadas.includes(x.tema)));
        const k = lista.findIndex((x) => !hechas.some((h) => h.tema === x.tema));
        const comun = { fase: 'descubrir', etapa, sesion, total: 4 };
        if (k >= 0) return abrir({ ...comun, encargo: null, opcional: false, ...lista[k], apertura: k === 0 ? APERTURA[etapa] ?? null : null, inicio: !entradas.length && !hojasMision.length, k: k + 1, de: lista.length });
        await espera(1500);
        return { tipo: 'resumen', ...comun, ...CIERRE, dicho: hechas.map((h) => ({ pregunta: h.pregunta, texto: h.texto })), propuesta: '(Ejemplo) Escuchas a cada parte antes de opinar.\nTe buscan cuando hay un conflicto.\nExplicas con calma lo que otros dan por sabido.' };
      }
      if (Date.now() - Date.parse(mision.fecha) > 30 * 86400000) {
        const k = hojasMision.filter((h) => h.etapa === 'revision').length;
        const REVISION = ['Relee tu misión. ¿Sigue diciendo lo que quieres hacer y por quién?', 'Este mes, ¿qué hecho la confirmó o la puso en duda?', '¿Qué corregirías o añadirías?'];
        if (k >= 3) return { tipo: 'formular', fase: 'revision', etapa: 'revision', mision: mision.texto, revision: true, resumenes: [], formulaciones: [] };
        return abrir({ fase: 'revision', etapa: 'revision', mision: mision.texto, pregunta: REVISION[k], k: k + 1, de: 3 });
      }
      await espera(900);
      return abrir({ fase: 'vivir', etapa: 'vivir', mision: mision.texto, pregunta: '(Ejemplo) Esta semana, ¿a quién has ayudado a descubrir de qué es capaz, y a quién has dejado para luego?' });
    }
    if (recurso === 'etiquetas') {
      if (metodo === 'GET') return { disponible: true, etiquetas: ['(Ejemplo) trabajo', '(Ejemplo) familia'] };
      await espera(200);
      return { etiquetas: cuerpo.etiquetas };
    }
    if (recurso === 'reflexiones') {
      const dia = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
      const hoja = (flujo, n, pregunta, texto, extra = {}) => ({ flujo, fecha: dia(n), virtud: null, aspecto: null, pregunta, subtexto: null, bloques: texto, palabras: texto.filter((b) => b.tipo !== 'nota').map((b) => b.valor).join(' ').split(/\s+/).length, segundos: 240, ...extra });
      return { retos: { [dia(1)]: { reto_id: 'HUM-COL-01', texto: '(Ejemplo) Antes de la reunión de la tarde, pregunta a una persona de tu trabajo qué opina y escúchala hasta el final.', persona_id: null }, [dia(2)]: { reto_id: 'HUM-COL-02', texto: null, persona_id: null } }, dias: { [dia(1)]: '(Ejemplo) Te callaste en la reunión y viste que seguías discutiendo por dentro: te pesaba más quedar bien que decir lo que pensabas.' }, reflexiones: [
        hoja('diaria', 1, '(Ejemplo) ¿Qué pasó dentro de ti cuando hoy te tocó ceder?', [{ tipo: 'texto', valor: 'En la reunión propuse otra cosa y no salió. Me callé, pero por dentro seguía discutiendo.' }, { tipo: 'nota', valor: '(Nota de ejemplo) ¿Qué temías que pasara si decías lo que pensabas?' }, { tipo: 'texto', valor: 'Que pensaran que no sé perder. Y un poco es verdad.' }]),
        hoja('virtud', 1, '(Ejemplo) ¿Cuándo te cuesta más reconocer que otro tiene razón?', [{ tipo: 'texto', valor: 'Cuando es alguien más joven que yo y lo dice delante de otros.' }], { virtud: 'humildad', aspecto: 'conocimiento_de_si', ref: 'Q23', origen: 'reserva', etiquetas: ['(Ejemplo) trabajo'] }),
        hoja('virtud', 1, 'Reflexión libre', [{ tipo: 'texto', valor: '(Ejemplo) Hoy he pensado mucho en mi padre. No sé bien por qué, pero quería dejarlo escrito.' }], { virtud: 'libre', origen: 'reserva' }),
        hoja('virtud', 3, PREGUNTA.historia, [{ tipo: 'texto', valor: 'Mi profesor de lengua: leyó mi redacción en clase y desde entonces levanto la mano.' }], { virtud: 'mision', aspecto: 'historia' }),
        hoja('diaria', 2, '(Ejemplo) ¿Qué dejaste hoy sin hacer, y por qué?', [{ tipo: 'texto', valor: 'La llamada pendiente. Me dije que no tenía tiempo, pero lo tuve.' }], { etiquetas: ['(Ejemplo) trabajo', '(Ejemplo) familia'] }),
        hoja('diaria', 40, '(Ejemplo) ¿A quién atendiste hoy de verdad?', [{ tipo: 'texto', valor: 'A mi hermana, media hora sin mirar el móvil.' }]),
      ] };
    }
    if (recurso === 'diaria') {
      if (metodo === 'GET') return { dias: [...diarias], sellado: null }; // el reto se prepara al pedirlo (recurso 'reto')
      if (!id) { await espera(900); return { fecha: cuerpo.fecha, pregunta: '(Ejemplo) ¿Qué pasó dentro de ti cuando hoy te tocó ceder?', subtexto: 'Piensa en un momento concreto del día. Puedes empezar por lo que pasó, por lo que se te pasó por la cabeza o por lo que sentiste. Escribe sin orden y sin filtro.', hecha: diarias.has(cuerpo.fecha) }; }
      await espera(500);
      diarias.add(cuerpo.fecha);
      return { guardada: true, id: 'demo-guardada' };
    }
    // El reto del día personalizado: el primer candidato, «reescrito» de ejemplo y con idea de persona si la hay.
    if (recurso === 'reto') {
      await espera(1800); // lo que tarda el modelo
      const c = cuerpo.candidatos?.[0];
      return { sellado: c ? { fecha: cuerpo.fecha, reto_id: c.id, texto: `(Ejemplo, personalizado) ${c.texto}`, persona_id: null } : null };
    }
    // Los «me gusta» no se guardan en la demostración: siguen en el navegador.
    if (recurso === 'gustan') return metodo === 'GET' ? { disponible: false, gustan: [] } : { gusta: cuerpo.gusta !== false };
    if (recurso === 'cuaderno' && metodo === 'GET') return { entradas, historial_mision: entradas.filter((e) => e.tipo === 'mision') };
    // El filtro de la misión, de mentira: menos de cuatro palabras no es una misión; «aprobar…» parece un objetivo.
    if (recurso === 'cuaderno' && metodo === 'PUT' && id === 'mision') {
      await espera(600);
      const fallo = cuerpo.texto.trim().split(/\s+/).length < 4 ? 'no_es_mision' : /aprobar/i.test(cuerpo.texto) && !cuerpo.aun_asi ? 'parece_objetivo' : null;
      if (fallo) throw Object.assign(new Error(fallo), { codigo: fallo });
    }
    if (recurso === 'cuaderno' && metodo === 'PUT') { const e = { tipo: id, texto: cuerpo.texto.trim(), origen: 'persona', fecha: new Date().toISOString() }; entradas = [e, ...entradas.filter((x) => x.tipo !== id)]; return e; }
    if (recurso === 'cuaderno' && metodo === 'DELETE') { entradas = id ? entradas.filter((x) => x.tipo !== id) : []; return { borrado: id ?? 'todo' }; }
    if (recurso === 'exportar') return { exportado_en: new Date().toISOString(), cuaderno: entradas, versiones: entradas };
    if (recurso === 'profundizar') {
      if (/sin m[ií]|suicid/i.test(cuerpo.texto)) return { riesgo: true, nota: 'Lo que cuentas es importante y no es algo para tratar en este ejercicio.\nSi estás en peligro ahora, llama al 112.\nSi tienes pensamientos de quitarte la vida, llama al 024.' };
      await espera(900); // lo que tarda el modelo
      const NOTAS = ['(Nota de ejemplo) ¿Qué temías que pasara si decías lo que pensabas?', '(Nota de ejemplo) Cuenta un momento concreto de estos días en que te pasó lo mismo.'];
      return { nota: NOTAS[(cuerpo.notas?.length ?? 0) % NOTAS.length], origen: 'ia' };
    }
    if (recurso !== 'sesion') return error(404, 'ruta');

    if (!id) {
      const falta = ORDEN.find((t) => !entradas.some((e) => e.tipo === t));
      if (!falta) return error(409, 'descubrimiento_completo');
      const etapa = ETAPA_DE[falta];
      sesion = { id: 'demo', etapa, tipo: falta, turno: 0, dicho: '' };
      return { sesion: 'demo', etapa, mensajes: [{ autor: 'guion', texto: PREGUNTA[etapa] }], fin: false };
    }
    if (!sesion) return error(404, 'sesion_caducada');
    if (accion === 'confirmar') {
      for (const e of cuerpo.entradas) entradas = [{ ...e, origen: 'sesion', fecha: new Date().toISOString() }, ...entradas.filter((x) => x.tipo !== e.tipo)];
      sesion = null;
      return { guardado: cuerpo.entradas.map((e) => e.tipo), despedida: 'Estos días, cuando te venga a la cabeza una persona o un momento que te marcó, apúntalo con una línea.' };
    }
    if (/sin m[ií]|suicid/i.test(cuerpo.texto)) return { sesion: 'demo', etapa: sesion.etapa, riesgo: true, mensajes: [{ autor: 'guion', texto: 'Lo que cuentas es importante y no es algo para tratar en este ejercicio.\nSi estás en peligro ahora, llama al 112.\nSi tienes pensamientos de quitarte la vida, llama al 024.\nHabla hoy con un profesional de la salud o con alguien de confianza.' }], fin: false };
    await espera(1200); // lo que tarda el modelo
    sesion.turno += 1;
    sesion.dicho = `${sesion.dicho} ${cuerpo.texto}`.trim();
    if (sesion.turno === 1) return { sesion: 'demo', etapa: sesion.etapa, mensajes: [{ autor: 'modelo', texto: 'Cuéntame una escena concreta de eso que dices.' }], fin: false };
    if (sesion.turno === 2 && !['borrador', 'prueba'].includes(sesion.etapa)) return { sesion: 'demo', etapa: sesion.etapa, mensajes: [{ autor: 'guion', texto: '¿Qué cambió en ti a partir de ahí?' }], fin: false };
    const texto = ['borrador', 'prueba'].includes(sesion.etapa) ? cuerpo.texto.trim() : `(Resumen de ejemplo) ${sesion.dicho.slice(0, 160)}`;
    return { sesion: 'demo', etapa: sesion.etapa, mensajes: [{ autor: 'guion', texto: sesion.etapa === 'borrador' ? `Tu borrador, por ahora:\n«${texto}»` : `${texto}\n\n¿Lo ves fiel?` }], fin: true, propuestas: [{ tipo: sesion.tipo, texto }], despedida: null };
  };
}
