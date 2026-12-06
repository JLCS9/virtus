// A quién ha nombrado la persona en su reflexión, para proponerle añadirlo a «Tu entorno».
//
// Se calcula en el navegador, sobre lo que acaba de escribir: no se envía a ningún sitio. Es una
// estimación (nombres propios y parentescos); quien decide es la persona, que confirma o descarta.
// Prefiere callar a molestar: como mucho tres propuestas, y nunca alguien que ya esté en su entorno.

const MAXIMO = 3;

// Parentescos y relaciones por idioma: palabra → [grupo, relación de la ficha (o null)].
// Solo en singular y con posesivo delante («mi madre»): «una madre» no habla de nadie en concreto.
const F = 'familia'; const T = 'trabajo'; const A = 'amigos';
const RELACION = {
  es: {
    posesivo: 'mi',
    palabras: {
      madre: [F, 'madre'], 'mamá': [F, 'madre'], padre: [F, 'padre'], 'papá': [F, 'padre'], hermano: [F, 'hermano'], hermana: [F, 'hermana'],
      hijo: [F, 'hijo'], hija: [F, 'hija'], mujer: [F, 'pareja'], marido: [F, 'pareja'], esposa: [F, 'pareja'], esposo: [F, 'pareja'],
      novio: [F, 'pareja'], novia: [F, 'pareja'], pareja: [F, 'pareja'], abuelo: [F, null], abuela: [F, null], suegro: [F, null], suegra: [F, null],
      'cuñado': [F, null], 'cuñada': [F, null], 'tío': [F, null], 'tía': [F, null], primo: [F, null], prima: [F, null],
      jefe: [T, 'jefe'], jefa: [T, 'jefe'], 'compañero': [T, 'compañero'], 'compañera': [T, 'compañero'], socio: [T, null], socia: [T, null],
      profesor: [T, 'profesor'], profesora: [T, 'profesor'], amigo: [A, 'amigo'], amiga: [A, 'amiga'],
    },
  },
  en: {
    posesivo: 'my',
    palabras: {
      mother: [F, 'madre'], mom: [F, 'madre'], mum: [F, 'madre'], father: [F, 'padre'], dad: [F, 'padre'], brother: [F, 'hermano'], sister: [F, 'hermana'],
      son: [F, 'hijo'], daughter: [F, 'hija'], wife: [F, 'pareja'], husband: [F, 'pareja'], partner: [F, 'pareja'], girlfriend: [F, 'pareja'], boyfriend: [F, 'pareja'],
      grandfather: [F, null], grandmother: [F, null], uncle: [F, null], aunt: [F, null], cousin: [F, null],
      boss: [T, 'jefe'], manager: [T, 'jefe'], colleague: [T, 'compañero'], coworker: [T, 'compañero'], teacher: [T, 'profesor'], friend: [A, 'amigo'],
    },
  },
  fr: {
    posesivo: 'mon|ma',
    palabras: {
      'mère': [F, 'madre'], maman: [F, 'madre'], 'père': [F, 'padre'], papa: [F, 'padre'], 'frère': [F, 'hermano'], 'sœur': [F, 'hermana'], soeur: [F, 'hermana'],
      fils: [F, 'hijo'], fille: [F, 'hija'], femme: [F, 'pareja'], mari: [F, 'pareja'], 'épouse': [F, 'pareja'], 'époux': [F, 'pareja'], copain: [F, 'pareja'], copine: [F, 'pareja'],
      'grand-père': [F, null], 'grand-mère': [F, null], oncle: [F, null], tante: [F, null], cousin: [F, null], cousine: [F, null],
      chef: [T, 'jefe'], patron: [T, 'jefe'], patronne: [T, 'jefe'], 'collègue': [T, 'compañero'], professeur: [T, 'profesor'], ami: [A, 'amigo'], amie: [A, 'amiga'],
    },
  },
  ru: null, // los parentescos se declinan: de momento, en ruso solo se reconocen los nombres propios
};

