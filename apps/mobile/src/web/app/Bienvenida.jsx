import { __tx, __txp } from '../app-i18n/frases.js';
// Onboarding del portal («Bienvenida», /app/bienvenida): una sucesión de pantallas que presentan al
// usuario su resultado, los temperamentos, su virtud-desafío, el carácter, el liderazgo virtuoso y el
// portal. Va «súper limpio»: AppShell oculta la cabecera y la burbuja en esta ruta; aquí solo hay
// barra de progreso, contenido y botones. Es obligatorio: PortalGuard manda aquí a quien no tiene
// `profiles.onboarded_at`, y «Guardar y entrar al portal» lo rellena (account/onboarding.js);
// desde Perfil → Configuración se vuelve a abrir para pruebas.
//
// Orden: Bienvenida → Eres… → Tu punto fuerte → Tu punto débil → Cada temperamento tiene su virtud-desafío
// → tu virtud-desafío
// → Liderar es una cuestión de carácter (qué es el carácter) → si no hay test de carácter, «Crea tu plan
//   de crecimiento personal»: hacerlo ahora (vuelve solo, ver TestCharacter ?desde=onboarding) o más adelante
//   (el test es OPCIONAL) → si lo hay, Así está hoy tu carácter (sus resultados)
// → Ahora, vamos a trabajarlo (puente): la virtud de su primera meta (lib/metas.js: el test si lo ha hecho;
//   si no, su virtud-desafío)
// → La promesa → Tu día a día: hora del reto, hora de la reflexión, día y hora de la formación
//   (las preguntas y el guardado son los de Horarios.jsx de Jose; aquí solo cambia el diseño)
// → Tu vida ahora: las tres preguntas de situación, de un toque (a qué se dedica, si tiene personas a su
//   cargo y con quién vive). Se guardan en la cuenta al terminar (situacion_personal) y filtran los retos
// → Tu entorno: 3 personas OBLIGATORIAS (trabajo, familia, amigos; ENTORNO), cada una con la ficha integrada
//   (CrearFicha integrado, con mini test; en el onboarding no se comparte nada:
//   el resultado avisa de que desde Hoy › Tu entorno podrá enviarle el test); cada una rellena su variable del Camino
//   (persona_trabajo, persona_cercana, persona_descuidada), así que Hoy no las vuelve a preguntar
// → Todo listo: «Entrar al portal» guarda los horarios en preferencias_notificaciones, marca el
//   onboarding y entra al portal.
//
// BIENVENIDA CORTA (23-nov-2026, decisión de producto): el camino al primer reto se queda en cuatro pasos
// — tu resultado (temperamento y virtud-desafío), tu vida ahora (las preguntas de situación), la hora del
// reto y tu primera meta —. Todo lo demás (pantallas explicativas, el test de carácter, los otros horarios
// y las tres personas de Tu entorno) deja de ser obligatorio: el test se ofrece después en Hoy, Tu entorno
// se rellena desde su sección y los horarios desde el perfil. Las pantallas largas NO se han borrado: siguen
// en `pantallas()` y se recuperan poniendo BIENVENIDA_CORTA a false.
//
// ONBOARDING DE MAGNA (dic-2026, decisión de producto): lo que se enseña hoy es `bienvenida/OnboardingMagna.jsx`
// (temperamento con «¿te reconoces?» y cambio a mano → tu virtud → cómo acompaña Magna → espacio privado →
// tu momento del día). Ya no se pregunta la situación (a qué te dedicas, con quién vives). Este fichero pone
// los datos y el guardado; las pantallas de abajo (`pantallas()`) quedan aparcadas, sin borrar: se recuperan
// poniendo BIENVENIDA_MAGNA a false.
//
// Pantallas por tema, rápidas y con poco texto, todo centrado (horizontal y vertical). Sin columnas
// largas, ejemplos plegados ni diagramas. Estilos del portal (Curso 1). Solo barra de progreso, sin
// contador «X de Y».
// Datos de temperamentos y virtudes: guías del perfil (i18n result.profiles) y el paso m1-13c del
// Curso 1 («Los retos de mi temperamento»).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocalLink, useLocalPath, useT } from '../i18n';
import { useSession } from '../account/useSession';
import { fetchLatestCharacter, fetchLatestTemperament, fetchNombreYSexo, saludoBienvenida, saveTemperamentResult } from '../account/account';
import { CHALLENGE_VIRTUE } from '../account/challengeVirtues';
import { claveTemperamento, etapa, resultadoCaracter, virtudConArticulo, VIRTUDES } from '../lib/virtudes.js';
// La pantalla de retos por temperamento del Curso 1 (m1-13c): el onboarding la enseña a todos, así que va aparte
// (el resto de los cursos está en la base de datos, ver formacion/contenidoCursos.js).
import retosTemperamento from '../app-i18n/retosTemperamento.js';
import { guardarPreferencias } from '../account/preferencias';
import { guardarSituacion, guardarVariable, leerSituacion, leerVariables } from '../account/caminoDiario';
import { metaPara } from '../lib/metas.js';
import { CONVIVENCIAS, OCUPACIONES } from '../lib/opcionesReto.js';
import { marcarOnboardingHecho } from '../account/onboarding';
import { DIAS_SEMANA, HORAS_SUGERIDAS, horaValida, normalizar, textoZona, zonaDelDispositivo } from '../lib/preferencias.js';
import { PASOS_HORARIOS, usePreferencias } from './Horarios';
import { usePersonas } from './usePersonas';
import CrearFicha from './personas/CrearFicha';
import { crearPersona } from '../account/personas';
import { TEMP_FEMENINO } from '../lib/personas.js';
import { resultadoManual } from '../lib/bienvenida.js';
import { registrar } from '../account/eventos.js';
import { dejarGuiaPendiente } from '../lib/primerUso.js';
import OnboardingMagna from './bienvenida/OnboardingMagna';
import { GOLD_REF, GOLD_REF_DK, GOLD_DEEP, INK, LINE, MUTED, NAVY, PAPER, TEMP_COLORS, FONT_BODY, FONT_SLAB, botonPrimario, eyebrow, RADIO_PILL, RADIO_BLOQUE, RADIO_CAMPO, ERROR_DK } from './tokens';

// Escala tipográfica única del onboarding: solo dos pesos. Roboto Slab 700 para títulos (h2 34px,
// títulos de caja y énfasis 20px) y Roboto 400 para todo lo demás (texto 20px, cajas 18px, notas
// 16px, etiquetas 12–13px). El eyebrow y los botones son los del portal.
const h2 = { fontFamily: FONT_SLAB, fontSize: 34, fontWeight: 700, color: NAVY, lineHeight: 1.2, margin: '10px 0 24px', textWrap: 'balance' };
const texto = { fontFamily: FONT_BODY, fontSize: 20, fontWeight: 400, lineHeight: 1.75, color: INK, margin: '0 0 22px' };
const separados = { ...texto, margin: '0 0 12px' };
const intro = { ...texto, color: MUTED, margin: '0 0 30px' };
const tituloCaja = { fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, lineHeight: 1.3 };
const enfasis = { ...texto, ...tituloCaja, lineHeight: 1.6 };
const parrafoCaja = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 400, lineHeight: 1.65, color: INK, margin: 0 };
const nota = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 400, color: MUTED };
const mini = { fontFamily: FONT_BODY, fontSize: 12, fontWeight: 400, letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTED };

const TEMP_NOMBRE = { COL: __tx("Colérico"), MEL: __tx("Melancólico"), SAN: __tx("Sanguíneo"), FLE: __tx("Flemático") };


// «Los retos de mi temperamento» (Curso 1, m1-13c): qué virtud facilita y cuál dificulta cada
// temperamento, con sus ejemplos, y cómo compensa el secundario.
const RETOS = retosTemperamento ?? {};

