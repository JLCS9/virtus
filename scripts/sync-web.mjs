#!/usr/bin/env node
// Copia a la app el portal /app de la web (JLCS9/virtuous-leadership-web) tal cual.
//
// La web manda: lo que hay en apps/mobile/src/web/ NO se edita a mano; se vuelve a copiar con este
// script. La app lo pinta dentro de un componente DOM de Expo (apps/mobile/src/portal/PortalWeb.tsx),
// así que cada bloque, texto, estilo y consulta a Supabase es el mismo código que corre en la web.
//
// Uso:  node scripts/sync-web.mjs /ruta/a/virtuous-leadership-web
//
// Qué hace:
//  1. Recorre los imports desde las pantallas del portal (ENTRADAS) y copia solo lo que se usa
//     (código, JSON e imágenes), con la misma estructura de carpetas que src/ en la web.
//  2. Aplica unos pocos cambios mecánicos para que el código corra en la app (TRANSFORMACIONES).
//  3. Pone encima los ficheros propios de la app (scripts/sync-web/overrides/), p. ej. el cliente
//     de Supabase, que en la app recibe la sesión del lado nativo.
//  4. Traducciones propias de la app (overrides/app-i18n/): completa los diccionarios de la web con lo que no
//     traen en inglés y francés (Camino, examen), da los retos, las citas y los textos del onboarding en el idioma
//     del portal, y envuelve con __tx() las frases que la web escribe en español dentro del código (frases.json).
//  5. Reduce las fotos grandes a 1600 px (macOS: sips) y anota la versión copiada en VERSION_WEB.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = path.resolve(process.argv[2] ?? '');
if (!process.argv[2] || !fs.existsSync(path.join(WEB, 'src/app/AppShell.jsx'))) {
  console.error('Uso: node scripts/sync-web.mjs /ruta/a/virtuous-leadership-web');
  process.exit(1);
}
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'apps/mobile/src/web');
const OVERRIDES = path.join(RAIZ, 'scripts/sync-web/overrides');

// Pantallas del portal (las rutas hijas de /app en src/App.jsx de la web), su guardia y su armazón.
const ENTRADAS = [
  'src/app/PortalGuard.jsx',
  'src/app/AppShell.jsx',
  'src/app/PerfilFormacion.jsx',
  'src/app/colaboradores/Colaboradores.jsx',
  'src/app/colaborar/Colaborar.jsx',
  'src/app/organizaciones/Organizacion.jsx',
  'src/formacion/compraEnApp.jsx',
  'src/formacion/cursosBloqueados.jsx',
  'src/app/Bienvenida.jsx',
  // Solo en desarrollo (PortalWeb.tsx, /<idioma>/bienvenida-prueba): el onboarding con datos de ejemplo, sin guardar.
  'src/app/bienvenida/BienvenidaPrueba.jsx',
  'src/app/hoy/HoyNuevo.jsx',
  'src/app/reflexion/Historial.jsx',
  'src/app/reflexion/DiaCamino.jsx',
  'src/app/reflexion/ReflexionDiaria.jsx',
  'src/app/reflexion/ReflexionVirtud.jsx',
  'src/app/reflexion/ReflexionMision.jsx',
  'src/app/reflexion/ReflexionLibre.jsx',
  'src/app/mision/Mision.jsx',
  'src/app/citas/Citas.jsx',
  'src/formacion/Formacion.jsx',
  'src/formacion/Modulo.jsx',
  'src/app/ResultadoCaracter.jsx',
  'src/app/Personas.jsx',
  'src/app/Perfil.jsx',
  'src/app/Horarios.jsx',
  // Los tests, dentro de la app (PortalWeb.tsx): con la sesión iniciada guardan el resultado en la cuenta y solo
  // piden los datos que le falten al perfil (p. ej. el año de nacimiento).
  'src/pages/TestTemperamento.jsx',
  'src/pages/TestTemperamentoGracias.jsx',
  'src/pages/TestCaracter.jsx',
  'src/pages/TestCorazon.jsx',
  'src/i18n/index.jsx',
  'src/lib/preferencias.js',
];

