import { useEffect, useState } from 'react';
import { tieneAccesoRetos } from './retos';

// ¿Tiene la cuenta la suscripción a Retos activa? `undefined` mientras se comprueba.
// Solo decide qué interfaz enseñar: el servidor lo exige igualmente en cada llamada.
let ultimo; // se recuerda entre pestañas para que la barra inferior no parpadee

export function useAcceso(activo = true) {
  const [acceso, setAcceso] = useState(ultimo);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    let espera;
    // Un fallo al comprobarlo (sin red, sesión renovándose) no echa a nadie del portal: se reintenta unas veces
    // y, si sigue sin poderse, vale lo último que se supo. Solo sin saber nada se da por «sin acceso».
    const comprobar = (intento) => {
      tieneAccesoRetos()
        .then((ok) => { ultimo = ok; if (vivo) setAcceso(ok); })
        .catch(() => {
          if (!vivo) return;
          if (intento < 4) espera = setTimeout(() => comprobar(intento + 1), 1500 * (intento + 1));
          else setAcceso(ultimo ?? false);
        });
    };
    comprobar(0);
    return () => { vivo = false; clearTimeout(espera); };
  }, [activo]);
  return activo ? acceso : undefined;
}

export function olvidarAcceso() { ultimo = undefined; }