// Nombres de pila frecuentes: solo para reconocer un nombre al principio de una frase («Laura me dijo…»),
// donde la mayúscula no distingue nada. En mitad de una frase no hace falta la lista.
const NOMBRES = new Set(`
alejandro alejandra alberto alfonso alicia alvaro amparo ana andrea andres angel angela antonio beatriz belen blanca borja carlos carla carlota carmen
carolina cesar clara claudia cristina daniel daniela david diego dolores eduardo elena elisa emilio enrique ernesto esteban esther eva fatima felipe
fernando francisco gabriel gabriela gema gonzalo gloria guillermo hector hugo ignacio ines inmaculada irene isabel ivan jaime javier jesus joaquin jorge
jose josefa juan juana julia julian julio laura leonor lorena lourdes lucas lucia luis luisa manuel manuela marcos margarita maria mariana mario marta
martin mateo mercedes miguel monica natalia nicolas nuria olga oscar pablo paloma patricia paula pedro pilar rafael ramon raquel raul ricardo roberto
nacho pepe paco lola maite marisa mamen chema toni quique javi dani alex sandra marina noelia miriam rebeca lidia adrian samuel jordi marc pau nerea aitor iker unai ainhoa
rocio rodrigo rosario ruben santiago sara sergio silvia sofia susana teresa tomas valentina veronica vicente victor victoria
james john robert michael william richard joseph thomas charles christopher matthew anthony mark steven paul andrew joshua kevin brian george edward
mary jennifer linda elizabeth barbara susan jessica sarah karen lisa nancy betty margaret sandra ashley emily donna michelle carol amanda melissa
deborah stephanie rebecca sharon kathleen amy anna emma olivia sophie hannah rachel kate peter henry jack oliver harry ben sam tom alex
jean pierre michel philippe alain nicolas christophe patrick stephane sebastien frederic laurent julien olivier thierry vincent antoine francois
guillaume mathieu marie nathalie isabelle sylvie catherine francoise valerie christine sophie sandrine celine veronique chantal camille juliette
louise lea manon chloe ines helene claire anne cecile aurelie emilie louis paul hugo lucas jules arthur
`.trim().split(/\s+/));

// Con mayúscula y no son personas del entorno.
const NO_PERSONA = new Set(`
dios señor cristo jesucristo virgen espiritu santo santa san iglesia misa navidad pascua cuaresma adviento biblia evangelio papa
god lord christ church christmas easter bible gospel dieu seigneur eglise noel paques
monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december
havard virtus magna google whatsapp instagram facebook youtube tiktok linkedin twitter netflix amazon zoom teams
españa madrid barcelona france paris london europa europe america
`.trim().split(/\s+/));

// Nombres de pila que en minúscula son además palabras corrientes: sin mayúscula no se proponen.
const AMBIGUOS = new Set(['angel', 'blanca', 'clara', 'dolores', 'gloria', 'amparo', 'pilar', 'rosario', 'mercedes', 'julio', 'paloma', 'mark', 'jack', 'sam', 'ben', 'tom', 'harry', 'henry', 'jean', 'pierre', 'jules', 'claire', 'camille', 'lea']);

// Delante de un lugar, no de una persona.
const ANTES_DE_LUGAR = new Set(['en', 'desde', 'hacia', 'in', 'from', 'at', 'dans', 'в', 'из']);

const L = '\\p{L}';
/** Sin tildes y en minúsculas, para comparar. */
export const plano = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const piezas = (nombres) => new Set(nombres.flatMap((n) => plano(n).split(/[^\p{L}]+/u)).filter((p) => p.length >= 3));
const esNombre = (palabra) => new RegExp(`^\\p{Lu}${L}{2,}$`, 'u').test(palabra) && palabra !== palabra.toUpperCase();

/**
 * `texto`: lo escrito. `idioma`: es | en | fr | ru. `personas`: las fichas que ya tiene ([{ nombre, relacion }]).
 * `propios`: nombres de la propia persona. `descartados`: claves que ya dijo que no (ver `clave`).
 * Devuelve hasta tres propuestas: { clave, nombre (o '' si solo hay parentesco), cita, grupo, relacion }.
 */
export function mencionados(texto, opciones = {}) {
  // Un navegador antiguo puede no entender estas expresiones: entonces no se propone a nadie, y nada más.
  try { return buscar(texto, opciones); } catch { return []; }
}