// Intro breve de cada uno de los 12 perfiles. Redactadas a partir de la «fortaleza» de cada guía.
// Sin adjetivos con género. PENDIENTE de revisión por Formación.
const INTRO_PERFIL = {
  COL: __tx("Tu temperamento te orienta a la acción. Te mueven los retos y los resultados, y tienes un don natural para organizar y dirigir."),
  'COL-MEL': __tx("Unes la energía para actuar con una sensibilidad profunda. Te mueven los resultados, pero quieres alcanzarlos bien y con sentido."),
  'COL-SAN': __tx("Unes el impulso de la acción con el cariño por las personas. Consigues resultados y, a la vez, sabes cuidar las relaciones."),
  MEL: __tx("Tu temperamento te orienta a las ideas. Tienes un mundo interior rico, un espíritu creativo y el deseo de hacer las cosas de forma perfecta."),
  'MEL-COL': __tx("Tu sensibilidad te permite soñar en grande y tu energía te empuja a convertir esos sueños en realidad."),
  'MEL-FLE': __tx("Tienes sensibilidad, creatividad y deseo de perfección, y a la vez una mirada serena y práctica que te mantiene con los pies en la tierra."),
  SAN: __tx("Tu temperamento te orienta a las personas. Tienes facilidad para comunicarte y transmites calidez y alegría de vivir."),
  'SAN-COL': __tx("Te importan las personas y quieres hacerlas felices, y a la vez tienes empuje para actuar y lograr resultados."),
  'SAN-FLE': __tx("Te importan las personas y quieres hacerlas felices, y a la vez tienes una mirada serena y racional que da equilibrio a tu vida."),
  FLE: __tx("Tu temperamento te orienta a la paz. Tienes serenidad, sentido práctico y una mirada objetiva que te ayuda a resolver problemas y a unir a los demás."),
  'FLE-MEL': __tx("Tienes serenidad y sentido práctico, y a la vez una sensibilidad profunda que te impulsa a soñar en grande."),
  'FLE-SAN': __tx("Tienes serenidad y sentido práctico, y a la vez un gran cariño por las personas que te ayuda a crear buenas relaciones.")
};

// Nombre del perfil en femenino (las guías solo lo dan en masculino).
const PERFIL_FEMENINO = {
  COL: __tx("La ejecutora"), 'COL-MEL': __tx("La ejecutora contemplativa"), 'COL-SAN': __tx("La ejecutora amable"),
  MEL: __tx("La soñadora"), 'MEL-COL': __tx("La soñadora ejecutora"), 'MEL-FLE': __tx("La soñadora pragmática"),
  SAN: __tx("La comunicadora"), 'SAN-COL': __tx("La comunicadora atenta"), 'SAN-FLE': __tx("La comunicadora reservada"),
  FLE: __tx("La mediadora"), 'FLE-MEL': __tx("La mediadora contemplativa"), 'FLE-SAN': __tx("La mediadora amable")
};

// Punto fuerte y punto débil de cada perfil en una frase corta (pantalla «Eres…»). Resumidos de la
// «fortaleza» y la «debilidad» de cada guía. PENDIENTE de revisión por Formación.
const PUNTOS = {
  COL: [__tx("Tienes energía y entusiasmo, te mueven la acción y los logros, y se te da bien gestionar."), __tx("Te centras tanto en la actividad y los resultados que descuidas a las personas y tu propio crecimiento.")],
  'COL-MEL': [__tx("Abordas las tareas con energía y, a la vez, con sensibilidad y una mente creativa."), __tx("Puedes servirte de las personas en lugar de servirles, y tu lado introspectivo puede hacer que te olvides de ellas.")],
  'COL-SAN': [__tx("Haces las cosas con eficacia y, a la vez, construyes buenas relaciones con los demás."), __tx("Tu impulso puede llevarte al activismo sin rumbo, y te ocupas más de los demás que de conocerte.")],
  MEL: [__tx("Tienes un espíritu contemplativo, original y creativo, y buscas la perfección en todo."), __tx("Te dan miedo la acción, la incertidumbre y el riesgo.")],
  'MEL-COL': [__tx("Sueñas en grande y tienes la energía para convertir esos sueños en una misión."), __tx("Tiendes a encerrarte en ti y a olvidarte de los demás, o a utilizarlos en lugar de servirles.")],
  'MEL-FLE': [__tx("Unes sensibilidad, creatividad y deseo de perfección con sentido práctico."), __tx("Te da miedo actuar y equivocarte, así que te cuesta tomar la iniciativa.")],
  SAN: [__tx("Te comunicas con facilidad y transmites calidez y alegría de vivir."), __tx("Empiezas muchas cosas y te cuesta terminarlas: siempre buscas algo nuevo.")],
  'SAN-COL': [__tx("Te importan las personas y sabes cuidar las relaciones, y además tienes empuje para lograr resultados."), __tx("Conoces mejor a los demás que a ti, y tu impulso puede llevarte a un activismo ciego.")],
  'SAN-FLE': [__tx("Creas buenas relaciones con facilidad, y tu lado sereno y racional da coherencia a tu vida."), __tx("Vives mucho en el presente y te cuesta soñar con posibilidades más grandes.")],
  FLE: [__tx("Tienes serenidad, sentido práctico y precisión: resuelves problemas y unes a las personas."), __tx("Buscas la seguridad y nunca vas a contracorriente.")],
  'FLE-MEL': [__tx("Tienes los pies en la tierra y, a la vez, una sensibilidad que te impulsa a soñar en grande."), __tx("El miedo a equivocarte y a la imperfección te frena a la hora de actuar.")],
  'FLE-SAN': [__tx("Tu serenidad da coherencia a tu vida y se te dan bien las relaciones con los demás."), __tx("Te cuesta soñar y vives tanto en el presente que pierdes la visión a largo plazo.")]
};

// Rasgos del punto fuerte y del punto débil de cada perfil (2–3 palabras clave), sacados de la
// «fortaleza» y la «debilidad» de cada guía. Dan estructura sin añadir texto. PENDIENTE de revisión.
const RASGOS = {
  COL: [[__tx("Energía y entusiasmo"), __tx("Orientación a la acción"), __tx("Capacidad de gestión")], [__tx("Activismo"), __tx("Descuidar a las personas"), __tx("Descuidar tu crecimiento")]],
  'COL-MEL': [[__tx("Energía para actuar"), __tx("Sensibilidad profunda"), __tx("Mente creativa")], [__tx("Servirte de las personas"), __tx("Encerrarte en ti")]],
  'COL-SAN': [[__tx("Eficacia"), __tx("Cariño por las personas"), __tx("Buenas relaciones")], [__tx("Activismo sin rumbo"), __tx("Poco autoconocimiento")]],
  MEL: [[__tx("Contemplación"), __tx("Creatividad"), __tx("Búsqueda de la perfección")], [__tx("Miedo a la acción"), __tx("Miedo a la incertidumbre"), __tx("Aversión al riesgo")]],
  'MEL-COL': [[__tx("Soñar en grande"), __tx("Sensibilidad"), __tx("Fuerza para lograrlo")], [__tx("Ensimismamiento"), __tx("Utilizar a los demás")]],
  'MEL-FLE': [[__tx("Sensibilidad"), __tx("Creatividad"), __tx("Sentido práctico")], [__tx("Miedo a la acción"), __tx("Falta de iniciativa")]],
  SAN: [[__tx("Comunicación"), __tx("Calidez"), __tx("Alegría de vivir")], [__tx("Poca constancia"), __tx("Dejar las cosas a medias")]],
  'SAN-COL': [[__tx("Amor por las personas"), __tx("Buenas relaciones"), __tx("Empuje para actuar")], [__tx("Poco autoconocimiento"), __tx("Activismo ciego")]],
  'SAN-FLE': [[__tx("Amor por las personas"), __tx("Serenidad"), __tx("Coherencia")], [__tx("Vivir solo el presente"), __tx("Miedo a soñar")]],
  FLE: [[__tx("Serenidad"), __tx("Sentido práctico"), __tx("Mediación")], [__tx("Buscar la seguridad"), __tx("No arriesgar")]],
  'FLE-MEL': [[__tx("Realismo"), __tx("Precisión"), __tx("Soñar en grande")], [__tx("Miedo a equivocarte"), __tx("Miedo a la imperfección")]],
  'FLE-SAN': [[__tx("Serenidad"), __tx("Coherencia"), __tx("Buenas relaciones")], [__tx("Miedo a soñar"), __tx("Poca visión a largo plazo")]]
};


