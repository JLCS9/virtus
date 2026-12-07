# Virtus

App móvil del sistema de Liderazgo Virtuoso® de Alexandre Havard. Submarca de Virtuous Leadership (brandbook 1.0, 2026).

## Estructura

| Ruta | Contenido |
|---|---|
| `apps/mobile` | App Expo (SDK 57, Expo Router, TypeScript). Rutas en `src/app`: login, sin acceso y el portal. |
| `apps/mobile/src/web` | **Copia del portal /app de la web** (virtuous-leadership-web). No se edita a mano: `node scripts/sync-web.mjs ../virtuous-leadership-web`. |
| `apps/mobile/src/portal` | `PortalWeb.tsx`: componente DOM de Expo que pinta ese portal tal cual dentro de la app. |
| `apps/mobile/src/nativo` | Lado nativo: cuenta y sesión, y notificaciones push según `preferencias_notificaciones`. |
| `packages/tokens` | Tokens de diseño del brandbook (color, tipografía, espaciado). |
| `packages/method` | Lógica pura del método: motor de tests, 12 tipos, virtud-desafío, reglas de reto, validador, semana. |
| `packages/content` | Contenido semilla por idioma (JSON). **Todo en BORRADOR** salvo los fragmentos del glosario. |
| `supabase/` | Migración (RLS + cifrado de campo), Edge Functions y `seed.sql` generado. |

## Desarrollo

La app es el portal de virtuousleadership.com/es/app: mismos bloques, textos, estilos y consultas, porque es el mismo código. Para traer los cambios de la web:

```bash
node scripts/sync-web.mjs ../virtuous-leadership-web
```

**Idiomas** (es, en, fr; ru donde la web lo tenga): la app va en el idioma de la cuenta (`profiles.locale`, el del alta). Lo que la web aún no trae traducido lo pone la app en `scripts/sync-web/overrides/app-i18n/` (textos del Camino y del examen, frases fijas de la bienvenida, citas y retos). Los retos en inglés y francés salen del Excel:

```bash
python3 scripts/retos-idiomas.py docs/biblioteca-retos_ES-EN-FR.xlsx
```

**Pantallas** (las mismas que el bloque «Portal /app» de `src/App.jsx` en la web, en `PortalWeb.tsx`): Hoy (`app/hoy`), Camino en una sola página (`app/reflexion/Historial`: ciclo, hábitos, entorno e historial; `camino/dia/:fecha`), el recorrido de primer uso (`app/hoy/GuiaPrimerUso`), la bienvenida nueva (`app/bienvenida/OnboardingMagna`), reflexiones (diaria, virtud, misión, libre), Citas, Misión, Formación, Perfil, Horarios… Las llamadas de la web a su API con ruta relativa (`/api/magna/…`, `/api/pago/…`) van a virtuousleadership.com.

**Retoques para el móvil**: la web no se toca en la copia; lo propio de la app (toques, espacios, barra de pestañas en pantallas estrechas, zonas seguras) va en la hoja `vl-app-movil` de `apps/mobile/src/portal/puente.ts`.

Los avisos (reto, cita de mediodía, reflexión y formación semanal) los programa el móvil a las horas de `preferencias_notificaciones` (lo que el usuario elige en la bienvenida y en «Tu día a día»), en su zona horaria; cada momento del día tiene su interruptor (`aviso_reto`, `aviso_cita`, `aviso_reflexion`). Se reprograman al abrir la app, al volver a ella y al salir de Horarios, Bienvenida o Perfil.

```bash
pnpm install
pnpm test                      # Vitest del método y del contenido
pnpm --filter mobile typecheck
pnpm --filter mobile start     # Expo Go (QR) o pulsa w para web
```

La app funciona entera en el dispositivo sin backend. Para activar cuentas, sincronización, invitaciones y la adaptación de retos con IA, copia `apps/mobile/.env.example` a `apps/mobile/.env` y rellénalo.

## Backend (Supabase, región UE)

1. Crear proyecto en región UE y enlazarlo: `supabase link --project-ref <ref>`.
2. Crear en Vault el secreto `virtus_field_key` (clave larga aleatoria) para el cifrado de campo.
3. `supabase db push` y luego `pnpm seed:build && psql "$DATABASE_URL" -f supabase/seed.sql`.
4. Secretos de funciones (`supabase/.env.example`): Bedrock UE (`AWS_BEARER_TOKEN_BEDROCK`, `BEDROCK_REGION`, `BEDROCK_MODEL_*`), seudonimizador (`SEUDONIMIZADOR_URL`, `SEUDONIMIZADOR_TOKEN`), `INVITE_BASE_URL`. Retos: `python3 scripts/import-retos-havard.py` genera `supabase/seed_retos.sql` (aplicarlo tras las migraciones).
5. `supabase functions deploy`.

La IA solo redacta el reto del día (`adapt-challenge`), sin chat. Si falla, la app muestra el reto base.

## Pendiente de contenido y aprobación

- Test de temperamento oficial de virtuousleadership.com (preguntas + puntuación). El actual es un borrador de desarrollo.
- Retos base, descripciones de los 12 tipos y test de carácter: sustituir por textos validados (Del temperamento al carácter, Crecer con tu temperamento, Creados para la grandeza).
- Hex de la Crema, wordmark «Virtus», excepción de voz (tuteo), lista de clásicos, derechos por territorio, prácticas espirituales.