function buscar(texto, { idioma = 'es', personas = [], propios = [], descartados = [] } = {}) {
  const escrito = String(texto ?? '');
  const yaEstan = piezas([...personas.map((p) => p?.nombre), ...propios]);
  const relacionesYa = new Set(personas.map((p) => plano(p?.relacion)).filter(Boolean));
  const no = new Set(descartados);
  const hallados = new Map(); // clave → propuesta
  const usados = new Set(); // posiciones de nombres ya recogidos junto a un parentesco
  const vale = (nombre) => { const n = plano(nombre); return !yaEstan.has(n) && !NO_PERSONA.has(n); };
  const anotar = (p) => { if (!no.has(p.clave) && !hallados.has(p.clave)) hallados.set(p.clave, p); };

  // 1. Parentescos: «mi hermano», «mi hermano Pablo».
  const rel = RELACION[idioma] ?? null;
  if (rel) {
    const palabras = Object.keys(rel.palabras).sort((a, b) => b.length - a.length).join('|');
    const re = new RegExp(`(?<![${L}])(${rel.posesivo})\\s+(${palabras})(?![${L}-])(\\s+(\\p{Lu}${L}{2,}(?: \\p{Lu}${L}{2,})?))?`, 'giu');
    for (const m of escrito.matchAll(re)) {
      const [grupo, relacion] = rel.palabras[m[2].toLowerCase()];
      const [uno, dos] = (m[4] ?? '').split(' ');
      const primero = uno && esNombre(uno) && !NO_PERSONA.has(plano(uno)) ? uno : '';
      const nombre = primero && dos && esNombre(dos) && !NO_PERSONA.has(plano(dos)) ? `${uno} ${dos}` : primero;
      if (nombre) {
        usados.add(m.index + m[0].length - m[4].length);
        if (nombre.includes(' ')) usados.add(m.index + m[0].length - dos.length);
        if (vale(uno)) anotar({ clave: plano(nombre), nombre, cita: m[0].trim(), grupo, relacion });
      } else if (!relacion || !relacionesYa.has(plano(relacion))) {
        anotar({ clave: `rel:${plano(m[2])}`, nombre: '', cita: `${m[1]} ${m[2]}`, grupo, relacion });
      }
    }
  }

  // 2. Nombres propios: con mayúscula en mitad de una frase, o al principio si es un nombre de pila conocido.
  //    Dos seguidos («Juan Pablo») son una sola persona.
  const relaciones = new Set(Object.keys(rel?.palabras ?? {}).map(plano));
  let fin = -1; // dónde acaba el último nombre compuesto, para no repetir su segunda mitad
  for (const m of escrito.matchAll(new RegExp(`(?<![${L}])\\p{Lu}${L}{2,}(?: \\p{Lu}${L}{2,})?(?![${L}])`, 'gu'))) {
    const [primera, segunda] = m[0].split(' ');
    const palabra = segunda && esNombre(segunda) && vale(segunda) && !relaciones.has(plano(segunda)) ? m[0] : primera;
    if (m.index < fin || usados.has(m.index) || !esNombre(primera) || !vale(primera) || relaciones.has(plano(primera))) continue;
    fin = m.index + palabra.length;
    const antes = escrito.slice(0, m.index);
    const previo = antes.trimEnd().slice(-1);
    const alPrincipio = !previo || /[.!?¿¡…:\n"«“(—-]/.test(previo) || /\n\s*$/.test(antes);
    if (alPrincipio ? !NOMBRES.has(plano(primera)) : ANTES_DE_LUGAR.has(plano(antes.match(new RegExp(`(${L}+)\\s+$`, 'u'))?.[1]))) continue;
    anotar({ clave: plano(palabra), nombre: palabra, cita: palabra, grupo: null, relacion: null });
  }

  // 3. Escrito todo en minúscula (o todo en mayúsculas): solo los nombres de pila conocidos, tras «con», «a», «de»…
  for (const m of escrito.matchAll(new RegExp(`(?<=(?<![${L}])(?:con|a|de|y|para|with|to|and|avec|et|à)\\s+)${L}{3,}(?![${L}])`, 'giu'))) {
    const palabra = m[0];
    if (esNombre(palabra) || !NOMBRES.has(plano(palabra)) || AMBIGUOS.has(plano(palabra)) || !vale(palabra)) continue;
    const nombre = palabra[0].toUpperCase() + palabra.slice(1).toLowerCase();
    anotar({ clave: plano(palabra), nombre, cita: palabra, grupo: null, relacion: null });
  }

  // Si el parentesco ya ha salido con su nombre («mi hermano Pablo»), el parentesco suelto sobra.
  const conNombre = new Set([...hallados.values()].filter((p) => p.nombre && p.relacion).map((p) => p.relacion));
  return [...hallados.values()].filter((p) => p.nombre || !conNombre.has(p.relacion)).slice(0, MAXIMO);
}

/** Lo que la persona ha dicho que no: se guarda en el dispositivo para no volver a preguntárselo. */
export function descartadosLimpios(x) {
  return Array.isArray(x) ? [...new Set(x.filter((k) => typeof k === 'string' && k && k.length <= 60))].slice(-200) : [];
}