// Las tres personas del onboarding: grupo de la ficha y variable del Camino que rellenan.
const ENTORNO = [
{ grupo: 'trabajo', variable: 'persona_trabajo', titulo: __tx("Alguien de tu trabajo") },
{ grupo: 'familia', variable: 'persona_cercana', titulo: __tx("Alguien de tu familia") },
{ grupo: 'amigos', variable: 'persona_descuidada', titulo: __tx("Un amigo") }];


const nombreVirtudDe = (clave) => (VIRTUDES.find((v) => v.clave === clave)?.nombre ?? clave).toLowerCase();
const preguntaDirige = (ocupacion) => ['estudio', 'trabajo'].includes(ocupacion);

// «EL COMUNICADOR ATENTO» → «El comunicador atento».
const capitalizar = (s) => s ? s.charAt(0) + s.slice(1).toLowerCase() : '';
const nombrePerfil = (d) => d.sexo === 'mujer' && PERFIL_FEMENINO[d.clave] || capitalizar(d.perfil?.name);

/* ─── Piezas ─── */

const fondoChip = 'rgba(244,241,234,0.7)';

// Etiqueta pequeña de temperamento: «TEMPERAMENTO PRINCIPAL ● Colérico».
function EtiquetaTemp({ temp, rol }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 17, fontWeight: 400, color: NAVY, padding: '8px 14px', background: fondoChip, borderRadius: RADIO_PILL }}>
      <span style={mini}>{rol}</span>
      <span style={{ width: 10, height: 10, borderRadius: '50%', background: TEMP_COLORS[temp] }} />
      {TEMP_NOMBRE[temp]}
    </span>);

}

// Fila de etiquetas centradas (rasgos, virtudes).
function Chips({ items, marca }) {
  return (
    <div className="vl-onb-serie" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
      {items.map((t) =>
      <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 17, fontWeight: 400, color: NAVY, padding: '8px 14px', background: fondoChip, borderRadius: RADIO_PILL }}>
          {marca && <span style={{ ...tituloCaja, fontSize: 17, color: GOLD_REF_DK }}>{marca === '+' ? '✓' : marca}</span>}
          {t}
        </span>
      )}
    </div>);

}

// Acento superior: raya corta (45px), centrada sobre la caja o, si el texto va a la izquierda,
// a 20px del borde izquierdo.
const Acento = ({ color = GOLD_REF, izquierda = false }) =>
<span aria-hidden style={{ position: 'absolute', top: 0, width: 45, height: 3, background: color, ...(izquierda ? { left: 20 } : { left: '50%', transform: 'translateX(-50%)' }) }} />;


// Caja de un temperamento en «Los otros temperamentos»: nombre, foco y definición.
function CajaTemperamento({ temp }) {
  return (
    <div style={{ position: 'relative', background: PAPER, padding: '22px 20px 20px', minWidth: 0, textAlign: 'left', borderRadius: RADIO_BLOQUE }}>
      <Acento color={TEMP_COLORS[temp]} izquierda />
      <div style={tituloCaja}>{TEMP_NOMBRE[temp]}</div>
      <div style={nota}>{__tx(__tx("Orientado a"))} {TEMP_FOCO[temp].toLowerCase()}</div>
      <p style={{ ...parrafoCaja, margin: '10px 0 0' }}>{TEMP_DEF[temp]}</p>
    </div>);

}

// Pantalla de un temperamento propio (principal o secundario): todo lo suyo, ordenado.
function FichaPropia({ temp }) {
  const fd = RETOS.facilita_dificulta?.[temp];
  return (
    <>
      <div className="vl-onb-serie" style={{ display: 'flex', justifyContent: 'center', margin: '0 0 28px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, ...nota, color: NAVY, padding: '6px 12px', background: fondoChip, borderRadius: RADIO_PILL }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: TEMP_COLORS[temp] }} />{__tx(__tx("Orientado a"))} 
          {TEMP_FOCO[temp].toLowerCase()}
        </span>
      </div>
      <p style={{ ...texto, margin: '0 0 32px' }}>{TEMP_DEF[temp]}</p>
      {fd &&
      <div className="vl-onb-serie vl-onb-rejilla" style={{ display: 'grid', gap: 18, maxWidth: 640, width: '100%', margin: '0 auto' }}>
          {[['+', __tx("Te resulta fácil"), fd.facilita], ['−', __tx("Te cuesta"), fd.dificulta]].map(([sg, t, v]) =>
        <div key={t} style={{ position: 'relative', background: PAPER, padding: '20px 20px 16px', borderRadius: RADIO_BLOQUE }}>
              <Acento />
              <div style={mini}>{sg} {t}</div>
              <div style={{ ...tituloCaja, marginTop: 4 }}>{v.charAt(0).toUpperCase() + v.slice(1)}</div>
            </div>
        )}
        </div>
      }
    </>);

}

// Sí sin color (borde LINE) y No con el estilo de «Continuar» (dorado), los dos del mismo tamaño.
const botonAnterior = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: MUTED, background: 'none', border: `1px solid ${LINE}`, borderRadius: RADIO_PILL, padding: '14px 24px', cursor: 'pointer' };
const botonSiguiente = { ...botonPrimario, fontSize: 19, padding: '18px 40px' };


// Botón de opción (horas, días): sin color y, elegido, en dorado como «Continuar».
function OpcionHorario({ activa, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa} className="vl-onb-opcion" style={{
      fontFamily: FONT_BODY, fontSize: 18, fontWeight: 400, minWidth: 92, padding: '12px 18px', cursor: 'pointer', borderRadius: RADIO_PILL,
      color: activa ? '#fff' : NAVY, background: activa ? GOLD_REF : 'none', border: `1px solid ${activa ? GOLD_REF : LINE}`
    }}>{children}</button>);

}

// Una pregunta de «Tu día a día»: horas sugeridas, otra hora a mano y, en la formación, el día.
function PasoHorario({ paso, prefs, setPrefs }) {
  const cambiar = (campo, v) => setPrefs((x) => ({ ...x, [campo]: v }));
  return (
    <>
      {paso.conDia &&
      <>
          <div style={{ ...mini, marginBottom: 12 }}>{__tx(__tx("El día"))}</div>
          <div className="vl-onb-serie" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 30 }}>
            {DIAS_SEMANA.map((nombre, i) =>
          <OpcionHorario key={nombre} activa={prefs.dia_formacion === i + 1} onClick={() => cambiar('dia_formacion', i + 1)}>{nombre}</OpcionHorario>
          )}
          </div>
          <div style={{ ...mini, marginBottom: 12 }}>{__tx(__tx("A las"))}</div>
        </>
      }
      <div className="vl-onb-serie" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
        {HORAS_SUGERIDAS[paso.campo].map((h) =>
        <OpcionHorario key={h} activa={prefs[paso.campo] === h} onClick={() => cambiar(paso.campo, h)}>{h}</OpcionHorario>
        )}
      </div>
      <label htmlFor={`onb-${paso.campo}`} style={{ ...mini, display: 'block', margin: '24px 0 10px' }}>{__tx(__tx("O elige otra hora"))}</label>
      <div>
        <input id={`onb-${paso.campo}`} type="time" step={300} value={prefs[paso.campo]}
        onChange={(e) => {if (horaValida(e.target.value)) cambiar(paso.campo, e.target.value);}}
        style={{ fontFamily: FONT_BODY, fontSize: 20, padding: '10px 14px', borderRadius: RADIO_CAMPO, border: `1px solid ${LINE}`, color: INK, background: PAPER, textAlign: 'center' }} />
      </div>
      <p style={{ ...nota, margin: '24px 0 0' }}>{__tx(__tx("Hora de"))} {textoZona(prefs.zona_horaria)}{__tx(__tx(". Podrás cambiarlo cuando quieras desde tu perfil."))}</p>
    </>);

}

