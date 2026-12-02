// Foto de perfil (emoji + color; lib/avatarPerfil.js). La pinta la cabecera («Mi cuenta») y Configuración → Datos
// personales, donde se elige (SelectorFoto). Se lee con useFotoPerfil, que comparte caché: al guardar, recargar()
// actualiza también la cabecera.
import { useState } from 'react';
import { useT } from '../../i18n';
import { supabase } from '../../account/supabase';
import { useDatos } from '../../account/useDatos';
import { EMOJIS_AVATAR, COLORES_AVATAR, avatarDe, normalizarAvatar } from '../../lib/avatarPerfil.js';
import { FONT_BODY, GOLD_REF, LINE, MUTED, NAVY } from '../tokens';

export function useFotoPerfil(userId) {
  return useDatos(userId && supabase ? `foto-perfil:${userId}` : null, async () => {
    const { data, error } = await supabase.from('profiles').select('avatar_emoji, avatar_color').eq('id', userId).maybeSingle();
    return error ? null : data; // sin las columnas todavía: la inicial, como antes
  });
}

export async function guardarFotoPerfil(userId, { emoji, color }) {
  const { error } = await supabase.from('profiles').update(normalizarAvatar({ emoji, color })).eq('id', userId);
  if (error) throw error;
}

export function FotoPerfil({ perfil, nombre, tam = 30 }) {
  const a = avatarDe(perfil);
  return (
    <span aria-hidden style={{
      width: tam, height: tam, flex: `0 0 ${tam}px`, borderRadius: '50%', display: 'grid', placeItems: 'center',
      background: a.fondo, color: a.texto, border: a.color === 'blanco' ? `1px solid ${LINE}` : 'none', boxSizing: 'border-box',
      fontFamily: FONT_BODY, fontWeight: 700, fontSize: a.emoji ? tam * 0.55 : tam * 0.46, lineHeight: 1,
    }}>{a.emoji ?? (nombre ? nombre.trim().charAt(0).toUpperCase() : '?')}</span>
  );
}

const opcion = (sel) => ({
  width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0,
  border: `2px solid ${sel ? GOLD_REF : 'transparent'}`, background: sel ? 'rgba(165,139,38,0.12)' : 'transparent',
  fontSize: 24, lineHeight: 1,
});

/** Elegir emoji y color, con vista previa. onGuardar({ emoji, color }) → promesa. */
export function SelectorFoto({ perfil, nombre, onGuardar, guardando }) {
  const { t } = useT(); const c = (k) => t('portal.cuenta.foto.' + k);
  const inicial = avatarDe(perfil);
  const [emoji, setEmoji] = useState(inicial.emoji);
  const [color, setColor] = useState(inicial.color);
  const rotulo = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, margin: '0 0 8px' };
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <FotoPerfil perfil={{ avatar_emoji: emoji, avatar_color: color }} nombre={nombre} tam={88} />
      </div>
      <div>
        <p style={rotulo}>{c('emoji')}</p>
        <div role="radiogroup" aria-label={c('emoji')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))', gap: 6 }}>
          <button type="button" role="radio" aria-checked={!emoji} onClick={() => setEmoji(null)} title={c('inicial')}
                  style={{ ...opcion(!emoji), fontFamily: FONT_BODY, fontSize: 18, fontWeight: 700, color: NAVY }}>
            {nombre ? nombre.trim().charAt(0).toUpperCase() : 'A'}
          </button>
          {EMOJIS_AVATAR.map((e) => (
            <button key={e} type="button" role="radio" aria-checked={emoji === e} onClick={() => setEmoji(e)} style={opcion(emoji === e)}>{e}</button>
          ))}
        </div>
      </div>
      <div>
        <p style={rotulo}>{c('color')}</p>
        <div role="radiogroup" aria-label={c('color')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {COLORES_AVATAR.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={color === c.id} aria-label={c.id} onClick={() => setColor(c.id)}
                    style={{ ...opcion(color === c.id), width: 40, height: 40 }}>
              <span style={{ width: 28, height: 28, borderRadius: '50%', background: c.fondo, border: `1px solid ${LINE}`, display: 'block' }} />
            </button>
          ))}
        </div>
      </div>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: 0 }}>{c('nota')}</p>
      <button type="button" disabled={guardando} onClick={() => onGuardar({ emoji, color })} style={{
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: '#fff', background: GOLD_REF, border: 'none',
        borderRadius: 999, padding: '12px 24px', cursor: 'pointer', opacity: guardando ? 0.6 : 1,
      }}>{guardando ? t('portal.cuenta.guardando') : t('portal.cuenta.guardar')}</button>
    </div>
  );
}