// Cambios mecánicos (siempre los mismos) para que el código de Vite corra en la app.
const TRANSFORMACIONES = [
  // Variables de Vite → variables de Expo (se incrustan al compilar).
  [/import\.meta\.env\.DEV\b/g, "(process.env.NODE_ENV !== 'production')"],
  // Los tests envían el resultado a la API de la web, en las mismas rutas que su .env.production.
  [/import\.meta\.env\.VITE_SUBMIT_URL\b/g, "'/api/submit'"],
  [/import\.meta\.env\.VITE_SUBMIT_CHARACTER_URL\b/g, "'/api/submit-character'"],
  [/import\.meta\.env\.VITE_SUBMIT_HEART_URL\b/g, "'/api/submit-heart'"],
  [/import\.meta\.env\.VITE_(\w+)/g, 'process.env.EXPO_PUBLIC_$1'],
  // La app no tiene la URL del navegador: la ruta es la del router del portal y las páginas de la
  // web fuera del portal (tests…) se abren en el navegador del móvil (ver PortalWeb.tsx).
  [/window\.location\.assign\(/g, 'window.__vlAbrirWeb('],
  [/window\.location\.pathname/g, 'window.__vlRuta()'],
  [/window\.location\.search/g, 'window.__vlBusqueda()'],
  // import(`…${x}…`) con ruta variable: Vite lo resuelve, Metro no. En la web solo se usa para leer contenido local
  // en desarrollo (VITE_CONTENIDO_LOCAL), que en la app no existe: falla y el código sigue su camino normal.
  [/import\(`[^`]*\$\{[^`]*`\)/g, "Promise.reject(new Error('import dinámico no disponible en la app'))"],
  // import.meta.glob('<dir>/<prefijo>*.{webp,jpg}' (o *.webp), { eager: true, import: 'default' }) de Vite →
  // require.context de Metro, con las mismas claves ('<dir>/<fichero>').
  [/import\.meta\.glob\(\s*'([^'*]+)\/([^'*\/]*)\*\.(?:\{([a-z,]+)\}|([a-z]+))'\s*,\s*\{\s*eager:\s*true,\s*import:\s*'default'\s*\}\s*\)/g,
    (_, dir, prefijo, lista, una) => `((c) => Object.fromEntries(c.keys().map((k) => ['${dir}/' + k.replace(/^\\.\\//, ''), c(k)])))(require.context('${dir}', false, /^\\.\\/${prefijo.replace(/[.\-]/g, '\\$&')}.*\\.(${(lista ?? una).split(',').join('|')})$/))`],
];

// Datos con texto que la app da en el idioma del portal (overrides/app-i18n/<nombre>.js).
const DATOS_TRADUCIDOS = ['biblioteca-retos', 'camino-biblioteca', 'retosTemperamento'];
TRANSFORMACIONES.push([
  new RegExp(`(['"])((?:\\.\\.?/)+)data/(${DATOS_TRADUCIDOS.join('|')})\\.json\\1`, 'g'),
  '$1$2app-i18n/$3.js$1',
]);

// Pantallas que se ajustan al alto de la pantalla (cada paso del onboarding cabe sin scroll; las hojas de reflexión
// llenan la pantalla). En la web el alto útil es 100vh; en la app la vista web va de borde a borde y hay que
// descontar la barra de estado y la barra de inicio: --vl-alto (apps/mobile/src/portal/puente.ts).
const ALTO_UTIL = [
  'app/Bienvenida.jsx',
  'app/bienvenida/OnboardingMagna.jsx',
  'app/bienvenida/BienvenidaPrueba.jsx',
  'app/reflexion/Reflexion.jsx',
  'app/reflexion/RetoHecho.jsx',
  'app/reflexion/Aviso.jsx',
  'TestTBP.jsx',
  'TestCharacter.jsx',
  'TestHeart.jsx',
];

// Retoques puntuales en ficheros concretos (si la web cambia esas líneas, el script avisa y para).
// `buscar` es el texto exacto (o una expresión regular) tal como queda tras las TRANSFORMACIONES.
const PARCHES = [
  // En la app, quien no ha elegido aspecto ve el modo oscuro (en la web, el claro). Elegido «claro» en Mi cuenta →
  // Configuración, se respeta. Ver también portal/puente.ts (lo pone antes de pintar) y app/portal.tsx.
  { fichero: 'account/temaReflexion.js', buscar: "try { return localStorage.getItem(CLAVE) === 'oscuro' ? 'oscuro' : 'claro'; } catch { return 'claro'; }", poner: "try { return localStorage.getItem(CLAVE) === 'claro' ? 'claro' : 'oscuro'; } catch { return 'oscuro'; }" },
  // Camino enseña la misión con el mismo bloque que Hoy (en la web son dos dibujos distintos).
  { fichero: 'app/hoy/PantallaHoy.jsx', buscar: 'function Mision({ texto, sesion = null, a })', poner: 'export function Mision({ texto, sesion = null, a })' },
  { fichero: 'app/reflexion/PantallaHistorial.jsx', buscar: "import { claveDeVirtud, textoDeReto } from './PantallaDia';", poner: "import { claveDeVirtud, textoDeReto } from './PantallaDia';\nimport { Mision as MisionDeHoy } from '../hoy/PantallaHoy';" },
  { fichero: 'app/reflexion/PantallaHistorial.jsx', buscar: '{mision?.disponible && <Mision texto={mision.texto} a={aMision} />}', poner: '{mision?.disponible && (mision.texto ? <MisionDeHoy texto={mision.texto} a={aMision} /> : <Mision texto={null} a={aMision} />)}' },
  // Editar la misión: en la web (58a5056) esa pantalla usa `filtro` sin haberlo pedido y se rompe al abrirse.
  // Cuando la web lo arregle, este parche se queda sin sitio y hay que quitarlo.
  { fichero: 'app/reflexion/SesionMision.jsx',
    buscar: "const [valor, setValor] = useState(modo === 'formular' ? '' : actual ?? '');\n  const { guardar, ocupado, fallo } = useGuardar(onHecho);",
    poner: "const [valor, setValor] = useState(modo === 'formular' ? '' : actual ?? '');\n  const { guardar, ocupado, fallo, filtro } = useGuardar(onHecho);" },
  // «Tu resultado completo» del test de temperamento, dentro de la app: sin la cabecera de la web (logo que lleva a
  // la portada y «Cerrar sesión») y sin «Tu siguiente paso» (enlace de venta a otra web).
  { fichero: 'pages/TestTemperamentoGracias.jsx', buscar: /\n *<CabeceraSesion \/>/, poner: '' },
  //  · sin nombre en la cuenta, el titular empezaba por una coma («, tu temperamento es…»).
  { fichero: 'pages/TestTemperamentoGracias.jsx', buscar: "{t('landing.result_heading', { name: state.firstName, temperament: tempLabel })}",
    poner: "{((s) => s.charAt(0).toUpperCase() + s.slice(1))(String(t('landing.result_heading', { name: state.firstName || '', temperament: tempLabel })).replace(/^\\s*,\\s*/, ''))}" },
  { fichero: 'pages/TestTemperamentoGracias.jsx', buscar: /\n *<RetosCard \/>/, poner: '' }, // la tarjeta «Retos diarios · Abrir»: ya se está dentro
  { fichero: 'pages/TestTemperamentoGracias.jsx', buscar: 'const ocultarSiguientePaso = vistaNueva && (productos === null || yaTieneFormacion);', poner: 'const ocultarSiguientePaso = true;' },
  // Hoy, en la app, sin el bloque «Mis hábitos» (decisión de producto para el móvil: siguen en Camino).
  { fichero: 'app/hoy/HoyNuevo.jsx', buscar: /habitos=\{<HabitosHoy [^\n]*\/>\}/, poner: 'habitos={null}' },
  // La hoja de reflexión, en la app, lleva sus botones (profundizar, enviar) SIEMPRE después del texto, dentro de
  // la página (ver portal/puente.ts): en la web van fijos abajo y, con el teclado del móvil, se montaban sobre lo
  // escrito. Así que aquí no se mide el teclado, el hueco de escribir arranca más corto (los botones quedan cerca
  // de lo último escrito) y sobra el hueco que la web reserva abajo para la barra fija.
  { fichero: 'app/reflexion/Reflexion.jsx',
    buscar: "const medir = () => setAlto(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));",
    poner: "const medir = () => setAlto(0);" },
  { fichero: 'app/reflexion/Reflexion.jsx', buscar: 'minimo={i === ultimo ? 200 : 32}', poner: 'minimo={i === ultimo ? 96 : 32}' },
  { fichero: 'app/reflexion/Reflexion.jsx', buscar: 'dentro={{ paddingBottom: ALTO_BOTON + 72 }} aria-labelledby="vl-reflexion"', poner: 'dentro={{ paddingBottom: 28 }} aria-labelledby="vl-reflexion"' },
  // Crear ficha de una persona: las pastillas de «Relación» y «Avatar» llevan en la web los colores fijos del modo
  // claro; en oscuro quedaban claras con la letra casi blanca (ilegibles). Aquí siguen el tema, como el resto.
  { fichero: 'app/personas/CrearFicha.jsx',
    buscar: "border: `1px solid ${activo ? '#1B2A4A' : LINE}`, background: activo ? '#1B2A4A' : '#FBF8F1', color: activo ? '#FBF8F1' : INK,",
    poner: "border: `1px solid ${activo ? NAVY : LINE}`, background: activo ? NAVY : PAPER, color: activo ? PAPER : INK," },
  // Onboarding en el móvil:
  //  · Tu temperamento, en una sola pantalla: discos más pequeños (los rasgos se deslizan: ver portal/puente.ts).
  { fichero: 'app/bienvenida/OnboardingMagna.jsx', buscar: '<Disco temp={d.primario} lado={108} />', poner: '<Disco temp={d.primario} lado={68} />' },
  { fichero: 'app/bienvenida/OnboardingMagna.jsx', buscar: "right: -14, bottom: -6, display: 'inline-flex' }}><Disco temp={d.secundario} lado={48} borde />", poner: "right: -12, bottom: -5, display: 'inline-flex' }}><Disco temp={d.secundario} lado={32} borde />" },
  //  · Tu virtud desafío: sin la frase de entrada («Por tu forma de ser…»).
  { fichero: 'app/bienvenida/OnboardingMagna.jsx', buscar: /\n *<p style=\{\{ \.\.\.suave, margin: '14px auto 0' \}\}>\{t\('portal\.bienvenida\.virtud\.entrada'\)\}<\/p>/, poner: '' },
  //  · Cómo te acompaña Magna: ese rótulo pasa a ser el título (sin «Un poco cada día»).
  { fichero: 'app/bienvenida/OnboardingMagna.jsx',
    buscar: /<div style=\{rotulo\}>\{t\('portal\.bienvenida\.magna\.rotulo'\)\}<\/div>\s*<h2 style=\{titulo\}>\{t\('portal\.bienvenida\.magna\.titulo'\)\}<\/h2>/,
    poner: "<h2 style={titulo}>{t('portal.bienvenida.magna.rotulo')}</h2>" },
];

// Diccionarios: lo que la app añade a cada idioma (solo rellena lo que falta; lo de la web manda), y los pocos
// textos que la app cambia a propósito (overrides/app-i18n/ajustes.js: ahí sí manda la app).
const EXTRAS_I18N = {
  es: ['app.es.js'],
  en: ['app.en.js', 'camino.en.js'],
  fr: ['app.fr.js', 'camino.fr.js'],
  ru: ['app.ru.js'],
};

const EXT = ['', '.js', '.jsx', '/index.js', '/index.jsx'];
const IMPORT_RE = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
const CODIGO = /\.(m?js|jsx)$/;

const vistos = new Set();
const paquetes = new Set();
function visitar(fichero) {
  if (vistos.has(fichero)) return;
  vistos.add(fichero);
  if (!CODIGO.test(fichero)) return;
  const texto = fs.readFileSync(fichero, 'utf8');
  // Ficheros que Vite carga con import.meta.glob (ver TRANSFORMACIONES): se copian todos los de esa carpeta.
  for (const [, dir, prefijo, lista, una] of texto.matchAll(/import\.meta\.glob\(\s*'([^'*]+)\/([^'*\/]*)\*\.(?:\{([a-z,]+)\}|([a-z]+))'/g)) {
    const exts = (lista ?? una).split(',');
    const carpeta = path.resolve(path.dirname(fichero), dir);
    for (const f of fs.readdirSync(carpeta)) if (f.startsWith(prefijo) && exts.includes(path.extname(f).slice(1))) vistos.add(path.join(carpeta, f));
  }
  for (const m of texto.matchAll(IMPORT_RE)) {
    const spec = m[1] || m[2] || m[3];
    if (!spec.startsWith('.')) {
      paquetes.add(spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/'));
      continue;
    }
    const base = path.resolve(path.dirname(fichero), spec);
    const hallado = EXT.map((e) => base + e).find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!hallado) throw new Error(`No encuentro ${spec} (importado en ${path.relative(WEB, fichero)})`);
    visitar(hallado);
  }
}
ENTRADAS.forEach((e) => visitar(path.join(WEB, e)));

// Los overrides sustituyen a su original: no se copia lo que solo importaba el original.
const overrides = fs.existsSync(OVERRIDES)
  ? fs.readdirSync(OVERRIDES, { recursive: true }).filter((f) => fs.statSync(path.join(OVERRIDES, f)).isFile())
  : [];

fs.rmSync(DESTINO, { recursive: true, force: true });
let copiados = 0;
for (const origen of [...vistos].sort()) {
  const rel = path.relative(path.join(WEB, 'src'), origen);
  if (rel.startsWith('..')) throw new Error(`Fuera de src/: ${origen}`);
  const destino = path.join(DESTINO, rel);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  if (CODIGO.test(origen)) {
    let texto = fs.readFileSync(origen, 'utf8');
    for (const [re, por] of TRANSFORMACIONES) texto = texto.replace(re, por);
    if (ALTO_UTIL.includes(rel.split(path.sep).join('/'))) {
      if (!/\b100d?vh\b/.test(texto)) console.warn(`ALTO_UTIL: ${rel} ya no usa 100vh`);
      texto = texto.replace(/\b100d?vh\b/g, 'var(--vl-alto, 100dvh)');
    }
    if (/import\.meta/.test(texto)) throw new Error(`Queda import.meta sin transformar en ${rel}: añade la regla a TRANSFORMACIONES`);
    fs.writeFileSync(destino, texto);
  } else {
    fs.copyFileSync(origen, destino);
  }
  copiados++;
}
for (const rel of overrides) {
  fs.mkdirSync(path.dirname(path.join(DESTINO, rel)), { recursive: true });
  fs.copyFileSync(path.join(OVERRIDES, rel), path.join(DESTINO, rel));
}

for (const [idioma, extras] of Object.entries(EXTRAS_I18N)) {
  const f = path.join(DESTINO, 'i18n', `${idioma}.js`);
  let texto = fs.readFileSync(f, 'utf8');
  if (!/^export default \{/m.test(texto)) throw new Error(`i18n/${idioma}.js ya no empieza por «export default {»`);
  texto = texto.replace(/^export default \{/m, 'const DICCIONARIO = {');
  const imports = extras.map((e, i) => `import extra${i} from '../app-i18n/${e}';`).join('\n');
  texto += `\n// Añadido por scripts/sync-web.mjs: textos de la app (solo rellenan lo que falta) y sus ajustes.\n${imports}\nimport { rellenar } from '../app-i18n/rellenar.js';\nimport { ajustar } from '../app-i18n/ajustes.js';\nexport default ajustar(rellenar(DICCIONARIO${extras.map((_, i) => `, extra${i}.default ?? extra${i}`).join('')}), '${idioma}');\n`;
  fs.writeFileSync(f, texto);
}

for (const { fichero, buscar, poner } of PARCHES) {
  const f = path.join(DESTINO, fichero);
  const texto = fs.readFileSync(f, 'utf8');
  const esta = typeof buscar === 'string' ? texto.includes(buscar) : buscar.test(texto);
  if (!esta) throw new Error(`Parche sin sitio en ${fichero} (${buscar}): la web ha cambiado esa parte; revisa PARCHES`);
  fs.writeFileSync(f, texto.replace(buscar, () => poner));
}

// Los tests y «Tu resultado completo» son páginas de la web pública: toman sus colores de theme.js, en hexadecimal,
// y no tienen modo oscuro. En la app usan temaApp.js: el mismo theme.js con los colores base como variables (las
// mismas que el portal, ver app/tokens.js), así el modo oscuro del portal las cambia también a ellas.
{
  const VARIABLES = { NAVY: 'navy', NAVY_SOFT: 'navy-soft', NAVY_DEEP: 'navy-deep', BEIGE: 'beige', PAPER: 'papel', INK: 'tinta', MUTED: 'suave', LINE: 'linea' };
  let tema = fs.readFileSync(path.join(DESTINO, 'theme.js'), 'utf8');
  for (const [nombre, variable] of Object.entries(VARIABLES)) {
    const linea = new RegExp(`^(export const ${nombre}\\s*=\\s*)'(#[0-9A-Fa-f]{3,8})';`, 'm');
    if (!linea.test(tema)) throw new Error(`theme.js ya no define ${nombre} como un color en hexadecimal; revisa temaApp en sync-web.mjs`);
    tema = tema.replace(linea, (_, antes, color) => `${antes}'var(--vl-${variable}, ${color})';`);
  }
  fs.writeFileSync(path.join(DESTINO, 'temaApp.js'), `// Generado por scripts/sync-web.mjs a partir de theme.js: no lo edites.\n${tema}`);
  for (const fichero of ['TestTBP.jsx', 'TestCharacter.jsx', 'TestHeart.jsx', 'pages/TestTemperamentoGracias.jsx', 'account/ui.jsx']) {
    const f = path.join(DESTINO, fichero);
    const texto = fs.readFileSync(f, 'utf8');
    const importa = /from '(\.\.?\/)theme';/;
    if (!importa.test(texto)) throw new Error(`${fichero} ya no importa de theme; revisa temaApp en sync-web.mjs`);
    fs.writeFileSync(f, texto.replace(importa, "from '$1temaApp';"));
  }
}

envolverFrases();

// Fotos a 1600 px como máximo (en el móvil se ven igual y la app pesa menos). sips viene con macOS.
if (process.platform === 'darwin') {
  const grandes = [...vistos]
    .map((o) => path.join(DESTINO, path.relative(path.join(WEB, 'src'), o)))
    .filter((f) => /\.(jpe?g|png)$/i.test(f) && fs.statSync(f).size > 400_000);
  for (const f of grandes) execFileSync('sips', ['-Z', '1600', f], { stdio: 'ignore' });
}

const version = execFileSync('git', ['-C', WEB, 'rev-parse', '--short', 'HEAD']).toString().trim();
fs.writeFileSync(path.join(DESTINO, 'VERSION_WEB'), `${version}\n`);
fs.writeFileSync(
  path.join(DESTINO, 'LEEME.md'),
  `# Copia del portal de la web — no editar a mano\n\nCopiado de virtuous-leadership-web@${version} con \`node scripts/sync-web.mjs <ruta-web>\`.\n` +
    `Los cambios se hacen en la web y se vuelven a copiar. Ficheros propios de la app: scripts/sync-web/overrides/.\n`,
);

// Paquetes que usa lo copiado tal como queda (con los ficheros propios de la app ya encima).
paquetes.clear();
for (const f of fs.readdirSync(DESTINO, { recursive: true })) {
  if (!CODIGO.test(f)) continue;
  const texto = fs.readFileSync(path.join(DESTINO, f), 'utf8').replace(/\/\/.*$/gm, '');
  for (const m of texto.matchAll(IMPORT_RE)) {
    const spec = m[1] || m[2] || m[3];
    if (!spec.startsWith('.')) paquetes.add(spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/'));
  }
}
const app = JSON.parse(fs.readFileSync(path.join(RAIZ, 'apps/mobile/package.json'), 'utf8'));
const faltan = [...paquetes].filter((p) => !app.dependencies?.[p] && !['react', 'react-dom'].includes(p));
console.log(`Copiados ${copiados} ficheros (+${overrides.length} propios de la app) de virtuous-leadership-web@${version} a ${path.relative(RAIZ, DESTINO)}`);
console.log(`Paquetes que usa: ${[...paquetes].sort().join(', ')}`);
if (faltan.length) {
  console.error(`Faltan en apps/mobile/package.json: ${faltan.join(', ')} (npx expo install …)`);
  process.exit(1);
}

// ── Frases fijas → __tx() ────────────────────────────────────────────────────
// Para cada fichero de frases.json, cada literal o texto JSX que coincide EXACTAMENTE con una frase de la tabla se
// envuelve con __tx('…') (con valores dentro, __txp('… {} …', [valores])). Lo demás no se toca.
function envolverFrases() {
  const ruta = path.join(OVERRIDES, 'app-i18n/frases.json');
  if (!fs.existsSync(ruta)) { console.warn('Sin app-i18n/frases.json: las frases fijas quedan en español'); return; }
  const tabla = JSON.parse(fs.readFileSync(ruta, 'utf8'));
  const porFichero = {};
  for (const [texto, { ficheros = [] }] of Object.entries(tabla)) for (const f of ficheros) (porFichero[f] ??= new Set()).add(texto);
  const requerir = createRequire(path.join(RAIZ, 'package.json'));
  const { parse } = requerir('@babel/parser');
  const traverse = requerir('@babel/traverse').default;
  const generate = requerir('@babel/generator').default;
  const t = requerir('@babel/types');
  let total = 0;
  for (const [fichero, frases] of Object.entries(porFichero)) {
    const f = path.join(DESTINO, fichero);
    if (!fs.existsSync(f)) { console.warn(`frases.json: ${fichero} ya no está en el portal`); continue; }
    const ast = parse(fs.readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
    let n = 0;
    const llamada = (nombre, args) => t.callExpression(t.identifier(nombre), args);
    traverse(ast, {
      StringLiteral(p) {
        if (!frases.has(p.node.value)) return;
        const par = p.parent;
        if (p.parentPath.isImportDeclaration() || (par.type === 'ObjectProperty' && par.key === p.node)) return;
        const c = llamada('__tx', [t.stringLiteral(p.node.value)]);
        p.replaceWith(par.type === 'JSXAttribute' ? t.jsxExpressionContainer(c) : c);
        p.skip(); n++;
      },
      JSXText(p) {
        const limpio = p.node.value.replace(/\s+/g, ' ').trim();
        if (!frases.has(limpio)) return;
        const [antes] = p.node.value.match(/^\s*/); const [despues] = p.node.value.match(/\s*$/);
        const nodos = [];
        if (antes && !antes.includes('\n')) nodos.push(t.jsxText(' '));
        nodos.push(t.jsxExpressionContainer(llamada('__tx', [t.stringLiteral(limpio)])));
        if (despues && !despues.includes('\n')) nodos.push(t.jsxText(' '));
        p.replaceWithMultiple(nodos); p.skip(); n++;
      },
      TemplateLiteral(p) {
        if (!p.node.expressions.length || p.parent.type === 'TaggedTemplateExpression') return;
        const plantilla = p.node.quasis.map((q) => q.value.cooked).join('{}');
        if (!frases.has(plantilla)) return;
        p.replaceWith(llamada('__txp', [t.stringLiteral(plantilla), t.arrayExpression(p.node.expressions)]));
        p.skip(); n++;
      },
    });
    if (!n) { console.warn(`frases.json: ninguna frase encontrada en ${fichero}`); continue; }
    const profundidad = path.relative(path.dirname(f), path.join(DESTINO, 'app-i18n/frases.js')).split(path.sep).join('/');
    const codigo = generate(ast, { retainLines: true, jsescOption: { minimal: true } }).code;
    fs.writeFileSync(f, `import { __tx, __txp } from '${profundidad.startsWith('.') ? profundidad : `./${profundidad}`}';\n${codigo}\n`);
    total += n;
  }
  console.log(`Frases fijas traducibles: ${total} en ${Object.keys(porFichero).length} ficheros`);
}