/* ─── Barras de carácter (pantalla resultado-caracter) ─── */

function BarrasCaracter({ valores, desafio, etiqueta = __tx("Tu desafío") }) {
  const ordenadas = VIRTUDES.map((v) => ({ ...v, valor: Math.round(valores[v.clave] ?? 0), esDesafio: v.clave === desafio })).
  sort((a, b) => b.valor - a.valor);
  return (
    <div className="vl-onb-barras" style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 520, width: '100%', margin: '0 auto' }}>
      {ordenadas.map((v, i) => {
        const e = etapa(v.valor);
        const color = v.esDesafio ? GOLD_REF : NAVY;
        const bgTrack = v.esDesafio ? 'rgba(165,139,38,0.12)' : 'rgba(27,42,74,0.07)';
        return (
          <div key={v.clave} className="vl-onb-barra-fila" style={{ animationDelay: `${200 + i * 120}ms` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span style={{ fontFamily: FONT_SLAB, fontSize: 17, fontWeight: 700, color: v.esDesafio ? GOLD_DEEP : NAVY }}>
                {v.nombre}
                {v.esDesafio && <span style={{ fontFamily: FONT_BODY, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: GOLD_REF_DK, marginLeft: 10, verticalAlign: 'middle' }}>{etiqueta}</span>}
              </span>
              <span style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: 600, color: v.esDesafio ? GOLD_DEEP : INK }}>{v.valor} %</span>
            </div>
            <div style={{ position: 'relative', height: 10, background: bgTrack, overflow: 'hidden' }}>
              <div className="vl-onb-barra-relleno" style={{ height: '100%', background: color, '--bar-w': `${v.valor}%` }} />
            </div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, marginTop: 4 }}>{e.texto}</div>
          </div>);

      })}
    </div>);

}

/* ─── Datos ─── */

function useDatos() {
  const session = useSession();
  const { t } = useT();
  const [nombre, setNombre] = useState('');
  const [sexo, setSexo] = useState(null);
  const [fila, setFila] = useState(undefined);
  const [caracter, setCaracter] = useState(undefined); // fila del último test de carácter, o null
  const [vuelta, setVuelta] = useState(0); // sube para volver a leer (tras elegir el temperamento a mano)
  const user = session?.user;

  useEffect(() => {
    if (!user) return undefined;
    let vivo = true;
    fetchNombreYSexo(user).then((x) => {if (vivo) {setNombre(x.nombre);setSexo(x.sexo);}}).catch(() => {});
    fetchLatestTemperament().then((r) => {if (vivo) setFila(r ?? null);}).catch(() => {if (vivo) setFila(null);});
    fetchLatestCharacter().then((r) => {if (vivo) setCaracter(r ?? null);}).catch(() => {if (vivo) setCaracter(null);});
    return () => {vivo = false;};
  }, [user, vuelta]);

  const r = fila?.result;
  const clave = claveTemperamento(r) ?? ([r?.primario, r?.secundario].filter(Boolean).join('-') || null);
  const [primario = null, secundario = null] = clave ? clave.split('-') : [];
  const perfil = clave ? t(`result.profiles.${clave}`) : null;
  const desafio = clave ? t(`result.challenge_defs.${CHALLENGE_VIRTUE[clave]}`) : null;
  const resultado = resultadoCaracter(caracter?.result);
  return {
    cargando: fila === undefined || caracter === undefined,
    recargar: () => setVuelta((n) => n + 1),
    manual: r?.origen === 'manual',
    nombre, sexo, clave, primario, secundario,
    tieneCaracter: Boolean(caracter),
    caracter: resultado,
    // La meta de su primer ciclo: con test, la virtud más baja; sin test, su virtud-desafío (lib/metas.js).
    meta: clave ? metaPara({ clave, valores: resultado?.valores ?? null }) : null,
    perfil: perfil && typeof perfil === 'object' ? perfil : null,
    desafio: desafio && typeof desafio === 'object' ? desafio : null
  };
}

/* ─── Pantallas ─── */

// Con la bienvenida corta solo se enseñan estas pantallas, en este orden; la última cierra el onboarding.
const BIENVENIDA_MAGNA = true;
const BIENVENIDA_CORTA = true;
const PANTALLAS_CORTAS = ['falta-temperamento', 'resultado', 'situacion-ocupacion', 'situacion-dirige', 'situacion-convivencia', 'horario-hora_reto', 'a-trabajar'];
function acortar(lista) {
  const cortas = PANTALLAS_CORTAS.map((id) => lista.find((p) => p.id === id)).filter(Boolean);
  // Sin test de temperamento solo queda la pantalla que lleva a hacerlo.
  if (cortas[0]?.id === 'falta-temperamento') return [cortas[0]];
  return cortas.map((p, i) => i === cortas.length - 1 ? { ...p, final: true } : p);
}

// r: respuesta a «¿Conoces los temperamentos?» { temperamentos }: null (sin responder) · true · false.
// responder(clave, bool) guarda la respuesta y avanza.
// h: horarios { prefs, setPrefs } (null mientras se cargan).
// Una persona del entorno ya hecha (al volver atrás o al regresar al onboarding): no se repite el test.
function FichaHecha({ hecha, onContinuar, onCambiar }) {
  const { nombre } = hecha.datos;
  const prim = hecha.estimacion?.primario;
  return (
    <div style={{ textAlign: 'center' }}>
      <p style={texto}>
        {prim ? <>{__tx(__tx("Ya tienes a"))} {nombre}: parece una persona {TEMP_FEMENINO[prim]}.</> : <>{__tx(__tx("Ya tienes a"))} {nombre}.</>}
      </p>
      <button type="button" className="vl-onb-cta" onClick={onContinuar} style={botonSiguiente}>{__tx(__tx("Continuar"))} 
        <span className="vl-onb-flecha" aria-hidden>→</span>
      </button>
      <div style={{ marginTop: 14 }}>
        <button type="button" onClick={onCambiar} style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, background: 'none', border: 'none', padding: '6px 10px', cursor: 'pointer', textDecoration: 'underline' }}>{__tx(__tx("Elegir a otra persona"))}

        </button>
      </div>
    </div>);

}

