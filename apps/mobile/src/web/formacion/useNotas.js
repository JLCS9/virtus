import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../account/supabase';

// --- localStorage fallback (mismo comportamiento que antes) ---
const claveLS = (userId, cursoId) => `vl-notas:${userId}:${cursoId}`;

const RENAME_MAP = { curso1: 'modulo1', curso2: 'modulo2', curso3: 'modulo3', curso4: 'modulo4', curso5: 'modulo5', curso7: 'modulo7' };
function migrarClaveNotasLS(userId, cursoId) {
  const viejo = RENAME_MAP[cursoId];
  if (!viejo) return;
  try {
    const claveVieja = `vl-notas:${userId}:${viejo}`;
    const claveNueva = claveLS(userId, cursoId);
    const datos = localStorage.getItem(claveVieja);
    if (datos && !localStorage.getItem(claveNueva)) {
      localStorage.setItem(claveNueva, datos);
      localStorage.removeItem(claveVieja);
    }
  } catch {}
}

function leerNotasLS(userId, cursoId) {
  migrarClaveNotasLS(userId, cursoId);
  try {
    const raw = localStorage.getItem(claveLS(userId, cursoId));
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function useNotasLS(userId, moduloId) {
  const [notas, setNotas] = useState(() => leerNotasLS(userId, moduloId));

  const persistir = useCallback((nuevas) => {
    try { localStorage.setItem(claveLS(userId, moduloId), JSON.stringify(nuevas)); } catch {}
    setNotas(nuevas);
  }, [userId, moduloId]);

  return {
    notas,
    cargando: false,
    agregar(pasoId, texto) {
      const entrada = { id: Date.now().toString(36), texto, fecha: new Date().toISOString() };
      persistir({ ...notas, [pasoId]: [...(notas[pasoId] ?? []), entrada] });
      return entrada.id;
    },
    eliminar(pasoId, notaId) {
      const lista = (notas[pasoId] ?? []).filter((n) => n.id !== notaId);
      const nuevas = { ...notas };
      if (lista.length === 0) delete nuevas[pasoId];
      else nuevas[pasoId] = lista;
      persistir(nuevas);
    },
    editar(pasoId, notaId, nuevoTexto) {
      const lista = (notas[pasoId] ?? []).map((n) =>
        n.id === notaId ? { ...n, texto: nuevoTexto } : n
      );
      persistir({ ...notas, [pasoId]: lista });
    },
  };
}

// --- Supabase ---
function useNotasBD(userId) {
  const [notas, setNotas] = useState({});
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    setCargando(true);

    supabase
      .from('notas_formacion')
      .select('id, contenido_id, texto, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) {
          console.warn('[formacion] Error cargando notas:', error.message);
          setCargando(false);
          return;
        }
        const mapa = {};
        for (const r of data ?? []) {
          if (!mapa[r.contenido_id]) mapa[r.contenido_id] = [];
          mapa[r.contenido_id].push({ id: r.id, texto: r.texto, fecha: r.created_at });
        }
        setNotas(mapa);
        setCargando(false);
      });

    return () => { vivo = false; };
  }, [userId]);

  // Una nota recién creada lleva un id provisional hasta que la BD devuelve el suyo. Quien la siga
  // editando (el guardado automático del bloc) usa siempre el provisional: aquí se traduce al real,
  // esperando al alta si aún no ha llegado. Así una nota que se escribe con pausas es UNA fila, no
  // una por pausa (bug de notas duplicadas, 1-dic-2026).
  const altas = useRef(new Map()); // id provisional → Promise<id real | null>
  const colas = useRef(new Map()); // id → último guardado en curso de esa nota

  const idReal = useCallback((notaId) => altas.current.get(notaId) ?? Promise.resolve(notaId), []);

  const agregar = useCallback((pasoId, texto) => {
    const tempId = `tmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const fecha = new Date().toISOString();

    setNotas((prev) => ({
      ...prev,
      [pasoId]: [...(prev[pasoId] ?? []), { id: tempId, texto, fecha }],
    }));

    const alta = supabase.from('notas_formacion').insert({
      user_id: userId,
      contenido_id: pasoId,
      texto,
    }).select('id').single().then(({ data, error }) => {
      if (error) {
        console.warn('[formacion] Error guardando nota:', error.message);
        return null;
      }
      return data.id;
    });
    altas.current.set(tempId, alta);
    return tempId;
  }, [userId]);

  const eliminar = useCallback((pasoId, notaId) => {
    setNotas((prev) => {
      const lista = (prev[pasoId] ?? []).filter((n) => n.id !== notaId);
      const nuevas = { ...prev };
      if (lista.length === 0) delete nuevas[pasoId];
      else nuevas[pasoId] = lista;
      return nuevas;
    });

    idReal(notaId).then((id) => {
      if (!id) return;
      supabase.from('notas_formacion').delete().eq('id', id).then(({ error }) => {
        if (error) console.warn('[formacion] Error eliminando nota:', error.message);
      });
    });
  }, [idReal]);

  const editar = useCallback((pasoId, notaId, nuevoTexto) => {
    setNotas((prev) => {
      const lista = (prev[pasoId] ?? []).map((n) =>
        n.id === notaId ? { ...n, texto: nuevoTexto } : n
      );
      return { ...prev, [pasoId]: lista };
    });

    // En fila por nota: cada guardado espera al anterior, así el último texto es el que queda.
    const previo = colas.current.get(notaId) ?? Promise.resolve();
    const siguiente = previo.then(() => idReal(notaId)).then(async (id) => {
      if (!id) return;
      const { error } = await supabase.from('notas_formacion').update({ texto: nuevoTexto }).eq('id', id);
      if (error) console.warn('[formacion] Error editando nota:', error.message);
    });
    colas.current.set(notaId, siguiente);
  }, [idReal]);

  return { notas, cargando, agregar, eliminar, editar };
}

// --- Hook público: elige BD o localStorage ---
// La decisión se toma a nivel de módulo (supabase es constante), así no se
// viola la regla de hooks de React (siempre se llama la misma implementación).
export const useNotas = supabase
  ? function useNotas(userId) { return useNotasBD(userId); }
  : function useNotas(userId, moduloId) { return useNotasLS(userId, moduloId); };
