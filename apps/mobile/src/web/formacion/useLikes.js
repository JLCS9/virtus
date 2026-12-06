// «Me gusta» en los vídeos de Formación (Álvaro, 3-dic-2026).
// Se guardan en la tabla formacion_likes (user_id, contenido_id = id del paso de vídeo, curso, segundo, fecha),
// única por usuario y vídeo: así Admin puede ver qué vídeos gustan más y el alumno tiene sus «Favoritos».
// Mientras la tabla no exista (o si falla la red), se guardan también en el navegador para no perderlos.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../account/supabase';

const claveLS = (userId) => `vl-likes:${userId}`;

function leerLocal(userId) {
  try { return JSON.parse(localStorage.getItem(claveLS(userId)) || '{}') || {}; } catch { return {}; }
}
function guardarLocal(userId, likes) {
  try { localStorage.setItem(claveLS(userId), JSON.stringify(likes)); } catch { /* sin almacenamiento */ }
}

/** → { likes: { [pasoId]: { curso, segundo, fecha } }, listo, alternar(pasoId, curso, segundo), tiene(pasoId) } */
export function useLikes(userId) {
  const [likes, setLikes] = useState({});
  const [listo, setListo] = useState(false);
  const actual = useRef(likes);
  actual.current = likes;

  useEffect(() => {
    if (!userId) return undefined;
    let vivo = true;
    const local = leerLocal(userId);
    (async () => {
      let deBD = null;
      if (supabase) {
        try {
          const { data, error } = await supabase.from('formacion_likes')
            .select('contenido_id, curso, segundo, created_at').eq('user_id', userId);
          if (!error) {
            deBD = {};
            for (const f of data || []) deBD[f.contenido_id] = { curso: f.curso, segundo: f.segundo ?? 0, fecha: f.created_at };
          }
        } catch { deBD = null; }
      }
      if (!vivo) return;
      const unidos = deBD ? { ...local, ...deBD } : local;
      setLikes(unidos);
      guardarLocal(userId, unidos);
      setListo(true);
    })();
    return () => { vivo = false; };
  }, [userId]);

  const alternar = useCallback(async (pasoId, curso, segundo = 0) => {
    if (!userId || !pasoId) return;
    const quitar = Boolean(actual.current[pasoId]);
    const siguiente = { ...actual.current };
    if (quitar) delete siguiente[pasoId];
    else siguiente[pasoId] = { curso, segundo: Math.max(0, Math.round(segundo || 0)), fecha: new Date().toISOString() };
    setLikes(siguiente);
    guardarLocal(userId, siguiente);
    if (!supabase) return;
    try {
      if (quitar) {
        await supabase.from('formacion_likes').delete().eq('user_id', userId).eq('contenido_id', pasoId);
      } else {
        await supabase.from('formacion_likes').upsert(
          { user_id: userId, contenido_id: pasoId, curso, segundo: siguiente[pasoId].segundo },
          { onConflict: 'user_id,contenido_id' },
        );
      }
    } catch { /* queda guardado en el navegador */ }
  }, [userId]);

  return { likes, listo, alternar, tiene: (pasoId) => Boolean(likes[pasoId]) };
}

/** Segundos → «m:ss». */
export function minutoDe(segundos) {
  const s = Math.max(0, Math.round(segundos || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Para abrir un vídeo en un minuto concreto (desde «Favoritos»): se deja el segundo y el vídeo lo recoge al cargar.
export const claveInicio = (pasoId) => `vl-video-inicio:${pasoId}`;
export function fijarInicio(pasoId, segundo) {
  try { sessionStorage.setItem(claveInicio(pasoId), String(Math.max(0, Math.round(segundo || 0)))); } catch { /* nada */ }
}
export function tomarInicio(pasoId) {
  try {
    const v = sessionStorage.getItem(claveInicio(pasoId));
    if (v == null) return 0;
    sessionStorage.removeItem(claveInicio(pasoId));
    return Number(v) || 0;
  } catch { return 0; }
}