// e: tu entorno { pendientes, user, menor, fichas, guardarBorrador, alTerminarFicha, cambiarFicha, avanzar, volver }
//    (pendientes = grupos de ENTORNO aún sin persona; fichas = lo hecho en cada grupo, solo en este navegador).
function pantallas(d, r, responder, h, e, s) {
  const lista = [];

  lista.push({
    id: 'bienvenida', eyebrow: __tx("Bienvenida"),
    cuerpo:
    <>
        <h2 style={h2}>{saludoBienvenida(d.nombre, d.sexo)}</h2>
        <p style={separados}>{__tx(__tx("Acabas de empezar tu camino: conocerte mejor para crecer en virtud."))}</p>
        <p style={separados}>{__tx(__tx("Al hacer el test diste el primer paso."))}</p>
        <p style={separados}>{__tx(__tx("Ahora vas a entender lo que dice de ti y lo que puedes llegar a ser."))}</p>
      </>

  });

  // Sin test de temperamento no se puede seguir: el portal entero parte de él.
  if (!d.primario) {
    lista.push({
      id: 'falta-temperamento', eyebrow: __tx("Tu resultado"),
      test: { ruta: '/tests/temperamento', texto: __tx("Hacer el test de temperamento") },
      cuerpo:
      <>
          <h2 style={h2}>{__tx(__tx("Primero, descubre tu temperamento"))}</h2>
          <p style={texto}>{__tx(__tx("Todo empieza conociéndote a ti. Haz el test de temperamento y vuelve aquí para seguir."))}</p>
        </>

    });
    return BIENVENIDA_CORTA ? acortar(lista) : lista;
  } else {
    const p = d.primario;
    const s = d.secundario;

    lista.push({
      id: 'resultado', eyebrow: __tx("Eres"),
      cuerpo:
      <>
          <h2 style={{ ...h2, margin: '10px 0 28px' }}>{nombrePerfil(d)}</h2>
          <div className="vl-onb-serie" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            <EtiquetaTemp temp={p} rol={__tx("Temperamento principal")} />
            {s && <EtiquetaTemp temp={s} rol={__tx("Temperamento secundario")} />}
          </div>
          {INTRO_PERFIL[d.clave] && <p style={{ ...texto, margin: '34px 0 0' }}>{INTRO_PERFIL[d.clave]}</p>}
          {/* En la bienvenida corta la virtud-desafío va aquí mismo, no en pantallas aparte. */}
          {BIENVENIDA_CORTA && d.desafio?.name &&
        <>
              <p style={{ ...enfasis, margin: '26px 0 6px' }}>{__tx(__tx("Tu virtud-desafío es la"))} {d.desafio.name.toLowerCase()}.</p>
              <p style={{ ...texto, color: MUTED, margin: 0 }}>{d.desafio.def}</p>
            </>
        }
        </>

    });

    if (PUNTOS[d.clave]) {
      lista.push({
        id: 'punto-fuerte', eyebrow: __tx("Tu punto fuerte"),
        cuerpo:
        <>
            <h2 style={h2}>{PUNTOS[d.clave][0]}</h2>
            {RASGOS[d.clave] && <Chips items={RASGOS[d.clave][0]} marca="+" />}
          </>

      });
      lista.push({
        id: 'punto-debil', eyebrow: __tx("Tu punto débil"),
        cuerpo:
        <>
            <h2 style={h2}>{PUNTOS[d.clave][1]}</h2>
            {RASGOS[d.clave] && <Chips items={RASGOS[d.clave][1]} marca="−" />}
          </>

      });
    }

    {
      lista.push({
        id: 'que-es-desafio', eyebrow: __tx("La virtud-desafío"),
        cuerpo:
        <>
            <h2 style={h2}>{__tx(__tx("Cada temperamento tiene su virtud-desafío"))}</h2>
            {/* Todo el contenido en una sola caja (misma caja que el resto del onboarding: blanca con raya arriba). */}
            <div className="vl-onb-serie" style={{ position: 'relative', background: PAPER, padding: '30px 28px 26px', maxWidth: 640, width: '100%', margin: '0 auto', textAlign: 'left' }}>
              <Acento izquierda />
              <p style={{ ...intro, margin: '0 0 22px' }}>{__tx(__tx("Es la virtud que más te cuesta por tu forma de ser."))}</p>
              <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
                {['COL', 'MEL', 'SAN', 'FLE'].map((k) =>
              <p key={k} style={{ ...parrafoCaja, margin: 0 }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: TEMP_COLORS[k], marginRight: 8 }} />
                    <span style={tituloCaja}>{TEMP_NOMBRE[k]}</span>{__tx(__tx(": le cuesta"))} {RETOS.facilita_dificulta?.[k]?.dificulta}
                  </p>
              )}
              </div>
              <p style={{ ...parrafoCaja, color: MUTED }}>{__tx(__tx("Tu temperamento secundario puede ayudarte o no. Por eso tu virtud-desafío depende de tu combinación."))}</p>
            </div>
            {d.desafio?.name && <p style={{ ...enfasis, margin: '28px 0 0' }}>{__tx(__tx("Tu virtud-desafío es la"))} {d.desafio.name.toLowerCase()}.</p>}
          </>

      });
    }

    if (d.desafio?.name) {
      lista.push({
        id: 'desafio', eyebrow: __tx("Tu virtud-desafío"),
        cuerpo:
        <>
            <h2 style={h2}>{d.desafio.name}</h2>
            <p style={texto}>{d.desafio.def}</p>
          </>

      });
    }
  }

  lista.push({
    id: 'liderazgo', eyebrow: __tx("Liderazgo virtuoso"),
    cuerpo:
    <>
        <h2 style={h2}>{__tx(__tx("Liderar es una cuestión de carácter"))}</h2>
        <p style={texto}>{__tx(__tx("No depende de tu temperamento, sino de tus virtudes. Y las virtudes se aprenden."))}</p>
        <p style={texto}>{__tx(__tx("El carácter es el conjunto de virtudes que vas forjando con tus actos: hábitos que se adquieren con la práctica. No naces con él; lo construyes tú."))}</p>
        <p style={enfasis}>{__tx(__tx("Tu temperamento es tu punto de partida. Tu carácter decide hasta dónde llegas."))}</p>
      </>

  });

  // El test de carácter es opcional: se ofrece aquí y se puede dejar para más adelante. Sin él, la primera
  // meta es la virtud-desafío; con él, la virtud más baja. PENDIENTE de revisión (textos propios).
  if (!d.tieneCaracter) {
    lista.push({
      id: 'plan', eyebrow: __tx("Tu carácter"),
      plan: { ruta: '/tests/caracter?desde=onboarding' },
      cuerpo:
      <>
          <h2 style={h2}>{__tx(__tx("Crea tu plan de crecimiento personal"))}</h2>
          <p style={texto}>{__tx(__tx("El test de carácter mide cuánto has desarrollado cada virtud. Con él, tu plan empieza por la que más lo necesita."))}</p>
          <p style={{ ...texto, color: MUTED }}>{__tx(__tx("Si lo dejas para más adelante, empezarás por tu virtud-desafío."))}</p>
        </>

    });
  }

  // Los resultados del test de carácter (igual que se enseñan los del temperamento).
  const meta = d.meta;
  const pctMeta = meta && d.caracter ? d.caracter.valores[meta.virtud] : null;
  if (d.caracter) {
    lista.push({
      id: 'resultado-caracter', eyebrow: __tx("Tu carácter"),
      cuerpo:
      <>
          <h2 style={h2}>{__tx(__tx("Así está hoy tu carácter"))}</h2>
          <p style={intro}>{__tx(__tx("Es el resultado de tu test: cuánto has desarrollado cada virtud."))}</p>
          <BarrasCaracter valores={d.caracter.valores} desafio={meta?.virtud} etiqueta={meta?.esDesafio ? __tx("Tu desafío") : __tx("Tu meta")} />
          {pctMeta != null &&
        <p style={{ ...enfasis, marginTop: 26 }}>
              {meta.esDesafio ?
          <>{__tx(__tx("Tu virtud-desafío,"))} {virtudConArticulo(meta.virtud)}{__tx(__tx(", está al"))} {Math.round(pctMeta)} {__tx(__tx("%. Es la que vas a trabajar."))}</> :
          <>{__tx(__tx("Hoy tu virtud menos desarrollada es"))} {virtudConArticulo(meta.virtud)}{__tx(__tx(": está al"))} {Math.round(pctMeta)} {__tx(__tx("%. Es la que vas a trabajar."))}</>}
            </p>
        }
        </>

    });
  }

  // Puente entre los resultados y la promesa: ahora toca trabajarlo. PENDIENTE de revisión (texto propio).
  {
    const desafio = meta?.virtud ?? null;
    lista.push({
      id: 'a-trabajar', eyebrow: __tx("Tu camino"),
      cuerpo:
      <>
          <h2 style={{ ...h2, margin: '10px 0 10px' }}>{__tx(__tx("Ahora, vamos a trabajarlo"))}</h2>
          <p style={{ ...texto, color: MUTED, margin: '0 0 6px' }}>{__tx(__tx("Tu primer ciclo será"))}</p>
          {/* Qué vas a trabajar, en grande. */}
          <p style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 48, lineHeight: 1.1, color: NAVY, margin: '0 0 26px', textWrap: 'balance' }}>
            {desafio ? nombreVirtudDe(desafio).replace(/^./, (c) => c.toUpperCase()) : __tx("Tu virtud-desafío")}
          </p>
          <p style={{ ...tituloCaja, margin: '0 0 4px' }}>{__tx(__tx("Por qué"))}</p>
          <p style={texto}>
            {meta && !meta.esDesafio ?
          <>{__tx(__tx("Según tu test de carácter, es la virtud que tienes menos desarrollada: está al"))} {Math.round(pctMeta)} %.</> :
          <>{__tx(__tx("Es tu virtud-desafío, la que más te cuesta por tu temperamento"))}{pctMeta != null ? <>{__tx(__tx(", y en tu test de carácter está al"))} {Math.round(pctMeta)} %</> : null}.</>}
          </p>
          <p style={{ ...tituloCaja, margin: '0 0 4px' }}>{__tx(__tx("Cómo"))}</p>
          <p style={texto}>{__tx(__tx("Un reto cada mañana, un examen cada noche y tus propios hábitos."))}

        </p>
          <p style={{ ...enfasis, marginTop: 10 }}>{__tx(__tx("Día a día, tu carácter crece."))}</p>
        </>

    });
  }

  // La promesa: un método para forjar el carácter, no un catálogo de secciones.
  // PENDIENTE de revisión (textos propios).
  lista.push({
    id: 'promesa', eyebrow: __tx("Lo que vas a encontrar aquí"),
    cuerpo:
    <>
        <h2 style={h2}>{__tx(__tx("Un camino para forjar tu carácter"))}</h2>
        <div className="vl-onb-serie" style={{ display: 'grid', gap: 16, marginTop: 8 }}>
          {[
        [__tx("Entender"), __tx("Conoce tu temperamento y tus virtudes.")],
        [__tx("Contemplar"), __tx("Mírate con verdad y descubre qué te falta.")],
        [__tx("Practicar"), __tx("Retos diarios en tu vida real.")],
        [__tx("Convertirlo en hábito"), __tx("La virtud crece con la repetición.")]].
        map(([t, x], i) =>
        <div key={t} style={{ position: 'relative', background: PAPER, padding: '20px 22px 16px', borderRadius: RADIO_BLOQUE }}>
              <Acento />
              <div style={tituloCaja}><span style={{ color: GOLD_REF_DK }}>{i + 1}.</span> {t}</div>
              <p style={{ ...parrafoCaja, margin: '4px 0 0' }}>{x}</p>
            </div>
        )}
        </div>
        <p style={{ ...enfasis, marginTop: 34 }}>{__tx(__tx("Tu temperamento no cambia. Tu carácter, sí."))}</p>
        <p style={{ ...texto, color: MUTED, margin: '8px 0 0' }}>{__tx(__tx("Vamos a prepararlo: dinos cuándo te viene mejor."))}</p>
      </>

  });

  // Tu día a día (configuración de horarios de Jose): una pregunta por pantalla.
  if (h.prefs) {
    PASOS_HORARIOS.forEach((paso) => {
      lista.push({
        id: `horario-${paso.campo}`, eyebrow: __tx("Tu día a día"),
        cuerpo:
        <>
            <h2 style={{ ...h2, margin: '10px 0 14px' }}>{paso.pregunta}</h2>
            <p style={intro}>{paso.apoyo}</p>
            <PasoHorario paso={paso} prefs={h.prefs} setPrefs={h.setPrefs} />
          </>

      });
    });
  }

  // Tu vida ahora: las tres preguntas de situación, de un toque cada una (se avanza respondiendo). Con ellas
  // se filtran los retos: el ámbito profesional solo para quien estudia o trabaja, y las variantes con
  // condiciones (dirige personas, tiene hijos, vive en pareja). PENDIENTE de revisión (eyebrow propio).
  if (s) {
    const pregunta = (id, titulo, opciones, valor, elegir) => lista.push({
      id: `situacion-${id}`, eyebrow: __tx("Tu vida ahora"), pregunta: true,
      cuerpo:
      <>
          <h2 style={{ ...h2, margin: '10px 0 26px' }}>{titulo}</h2>
          <div className="vl-onb-serie" role="group" aria-label={titulo} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            {opciones.map(([v, etiqueta]) =>
          <OpcionHorario key={String(v)} activa={valor === v} onClick={() => elegir(v)}>{etiqueta}</OpcionHorario>
          )}
          </div>
        </>

    });
    pregunta('ocupacion', s.t('camino.situacion.ocupacion.pregunta'), OCUPACIONES.map((o) => [o, s.t(`camino.situacion.ocupacion.opciones.${o}`)]),
    s.valor.ocupacion, (v) => s.elegir({ ocupacion: v, ...(preguntaDirige(v) ? null : { dirige_personas: false }) }));
    if (preguntaDirige(s.valor.ocupacion)) {
      pregunta('dirige', s.t('camino.situacion.dirige.pregunta'), [[true, s.t('camino.situacion.dirige.si')], [false, s.t('camino.situacion.dirige.no')]],
      s.valor.dirige_personas, (v) => s.elegir({ dirige_personas: v }));
    }
    pregunta('convivencia', s.t('camino.situacion.convivencia.pregunta'), CONVIVENCIAS.map((c) => [c, s.t(`camino.situacion.convivencia.opciones.${c}`)]),
    s.valor.convivencia, (v) => s.elegir({ convivencia: v }));
  }

  // Tu entorno: tres personas obligatorias, una por grupo, que pasan a ser las variables de persona del
  // Camino (así Hoy no vuelve a preguntar «¿con quién trabajas?»…). Cada una con su mini test.
  // Solo se piden las que aún no estén fijadas. PENDIENTE de revisión: textos propios.
  if (e?.pendientes?.length) {
    lista.push({
      id: 'entorno', eyebrow: __tx("Tu entorno"),
      cuerpo:
      <>
          <h2 style={{ ...h2, margin: '10px 0 14px' }}>{__tx(__tx("Mapea tu entorno"))}</h2>
          <p style={intro}>{__tx(__tx("Tres personas de tu día a día: alguien de tu trabajo, de tu familia y un amigo."))}</p>
        </>

    });
    // Cada ficha se guarda en este navegador mientras se hace (borrador) y al acabarla (hecha): si vuelve
    // atrás o sale, sigue donde estaba. Las fichas se crean en la BD solo al terminar el onboarding.
    e.pendientes.forEach((g, n) => {
      const f = e.fichas[g.grupo];
      lista.push({
        id: `persona-${g.grupo}`, eyebrow: __txp("Tu entorno · {} de {}", [n + 1, e.pendientes.length]), ficha: true,
        cuerpo:
        <div style={{ maxWidth: 640, width: '100%', margin: '0 auto' }}>
            <h2 style={{ ...h2, margin: '10px 0 22px' }}>{g.titulo}</h2>
            {f?.hecha ?
          <FichaHecha hecha={f.hecha} onContinuar={e.avanzar} onCambiar={() => e.cambiarFicha(g.grupo)} /> :

          <CrearFicha key={g.grupo} user={e.user} todosLosGrupos menor={e.menor} corto integrado local grupo={g.grupo}
          borrador={f?.borrador} onBorrador={(b) => e.guardarBorrador(g.grupo, b)}
          onSalir={e.volver} onHecho={(hecha) => e.alTerminarFicha(g.grupo, hecha)} />
          }
          </div>

      });
    });
  }

  lista.push({
    id: 'listo', eyebrow: __tx("Todo listo"), final: true,
    cuerpo:
    <>
        <h2 style={h2}>{saludoBienvenida(null, d.sexo)} {__tx(__tx("a tu camino"))}</h2>
        <p style={texto}>{__tx(__tx("Hoy tienes tu primer reto. Vamos a prepararlo."))}</p>
      </>

  });

  return BIENVENIDA_CORTA ? acortar(lista) : lista;
}

