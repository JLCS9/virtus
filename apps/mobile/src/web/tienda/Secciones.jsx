import { useEffect, useRef, useState } from 'react';
import { conR } from '../components/Marca';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BotonFormacion from './BotonFormacion';
import { LocalLink } from '../i18n';
import { productoById } from './productos';
import { useProgresoMetodo } from './useProgresoMetodo';
import FondoRadial, { RadialLateral } from '../components/FondoRadial';
import { PASO_CERTIFICADO } from '../lib/progresoMetodo';
import { C, SLAB, SANS, PAD_Y, RADIO, clamp, contenedor, ladoContenedor, eyebrow, titulo, tarjetaAzul } from './estilo';

gsap.registerPlugin(ScrollTrigger);

const lista = (v) => (Array.isArray(v) ? v : []);
export const sinMovimiento = () => typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Los elementos con data-entra suben y aparecen al entrar en pantalla, uno detrás de otro.
const ENTRADA = { y: 32, escala: 1, paso: 0.08, dur: 0.7 };
const CASCADA = { y: 52, escala: 0.93, paso: 0.15, dur: 0.9 };

export function useEntrada(ref, dep, modo = ENTRADA) {
  useEffect(() => {
    if (!ref.current || sinMovimiento()) return undefined;
    const ctx = gsap.context(() => {
      const els = gsap.utils.toArray('[data-entra]', ref.current);
      // data-entra="suave": sin escala (cabeceras y bloques anchos).
      gsap.set(els, { opacity: 0, y: modo.y, scale: (i, el) => (el.dataset.entra === 'suave' ? 1 : modo.escala) });
      ScrollTrigger.batch(els, {
        start: 'top 90%', once: true,
        onEnter: (grupo) => gsap.to(grupo, {
          opacity: 1, y: 0, scale: 1, duration: modo.dur, ease: 'power3.out',
          stagger: modo.paso, overwrite: true,
        }),
      });
    }, ref);
    return () => ctx.revert();
  }, [ref, dep, modo]);
}

export function Check({ size = 32, fondo = C.gold, trazo = '#fff' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flex: '0 0 auto' }}>
      <circle cx="16" cy="16" r="16" fill={fondo} />
      <path d="M10 16.5l4 4 8-9" stroke={trazo} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Estrellas({ color = C.gold }) {
  return (
    <span role="img" aria-label="5 de 5" style={{ display: 'inline-flex', gap: 3 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" fill={color} />
        </svg>
      ))}
    </span>
  );
}


/* ═══ EL MÉTODO — 9 pasos (2 tests + 7 cursos) y el certificado como destino ═══ */

function Estrella({ size, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" style={{ flex: '0 0 auto', display: 'block' }}>
      <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" fill={color} />
    </svg>
  );
}

export function Metodo({ t, w }) {
  const ref = useRef(null);
  const cols = w >= 1000 ? 3 : w >= 640 ? 2 : 1;
  useEntrada(ref, cols, CASCADA);
  const hechos = useProgresoMetodo();

  const tests = lista(t('tests.cards')).slice(0, 2).map((c) => ({
    etiqueta: t('tienda.metodo_test'), nombre: c.title, texto: c.text, to: c.to, cta: c.cta,
  }));
  const cursos = lista(t('tienda.cursos')).map((c) => ({
    etiqueta: t('tienda.metodo_curso'), nombre: c.nombre, texto: c.texto,
  }));
  const pasos = [...tests, ...cursos].map((p, i) => ({ ...p, n: i + 1 }));
  const certificado = {
    n: PASO_CERTIFICADO, final: true, etiqueta: t('tienda.metodo_destino'),
    nombre: t('tienda.certificado_titulo'), texto: t('tienda.certificado_texto'),
  };
  // A lo ancho solo cuando se queda solo en su fila (3 columnas).
  const ancho = cols === 3;

  const hechoBadge = (color) => (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      fontFamily: SANS, fontWeight: 600, fontSize: 14, letterSpacing: '0.04em', color,
    }}>
      <Check size={26} fondo={C.goldLight} trazo={C.blueNight} />
      {t('tienda.metodo_hecho')}
    </span>
  );

  return (
    <section ref={ref} style={{
      position: 'relative', background: C.blueNight, color: '#fff', padding: `${PAD_Y} 0`,
    }}>
      <div style={contenedor}>
        <header data-entra="suave" style={{ marginBottom: cols === 1 ? 28 : 44 }}>
          <span style={{ ...eyebrow(C.goldLight), marginBottom: 14 }}>{t('tienda.cursos_eyebrow')}</span>
          <h2 style={titulo('#fff')}>{t('tienda.cursos_titulo')}</h2>
          <p style={{
            margin: '18px 0 0', maxWidth: '58ch',
            fontFamily: SANS, fontSize: 18, lineHeight: 1.6, color: C.cream, textWrap: 'pretty',
          }}>{t('tienda.cursos_intro')}</p>
        </header>

        {/* Al pasar el ratón la caja sube un poco y su número se enciende. Se usa `translate`
            (no `transform`) para no pisar la animación de entrada. */}
        <style>{`
          .vl-paso { transition: translate .3s ease, box-shadow .3s ease; }
          .vl-paso-num { transition: color .3s ease; }
          @media (hover: hover) {
            .vl-paso:hover { translate: 0 -8px; box-shadow: 0 28px 50px -24px rgba(0,0,0,.7); }
            .vl-paso:hover .vl-paso-num { color: ${C.gold} !important; }
            .vl-paso:hover .vl-paso-num-azul { color: ${C.goldLight} !important; }
          }
          @media (prefers-reduced-motion: reduce) { .vl-paso { transition: none; } .vl-paso:hover { translate: none; } }
        `}</style>
        <div style={{
          display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`,
          gap: cols === 1 ? 14 : 20,
        }}>
          {pasos.map((c, i) => {
            // Con 3 columnas, alternar una a una ya dibuja un damero; con 2 hay que calcularlo.
            const azul = cols === 2 ? (Math.floor(i / 2) + (i % 2)) % 2 === 0 : i % 2 === 0;
            const hecho = hechos.has(c.n);
            return (
              <article key={c.n} data-entra className="vl-paso" style={{
                boxSizing: 'border-box',
                borderRadius: RADIO,
                padding: cols === 1 ? 24 : 'clamp(24px,2.1vw,30px)',
                background: azul ? tarjetaAzul : '#fff',
                border: `1px solid ${azul ? 'rgba(255,255,255,0.1)' : '#fff'}`,
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                gap: 24,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <span aria-hidden="true" className={azul ? 'vl-paso-num vl-paso-num-azul' : 'vl-paso-num'} style={{
                    fontFamily: SLAB, fontWeight: 700, lineHeight: 0.9,
                    fontSize: cols === 1 ? 48 : 'clamp(48px,4.2vw,60px)',
                    color: hecho
                      ? (azul ? C.goldLight : C.gold)
                      : (azul ? 'rgba(255,255,255,0.16)' : 'rgba(165,139,38,0.32)'),
                  }}>{String(c.n).padStart(2, '0')}</span>
                  {hecho && hechoBadge(azul ? C.goldLight : C.goldDark)}
                </div>
                <div>
                  <span style={{
                    ...eyebrow(azul ? C.goldLight : C.goldDark), fontSize: 13, marginBottom: 10,
                  }}>{c.etiqueta}</span>
                  <h3 style={{
                    margin: 0, fontFamily: SLAB, fontWeight: 700,
                    fontSize: 22, lineHeight: 1.25,
                    color: azul ? '#fff' : C.blueDeep, textWrap: 'balance',
                  }}>{c.nombre}</h3>
                  <p style={{
                    margin: '10px 0 0', fontFamily: SANS, fontSize: 16, lineHeight: 1.6,
                    color: azul ? 'rgba(251,248,241,0.86)' : C.pizarra, textWrap: 'pretty',
                  }}>{c.texto}</p>
                  {c.to && (
                    <LocalLink to={c.to} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16,
                      fontFamily: SANS, fontWeight: 600, fontSize: 16, textDecoration: 'none',
                      color: azul ? C.goldLight : C.goldDark,
                    }}>
                      {c.cta}
                      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </LocalLink>
                  )}
                </div>
              </article>
            );
          })}

          {/* El destino: cierra el camino */}
          <article data-entra style={{
            boxSizing: 'border-box',
            gridColumn: ancho ? '1 / -1' : 'auto',
            borderRadius: RADIO,
            padding: cols === 1 ? 24 : 'clamp(24px,2.4vw,36px)',
            background: 'linear-gradient(120deg, rgba(201,171,66,0.22), rgba(201,171,66,0.06))',
            border: '1px solid rgba(201,171,66,0.55)',
            display: 'flex',
            flexDirection: ancho ? 'row' : 'column',
            alignItems: ancho ? 'center' : 'stretch',
            justifyContent: 'space-between',
            gap: ancho ? 32 : 24,
          }}>
            <div style={{
              display: 'flex', alignItems: ancho ? 'center' : 'flex-start',
              justifyContent: 'space-between', gap: 12, flex: '0 0 auto',
            }}>
              <span aria-hidden="true" style={{
                width: ancho ? 76 : 60, height: ancho ? 76 : 60, borderRadius: '50%',
                background: C.goldLight,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Estrella size={ancho ? 38 : 30} color={C.blueNight} />
              </span>
              {!ancho && hechos.has(certificado.n) && hechoBadge(C.goldLight)}
            </div>
            <div style={{ flex: '1 1 auto', minWidth: 0 }}>
              <span style={{ ...eyebrow(C.goldLight), fontSize: 13, marginBottom: 10 }}>{certificado.etiqueta}</span>
              <h3 style={{
                margin: 0, fontFamily: SLAB, fontWeight: 700,
                fontSize: ancho ? 'clamp(24px,2.2vw,28px)' : 22, lineHeight: ancho ? 1.2 : 1.25,
                color: '#fff', textWrap: 'balance',
              }}>{certificado.nombre}</h3>
              <p style={{
                margin: '10px 0 0', fontFamily: SANS, fontSize: ancho ? 17 : 16, lineHeight: 1.6,
                color: 'rgba(251,248,241,0.9)', textWrap: 'pretty',
              }}>{certificado.texto}</p>
            </div>
            {ancho && hechos.has(certificado.n) && hechoBadge(C.goldLight)}
          </article>
        </div>
      </div>
    </section>
  );
}


/* ═══ TESTIMONIOS — datos + testimonio grande + dos filas que se mueven con el scroll ═══ */

// `datos` permite reutilizar la sección con otros textos (la home): { stats, destacado, lista }.
// `radio` fija las esquinas de las cajas (la home las lleva rectas); sin él, redondeadas.
// `aire`: relleno vertical, para las páginas que piden más espacio entre secciones (la home).
// `radial`: los anillos que entran por la derecha (por defecto sí). `destello`: el resplandor dorado
// detrás del testimonio destacado (Formación para empresas).
export function Testimonios({ t, w, datos = null, radio, aire = PAD_Y, radial = true, destello = false }) {
  const ref = useRef(null);
  const dosCol = w >= 960;
  useEntrada(ref, dosCol);
  const stats = lista(datos ? datos.stats : t('tienda.testimonios_stats'));
  const destacado = datos ? datos.destacado : t('tienda.testimonio_destacado');
  const todos = lista(datos ? datos.lista : t('tienda.testimonios'));
  // Con pocos testimonios, una sola fila.
  const filas = todos.length >= 8
    ? [todos.slice(0, Math.ceil(todos.length / 2)), todos.slice(Math.ceil(todos.length / 2))]
    : [todos];
  const cifras = stats.filter((s) => s.valor);
  const menciones = stats.filter((s) => !s.valor);

  return (
    <section ref={ref} style={{ position: 'relative', isolation: 'isolate', background: '#fff', padding: `${aire} 0`, overflow: 'hidden' }}>
      {/* Los mismos anillos finos de Personas y Tests, entrando por la derecha */}
      {radial && <RadialLateral diametro={w >= 760 ? Math.min(1250, Math.max(900, w * 0.8)) : w * 1.7} top="46%" />}
      <div style={contenedor}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: dosCol ? 'minmax(0,5fr) minmax(0,7fr)' : '1fr',
          gap: dosCol ? 'clamp(40px,5vw,80px)' : 40,
          alignItems: 'center',
        }}>
          <div data-entra>
            <span style={{ ...eyebrow(C.goldDark), marginBottom: 14 }}>{t('tienda.testimonios_eyebrow')}</span>
            <h2 style={titulo(C.blueDeep)}>{t('tienda.testimonios_titulo')}</h2>

            <div style={{ display: 'flex', gap: 'clamp(24px,4vw,48px)', marginTop: 36 }}>
              {cifras.map((s) => (
                <div key={s.valor} style={{ flex: '1 1 0', minWidth: 0 }}>
                  <span style={{
                    display: 'block', fontFamily: SLAB, fontWeight: 700, lineHeight: 1,
                    fontSize: 'clamp(48px,5.4vw,72px)', color: C.blueDeep,
                    fontVariantNumeric: 'tabular-nums',
                  }}>{s.valor}</span>
                  <span style={{
                    display: 'block', marginTop: 10,
                    fontFamily: SANS, fontSize: 16, lineHeight: 1.45, color: C.pizarra,
                  }}>{s.texto}</span>
                </div>
              ))}
            </div>

            {menciones.map((s) => (
              <div key={s.titulo} style={{
                marginTop: 32, paddingTop: 24, borderTop: `1px solid ${C.line}`,
              }}>
                <span style={{
                  display: 'block', fontFamily: SLAB, fontWeight: 700,
                  fontSize: 'clamp(18px,1.6vw,21px)', lineHeight: 1.35, color: C.blueDeep,
                  textWrap: 'balance',
                }}>{s.titulo}</span>
                <span style={{
                  display: 'block', marginTop: 8,
                  fontFamily: SANS, fontSize: 16, lineHeight: 1.45, color: C.pizarra,
                }}>{s.texto}</span>
              </div>
            ))}
          </div>

          {destacado && destacado.texto && (
            <div style={{ position: 'relative' }}>
            {destello && <FondoRadial diametro={Math.min(1000, w * 0.85)} alcance={Math.min(440, w * 0.42)} intensidad={2.6} />}
            <figure data-entra style={{
              margin: 0, boxSizing: 'border-box',
              borderRadius: radio ?? RADIO, padding: 'clamp(28px,4vw,56px)',
              background: `linear-gradient(160deg, ${C.blueDeep}, ${C.blueNight})`,
              color: '#fff',
              display: 'flex', flexDirection: 'column', gap: 28,
            }}>
              <span aria-hidden="true" style={{
                display: 'block', height: 44,
                fontFamily: SLAB, fontWeight: 700, fontSize: 96, lineHeight: 1, color: C.goldLight,
              }}>“</span>
              <blockquote style={{
                margin: 0, fontFamily: SLAB, fontWeight: 400,
                fontSize: 'clamp(19px,1.75vw,24px)', lineHeight: 1.55, color: '#fff',
                textWrap: 'pretty',
              }}>{destacado.texto}</blockquote>
              <figcaption style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: 16, flexWrap: 'wrap',
                paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.16)',
              }}>
                <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 17, color: '#fff' }}>{destacado.autor}</span>
                <Estrellas color={C.goldLight} />
              </figcaption>
            </figure>
            </div>
          )}
        </div>
      </div>

      {todos.length > 0 && <FilasConScroll filas={filas} w={w} radio={radio} />}
    </section>
  );
}

// Dos filas a sangre en bucle. Avanzan solas muy despacio (la de arriba hacia la izquierda,
// la de abajo hacia la derecha) y el scroll vertical las empuja un poco en ese sentido,
// con inercia. Se paran al pasar el ratón por encima y se pueden arrastrar.
const DERIVA = 16;      // px por segundo cuando nadie toca nada
const EMPUJE = 0.22;    // px de fila por cada px de scroll vertical
const SUAVIDAD = 3.2;   // menor = más inercia

// `render(item, clave, oculta, ancho)` y `anchoTarjeta` permiten usar otras tarjetas (los cursos de la home).
export function FilasConScroll({ filas, w, radio, render, anchoTarjeta, margenArriba }) {
  const wrapRef = useRef(null);
  const pistaRefs = useRef([]);
  const [quieto] = useState(sinMovimiento);

  const lado = Math.round(ladoContenedor(w));
  const hueco = w < 760 ? 14 : 20;
  const cardW = anchoTarjeta || Math.round(w < 760 ? clamp(w - 72, 260, 320) : clamp(w * 0.27, 300, 380));
  const total = filas.reduce((n, f) => n + f.length, 0);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (quieto || !wrap) return undefined;
    const filasEst = pistaRefs.current.filter(Boolean).map((el, i) => ({
      el,
      dir: i % 2 === 0 ? -1 : 1,
      periodo: Number(el.dataset.periodo),
      x: 0, meta: 0, deriva: 1, derivaMeta: 1, encima: false, arrastre: null,
    }));

    let raf = 0;
    let antesT = 0;
    let antesY = window.scrollY;
    const paso = (ahora) => {
      raf = requestAnimationFrame(paso);
      const dt = antesT ? Math.min(0.05, (ahora - antesT) / 1000) : 0;
      antesT = ahora;
      const dy = window.scrollY - antesY;
      antesY = window.scrollY;
      const k = 1 - Math.exp(-dt * SUAVIDAD);
      filasEst.forEach((f) => {
        f.derivaMeta = f.encima || f.arrastre ? 0 : 1;
        f.deriva += (f.derivaMeta - f.deriva) * Math.min(1, dt * 4);
        f.meta += f.dir * (DERIVA * dt * f.deriva + dy * EMPUJE);
        f.x += (f.meta - f.x) * (f.arrastre ? 1 : k);
        const pos = (((f.x % f.periodo) - f.periodo) % f.periodo);
        f.el.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;
      });
    };

    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) {
        antesT = 0;
        antesY = window.scrollY;
        raf = requestAnimationFrame(paso);
      }
    }, { rootMargin: '120px 0px' });
    io.observe(wrap);

    const limpiar = filasEst.map((f) => {
      const fila = f.el.parentElement;
      const entra = (e) => { if (e.pointerType === 'mouse') f.encima = true; };
      const sale = () => { f.encima = false; };
      const baja = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        f.arrastre = { id: e.pointerId, x: e.clientX };
      };
      const mueve = (e) => {
        if (!f.arrastre || f.arrastre.id !== e.pointerId) return;
        f.meta += e.clientX - f.arrastre.x;
        f.arrastre.x = e.clientX;
      };
      const sube = (e) => {
        if (f.arrastre && f.arrastre.id === e.pointerId) f.arrastre = null;
      };
      fila.addEventListener('pointerenter', entra);
      fila.addEventListener('pointerleave', sale);
      fila.addEventListener('pointerdown', baja);
      window.addEventListener('pointermove', mueve, { passive: true });
      window.addEventListener('pointerup', sube);
      window.addEventListener('pointercancel', sube);
      return () => {
        fila.removeEventListener('pointerenter', entra);
        fila.removeEventListener('pointerleave', sale);
        fila.removeEventListener('pointerdown', baja);
        window.removeEventListener('pointermove', mueve);
        window.removeEventListener('pointerup', sube);
        window.removeEventListener('pointercancel', sube);
      };
    });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      limpiar.forEach((f) => f());
    };
  }, [quieto, cardW, hueco, total, w]);

  // El bucle necesita, además del original, copias suficientes para llenar el ancho de pantalla.
  // Acotado: con un ancho de tarjeta nulo o negativo saldría un número infinito de copias.
  const copias = (fila) => Math.min(12, Math.max(2, Math.ceil(w / Math.max(1, fila.length * (cardW + hueco))) + 1));
  const borde = Math.min(lado, 96);
  const mascara = `linear-gradient(90deg, transparent 0, #000 ${borde}px, #000 calc(100% - ${borde}px), transparent 100%)`;

  const tarjeta = (c, clave, oculta) => (render ? render(c, clave, oculta, cardW) : (
    <figure key={clave} aria-hidden={oculta ? 'true' : undefined} style={{
      margin: 0, boxSizing: 'border-box', flex: `0 0 ${cardW}px`,
      borderRadius: radio ?? RADIO, padding: w < 760 ? 24 : 30,
      background: C.page,
      display: 'flex', flexDirection: 'column', gap: 18,
    }}>
      <Estrellas />
      <blockquote style={{
        margin: 0, fontFamily: SANS, fontSize: 17, lineHeight: 1.6, color: C.pizarra,
        textWrap: 'pretty',
      }}>{c.texto}</blockquote>
      <figcaption style={{
        marginTop: 'auto', paddingTop: 6,
        fontFamily: SANS, fontWeight: 600, fontSize: 16, color: C.blueDeep,
      }}>{c.autor}</figcaption>
    </figure>
  ));

  return (
    <div ref={wrapRef} style={{
      marginTop: margenArriba ?? 'clamp(40px,5vw,72px)',
      display: 'flex', flexDirection: 'column', gap: hueco,
      WebkitMaskImage: mascara, maskImage: mascara,
    }}>
      <style>{'.vl-fila-testimonios{scrollbar-width:none;-ms-overflow-style:none}.vl-fila-testimonios::-webkit-scrollbar{display:none}'}</style>
      {filas.map((fila, i) => (
        <div
          key={i}
          className="vl-fila-testimonios"
          style={quieto
            ? { overflowX: 'auto', padding: `0 ${lado}px` }
            : { overflow: 'hidden', cursor: 'grab', touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none' }}
        >
          <div
            ref={(el) => { pistaRefs.current[i] = el; }}
            data-periodo={fila.length * (cardW + hueco)}
            style={{
              display: 'flex', gap: hueco, width: 'max-content',
              paddingRight: quieto ? 0 : hueco, boxSizing: 'content-box',
              willChange: quieto ? 'auto' : 'transform',
            }}
          >
            {fila.map((c) => tarjeta(c, c.clave || c.autor, false))}
            {!quieto && Array.from({ length: copias(fila) - 1 }, (_, k) => (
              fila.map((c) => tarjeta(c, `${c.clave || c.autor}-${k + 2}`, true))
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}


/* ═══ EMPIEZA HOY — todo lo que incluye + precio ═══ */

export function precioCorto(producto) {
  if (!producto || !producto.precio) return null;
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: producto.moneda,
    minimumFractionDigits: Number.isInteger(producto.precio) ? 0 : 2,
  }).format(producto.precio);
}

export function EmpiezaHoy({ t, w, headerH = 81 }) {
  const ref = useRef(null);
  const dosCol = w >= 960;
  useEntrada(ref, dosCol);
  const beneficios = lista(t('tienda.beneficios'));
  const incluye = lista(t('tienda.empieza_lista'));
  const producto = productoById('formacion');
  const precio = precioCorto(producto);

  return (
    <section ref={ref} style={{ background: '#fff', padding: `${PAD_Y} 0` }}>
      {/* Prueba: la sección va en blanco y todo su contenido dentro de una caja gris */}
      <div style={contenedor}>
        <div style={{
          boxSizing: 'border-box', background: C.page, borderRadius: RADIO,
          padding: w < 640 ? '28px 12px' : 'clamp(32px,4.5vw,64px)',
        }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: dosCol ? 'minmax(0,7fr) minmax(0,5fr)' : '1fr',
          gap: dosCol ? 'clamp(40px,5vw,72px)' : 36,
          alignItems: 'start',
        }}>
          {/* Lo que te llevas */}
          <div>
            <div data-entra>
              <span style={{ ...eyebrow(C.goldDark), marginBottom: 14 }}>{t('tienda.beneficios_eyebrow')}</span>
              <h2 style={titulo(C.blueDeep)}>{t('tienda.beneficios_titulo')}</h2>
            </div>
            <ul style={{
              listStyle: 'none', margin: '32px 0 0', padding: 0,
              display: 'flex', flexDirection: 'column', gap: 16,
            }}>
              {beneficios.map((it, i) => (
                <li key={it.title} data-entra style={{
                  boxSizing: 'border-box', borderRadius: RADIO,
                  padding: w < 640 ? 24 : '28px 32px',
                  background: '#fff',
                  // En móvil, dentro de la caja gris, el número va encima para que el texto tenga ancho.
                  display: 'flex', flexDirection: w < 640 ? 'column' : 'row', alignItems: 'flex-start', gap: w < 640 ? 10 : 24,
                }}>
                  <span aria-hidden="true" style={{
                    flex: '0 0 auto', fontFamily: SLAB, fontWeight: 700, lineHeight: 0.9,
                    fontSize: w < 640 ? 40 : 52, color: 'rgba(165,139,38,0.4)',
                  }}>{String(i + 1).padStart(2, '0')}</span>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{
                      margin: 0, fontFamily: SLAB, fontWeight: 700, fontSize: 22, lineHeight: 1.25,
                      color: C.blueDeep, textWrap: 'balance',
                    }}>{it.title}</h3>
                    <p style={{
                      margin: '8px 0 0', fontFamily: SANS, fontSize: 17, lineHeight: 1.6,
                      color: C.pizarra, textWrap: 'pretty',
                    }}>{it.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Empieza hoy: qué incluye + precio */}
          <aside data-entra style={{
            boxSizing: 'border-box',
            ...(dosCol ? { position: 'sticky', top: headerH + 32 } : null),
            borderRadius: RADIO, padding: 'clamp(28px,3vw,40px)',
            background: `linear-gradient(160deg, ${C.blueDeep}, ${C.blueNight})`,
            color: '#fff',
          }}>
            <span style={eyebrow(C.goldLight)}>{t('tienda.empieza_eyebrow')}</span>
            <h3 style={{
              margin: '14px 0 0', fontFamily: SLAB, fontWeight: 700,
              fontSize: 'clamp(24px,2.2vw,28px)', lineHeight: 1.2, color: '#fff', textWrap: 'balance',
            }}>{conR(t('tienda.empieza_titulo'))}</h3>
            <span style={{
              display: 'block', margin: '24px 0 16px',
              fontFamily: SANS, fontWeight: 600, fontSize: 16, color: C.cream,
            }}>{t('tienda.empieza_incluye')}</span>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {incluye.map((texto) => (
                <li key={texto} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12,
                  fontFamily: SANS, fontSize: 17, lineHeight: 1.45, color: C.cream,
                }}>
                  <Check size={24} fondo={C.goldLight} trazo={C.blueNight} />
                  <span>{texto}</span>
                </li>
              ))}
            </ul>

            <div style={{
              display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap',
              marginTop: 28, paddingTop: 26, borderTop: '1px solid rgba(255,255,255,0.16)',
            }}>
              <span style={{
                fontFamily: SLAB, fontWeight: 700, lineHeight: 1,
                fontSize: 'clamp(52px,5.2vw,72px)', color: '#fff',
              }}>{precio || t('tienda.precio_consultar')}</span>
              {precio && (
                <span style={{ fontFamily: SANS, fontSize: 17, color: C.cream }}>{t('tienda.empieza_pago')}</span>
              )}
            </div>
            <div style={{ marginTop: 26 }}>
              <BotonFormacion style={{ display: 'block', textAlign: 'center' }}>
                {t('tienda.hero_cta')}
              </BotonFormacion>
            </div>
          </aside>
        </div>
        </div>
      </div>
    </section>
  );
}


/* ═══ FAQ ═══ */

// `preguntas`, `etiqueta`, `tituloFaq`: para reutilizarlo con otras preguntas (p. ej. Formación
// para empresas). Sin ellos, las de Formación.
export function Faq({ t, w, headerH = 81, preguntas: lasPreguntas, etiqueta, tituloFaq }) {
  const ref = useRef(null);
  const dosCol = w >= 960;
  useEntrada(ref, dosCol);
  const [abierta, setAbierta] = useState(0);
  const preguntas = lista(lasPreguntas ?? t('tienda.faq'));

  return (
    <section ref={ref} style={{ background: '#fff', padding: `${PAD_Y} 0` }}>
      <div style={contenedor}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: dosCol ? 'minmax(0,5fr) minmax(0,7fr)' : '1fr',
          gap: dosCol ? 'clamp(40px,5vw,72px)' : 28,
          alignItems: 'start',
        }}>
          <div data-entra style={dosCol ? { position: 'sticky', top: headerH + 32 } : null}>
            {(etiqueta ?? t('tienda.faq_eyebrow')) && <span style={{ ...eyebrow(C.goldDark), marginBottom: 14 }}>{etiqueta ?? t('tienda.faq_eyebrow')}</span>}
            <h2 style={titulo(C.blueDeep)}>{tituloFaq ?? t('tienda.faq_titulo')}</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {preguntas.map((f, i) => {
              const abre = abierta === i;
              return (
                <div key={f.q} data-entra style={{ borderRadius: RADIO, background: C.page, overflow: 'hidden' }}>
                  <h3 style={{ margin: 0 }}>
                    <button
                      type="button"
                      aria-expanded={abre}
                      aria-controls={`faq-formacion-${i}`}
                      onClick={() => setAbierta(abre ? -1 : i)}
                      style={{
                        width: '100%', boxSizing: 'border-box',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20,
                        padding: w < 760 ? '20px' : '22px 26px',
                        background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                        fontFamily: SLAB, fontWeight: 700, fontSize: w < 760 ? 18 : 20, lineHeight: 1.3,
                        color: C.blueDeep,
                      }}
                    >
                      <span>{f.q}</span>
                      <span aria-hidden="true" style={{
                        flex: '0 0 auto', width: 36, height: 36, borderRadius: '50%',
                        background: abre ? C.blueDeep : '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'background 0.25s ease',
                      }}>
                        <svg width="14" height="14" viewBox="0 0 14 14" style={{
                          transform: abre ? 'rotate(45deg)' : 'none', transition: 'transform 0.25s ease',
                        }}>
                          <path d="M7 1v12M1 7h12" stroke={abre ? '#fff' : C.blueDeep} strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`faq-formacion-${i}`}
                    role="region"
                    aria-hidden={!abre}
                    style={{
                      display: 'grid', gridTemplateRows: abre ? '1fr' : '0fr',
                      transition: 'grid-template-rows 0.3s ease',
                    }}
                  >
                    <div style={{ overflow: 'hidden' }}>
                      <p style={{
                        margin: 0, padding: w < 760 ? '0 20px 22px' : '0 26px 26px', maxWidth: '62ch',
                        fontFamily: SANS, fontSize: 17, lineHeight: 1.6, color: C.pizarra,
                        textWrap: 'pretty',
                      }}>{conR(f.a)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}


/* ═══ CTA FINAL ═══ */

const RAYAS = Array.from({ length: 81 }, (_, i) => -60 + i * 1.5);

export function CierreFinal({ t, w }) {
  const ref = useRef(null);
  useEntrada(ref, w >= 760);
  const movil = w < 760;
  const lineas = String(t('tienda.hero_titulo')).split('\n');
  const radio = movil ? 300 : 520;

  return (
    <section ref={ref} style={{ background: '#fff', padding: `0 0 ${PAD_Y}` }}>
      <div style={contenedor}>
        <div data-entra style={{
          position: 'relative', overflow: 'hidden', boxSizing: 'border-box',
          borderRadius: RADIO,
          padding: movil ? '56px 24px 64px' : 'clamp(72px,8vw,112px) 48px',
          background: `linear-gradient(160deg, ${C.blueDeep}, ${C.blueNight})`,
          color: '#fff', textAlign: 'center',
        }}>
          {/* El dial del anillo de cursos, como remate */}
          <div aria-hidden="true" style={{
            position: 'absolute', left: '50%', top: `calc(100% + ${radio - (movil ? 44 : 70)}px)`,
            width: 0, height: 0,
          }}>
            {RAYAS.map((a) => (
              <span key={a} style={{
                position: 'absolute', left: 0, top: 0, width: 2, height: 16,
                marginLeft: -1, marginTop: -8, borderRadius: 1,
                background: Math.abs(a) <= 10.5 ? C.goldLight : 'rgba(255,255,255,0.22)',
                transform: `rotate(${a}deg) translateY(${-radio}px)`,
              }} />
            ))}
          </div>

          <div style={{ position: 'relative', maxWidth: 760, margin: '0 auto' }}>
            <span style={{ ...eyebrow(C.goldLight), marginBottom: 18 }}>{t('tienda.cierre_eyebrow')}</span>
            <h2 style={{ ...titulo('#fff'), fontSize: 'clamp(30px,4.2vw,54px)', lineHeight: 1.1 }}>
              {lineas.map((l, i) => (
                <span key={l} style={{ display: 'block', color: i === lineas.length - 1 ? C.goldLight : '#fff' }}>{l}</span>
              ))}
            </h2>
            <p style={{
              margin: '24px auto 0', maxWidth: '52ch',
              fontFamily: SANS, fontSize: 18, lineHeight: 1.6, color: C.cream, textWrap: 'pretty',
            }}>{t('tienda.cierre_titulo')}</p>
            <div style={{ marginTop: 36 }}>
              <BotonFormacion>{t('tienda.cierre_cta')}</BotonFormacion>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