/* ─── Componente ─── */

export default function Bienvenida() {
  const d = useDatos();
  const lp = useLocalPath();
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState('der'); // hacia dónde entra la pantalla: 'der' al avanzar, 'izq' al volver
  // Respuestas a «¿Conoces los temperamentos?» y «¿Sabes lo que es el carácter?»: null · true · false.
  const [r, setR] = useState({ temperamentos: null });
  const avanzar = () => {setDir('der');setIdx((i) => i + 1);};
  const volver = () => {setDir('izq');setIdx((i) => i - 1);};
  const responder = (clave, v) => {setR((x) => ({ ...x, [clave]: v }));setDir('der');setIdx((i) => i + 1);};
  // Horarios: los guardados o, si aún no hay, los de por defecto con la zona del dispositivo.
  const session = useSession();
  const estadoPrefs = usePreferencias(session?.user?.id);
  const [prefs, setPrefs] = useState(null);
  useEffect(() => {
    if (prefs || estadoPrefs.cargando) return;
    setPrefs(estadoPrefs.preferencias ?? normalizar(null, zonaDelDispositivo()));
  }, [estadoPrefs, prefs]);
  const [guardado, setGuardado] = useState(null); // null · 'guardando' · 'error'
  const h = { prefs, setPrefs };
  // Tu entorno: qué grupos faltan (sus variables del Camino aún sin persona). Se fija al cargar.
  const personas = usePersonas();
  const [pendientes, setPendientes] = useState(null);
  useEffect(() => {
    if (pendientes !== null || !session?.user) return;
    leerVariables().
    then((vars) => {
      const fijadas = new Set((vars ?? []).filter((v) => v.persona_id).map((v) => v.variable));
      setPendientes(ENTORNO.filter((g) => !fijadas.has(g.variable)));
    }).
    catch(() => setPendientes(ENTORNO));
  }, [pendientes, session?.user]);
  // Lo hecho en cada grupo: { [grupo]: { borrador } | { hecha: { datos, estimacion, personaId? } } }.
  // Vive en este navegador (con el progreso, abajo) hasta terminar el onboarding.
  const [fichas, setFichas] = useState({});
  const guardarBorrador = (grupo, borrador) => setFichas((x) => x[grupo]?.hecha ? x : { ...x, [grupo]: { borrador } });
  const alTerminarFicha = (grupo, hecha) => {setFichas((x) => ({ ...x, [grupo]: { hecha } }));avanzar();};
  const cambiarFicha = (grupo) => setFichas((x) => {const y = { ...x };delete y[grupo];return y;});
  const e = { pendientes: pendientes ?? [], user: session?.user, menor: personas.menor, fichas, guardarBorrador, alTerminarFicha, cambiarFicha, avanzar, volver };
  // Tu vida ahora: las respuestas de situación. Parten de las guardadas en la cuenta (si repite la bienvenida)
  // y se guardan al terminar.
  const { t } = useT();
  const [situacion, setSituacion] = useState({ ocupacion: null, dirige_personas: null, convivencia: null });
  useEffect(() => {
    if (!session?.user) return;
    leerSituacion().then((fila) => {if (fila) setSituacion((x) => x.ocupacion ? x : fila);}).catch(() => {});
  }, [session?.user]);
  const s = { t, valor: situacion, elegir: (campos) => {setSituacion((x) => ({ ...x, ...campos }));avanzar();} };
  const lista = pantallas(d, r, responder, h, e, s);
  // Mientras falte alguna respuesta, el total cuenta con la rama más larga.
  const total = pantallas(d, { temperamentos: r.temperamentos ?? false }, responder, h, e, s).length;
  const p = lista[Math.min(idx, lista.length - 1)];

  useEffect(() => {window.scrollTo(0, 0);}, [idx]);

  // Se recuerda por dónde iba (pantalla, respuestas y fichas de Tu entorno) en este navegador: si sale a
  // hacer un test, vuelve atrás o cierra la pestaña, sigue en el mismo punto. Se borra al terminar.
  const claveProgreso = session?.user?.id ? `vl-bienvenida:${session.user.id}` : null;
  const [recuperado, setRecuperado] = useState(false);
  useEffect(() => {
    if (!claveProgreso || recuperado) return;
    try {
      const g = JSON.parse(localStorage.getItem(claveProgreso));
      if (g && Number.isInteger(g.idx)) {setIdx(g.idx);if (g.r) setR(g.r);if (g.fichas) setFichas(g.fichas);if (g.situacion?.ocupacion) setSituacion(g.situacion);}
    } catch {/* sin almacenamiento: se empieza de cero */}
    setRecuperado(true);
  }, [claveProgreso, recuperado]);
  useEffect(() => {
    if (!claveProgreso || !recuperado) return;
    try {localStorage.setItem(claveProgreso, JSON.stringify({ idx, r, fichas, situacion }));} catch {/* sin almacenamiento */}
  }, [claveProgreso, recuperado, idx, r, fichas, situacion]);

  // Crea en la BD las fichas de Tu entorno y las deja como variables de persona del Camino (así Hoy no
  // vuelve a preguntar). Cada ficha creada se apunta (personaId) para no duplicarla si hay que reintentar.
  async function subirFichas() {
    let hechas = { ...fichas };
    for (const g of pendientes ?? []) {
      const h = hechas[g.grupo]?.hecha;
      if (!h) continue;
      let personaId = h.personaId;
      if (!personaId) {
        const persona = await crearPersona(session.user.id, h.datos, h.estimacion);
        personaId = persona.id;
        hechas = { ...hechas, [g.grupo]: { hecha: { ...h, personaId } } };
        setFichas(hechas);
        try {localStorage.setItem(claveProgreso, JSON.stringify({ idx, r, fichas: hechas, situacion }));} catch {/* sin almacenamiento */}
      }
      try {
        await guardarVariable(session.user.id, { variable: g.variable, valor: h.datos.nombre, personaId, origen: 'inicial' });
      } catch (err) {
        console.warn('[bienvenida] persona sin guardar como variable:', err?.message);
      }
    }
    personas.recargar();
  }

  // Al terminar se guardan los horarios, se marca el onboarding como hecho (profiles.onboarded_at) y se
  // entra al portal. Si no se puede marcar, no se sale: el portal le volvería a mandar aquí.
  async function terminar() {
    if (!session?.user) return;
    setGuardado('guardando');
    try {
      if (prefs) await guardarPreferencias(session.user.id, prefs);
      // Si faltara alguna respuesta (progreso guardado de antes de estas preguntas), Hoy las pide al entrar.
      if (situacion.ocupacion && situacion.convivencia) await guardarSituacion(session.user.id, situacion);
      await subirFichas();
      await marcarOnboardingHecho(session.user.id);
      registrar('onboarding_completado');
      // Al entrar en Hoy, la guía de primer uso (la frase y dónde está cada cosa): una vez, en este navegador.
      if (BIENVENIDA_MAGNA) dejarGuiaPendiente(session.user.id);
      try {localStorage.removeItem(claveProgreso);} catch {/* sin almacenamiento */}
    } catch {
      setGuardado('error');
      return;
    }
    navigate(lp('/app'), { replace: true });
  }

  if (d.cargando) return null;

  if (BIENVENIDA_MAGNA) {
    // La virtud del primer ciclo: la del test de carácter si lo ha hecho y señala otra; si no, su virtud-desafío.
    const porCaracter = Boolean(d.tieneCaracter && d.meta && !d.meta.esDesafio);
    const virtud = {
      nombre: porCaracter ? t(`portal.hoy.virtudes.${d.meta.virtud}`) : d.desafio?.name ?? '',
      texto: d.perfil?.reto ?? d.desafio?.def ?? '',
      porCaracter
    };
    // Elegir el temperamento a mano guarda un resultado nuevo (origen: 'manual'); el del test no se borra.
    const elegir = async (primario, secundario) => {
      const resultado = resultadoManual(primario, secundario, d.clave);
      if (!resultado) throw new Error('perfil');
      await saveTemperamentResult(resultado);
      d.recargar();
    };
    return (
      <OnboardingMagna d={{ clave: d.clave, primario: d.primario, secundario: d.secundario, manual: d.manual, virtud }}
      prefs={prefs} setPrefs={setPrefs} onElegir={elegir} onTerminar={terminar} guardado={guardado} />);

  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 0 40px', display: 'flex', flexDirection: 'column', minHeight: 'calc(var(--vl-alto, 100dvh) - 60px)', boxSizing: 'border-box' }}>
      <style>{`
        /* Cada pantalla entra con la transición del portal (izq/der) y su contenido aparece en cascada. */
        @keyframes vl-onb-sube { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @keyframes vl-onb-pop  { 0% { opacity: 0; transform: scale(.92); } 70% { opacity: 1; transform: scale(1.02); } 100% { transform: none; } }
        @keyframes vl-onb-abre { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        .vl-onb-paso > * { animation: vl-onb-sube 560ms cubic-bezier(.22,.61,.36,1) backwards; }
        ${Array.from({ length: 10 }, (_, i) => `.vl-onb-paso > :nth-child(${i + 1}) { animation-delay: ${120 + i * 130}ms; }`).join('\n')}
        .vl-onb-serie > * { animation: vl-onb-pop 480ms cubic-bezier(.22,.61,.36,1) backwards; }
        ${Array.from({ length: 8 }, (_, i) => `.vl-onb-serie > :nth-child(${i + 1}) { animation-delay: ${480 + i * 110}ms; }`).join('\n')}
        .vl-onb-rejilla { grid-template-columns: minmax(0, 1fr); }
        @media (min-width: 720px) { .vl-onb-rejilla { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .vl-onb-despliega { animation: vl-onb-abre 260ms ease both; }
        .vl-onb-cta .vl-onb-flecha { display: inline-block; transition: transform 220ms cubic-bezier(.22,.61,.36,1); }
        .vl-onb-cta:hover .vl-onb-flecha { transform: translateX(5px); }
        .vl-onb-cta:hover { background: ${GOLD_REF_DK} !important; }
        .vl-onb-anterior:hover { opacity: 1 !important; }
        .vl-onb-opcion { transition: background 180ms ease, color 180ms ease, transform 180ms ease; }
        .vl-onb-opcion:hover { color: ${NAVY} !important; border-color: ${NAVY} !important; }
        @keyframes vl-onb-barra-entra { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: none; } }
        @keyframes vl-onb-barra-crece { from { width: 0; } to { width: var(--bar-w, 0%); } }
        .vl-onb-barra-fila { animation: vl-onb-barra-entra 500ms cubic-bezier(.22,.61,.36,1) backwards; }
        .vl-onb-barra-relleno { animation: vl-onb-barra-crece 900ms cubic-bezier(.22,.61,.36,1) backwards; animation-delay: inherit; width: var(--bar-w, 0%); }
        @media (prefers-reduced-motion: reduce) { .vl-onb-paso > *, .vl-onb-serie > *, .vl-onb-despliega, .vl-onb-barra-fila, .vl-onb-barra-relleno { animation: none; } }
      `}</style>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ flex: 1, height: 3, borderRadius: 2, background: LINE, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${(idx + 1) / total * 100}%`, background: GOLD_REF, transition: 'width 600ms cubic-bezier(.22,.61,.36,1)' }} />
        </div>
      </div>

      {/* Contenido centrado (en horizontal y en vertical) entre la barra de progreso y los botones. */}
      <section key={p.id} className={`vl-onb-paso vl-entra-${dir}`} style={{ flex: 1, padding: '40px 0 36px', display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' }}>
        {p.eyebrow && <div style={eyebrow}>{p.eyebrow}</div>}
        {p.cuerpo}
        {/* El botón de avanzar va centrado y junto al texto, no abajo. En las preguntas se avanza respondiendo. */}
        {/* En las fichas de persona los botones son los de la propia ficha (son obligatorias: no hay «Saltar»). */}
        {/* Falta un test: el único botón lleva a hacerlo (no se puede seguir sin él). */}
        {p.test &&
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 40 }}>
            <LocalLink to={p.test.ruta} className="vl-onb-cta" style={{ ...botonSiguiente, textDecoration: 'none' }}>
              {p.test.texto} <span className="vl-onb-flecha" aria-hidden>→</span>
            </LocalLink>
          </div>
        }
        {/* El test de carácter es opcional: hacerlo ahora (vuelve aquí solo) o seguir sin él. */}
        {p.plan &&
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, marginTop: 40 }}>
            <LocalLink to={p.plan.ruta} className="vl-onb-cta" style={{ ...botonSiguiente, textDecoration: 'none' }}>{__tx(__tx("Hacerlo ahora"))} 
            <span className="vl-onb-flecha" aria-hidden>→</span>
            </LocalLink>
            <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{__tx(__tx("Aprox. 10-15 minutos"))}</span>
            <button type="button" onClick={avanzar} className="vl-onb-opcion" style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, background: 'none', border: `1px solid ${LINE}`, borderRadius: RADIO_PILL, padding: '12px 28px', cursor: 'pointer' }}>{__tx(__tx("Más adelante"))}

          </button>
          </div>
        }
        {!p.pregunta && !p.ficha && !p.test && !p.plan &&
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 40 }}>
            <button type="button" className="vl-onb-cta" onClick={p.final ? terminar : avanzar} disabled={guardado === 'guardando'} style={botonSiguiente}>
              {p.final ? guardado === 'guardando' ? 'Guardando…' : __tx("Preparar mi primer reto") : idx === 0 ? __tx("Empezar camino") : __tx("Continuar")} <span className="vl-onb-flecha" aria-hidden>→</span>
            </button>
          </div>
        }
        {p.final && guardado === 'error' &&
        <p role="alert" style={{ ...nota, color: ERROR_DK, margin: '14px 0 0' }}>{__tx(__tx("No he podido guardar tus respuestas. Inténtalo de nuevo."))}</p>
        }
        {/* «← Anterior» debajo del botón de avanzar (o de Sí/No): pequeño y sin borde. */}
        {idx > 0 &&
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 26 }}>
            <button type="button" onClick={volver} className="vl-onb-anterior" style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: 400, color: MUTED, opacity: 0.45, background: 'none', border: 'none', padding: '6px 10px', cursor: 'pointer', transition: 'opacity 180ms ease' }}>{__tx(__tx("← Anterior"))}

          </button>
          </div>
        }
      </section>

    </div>);

}
