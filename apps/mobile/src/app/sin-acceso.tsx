// Cuenta sin suscripción activa. En la web, el portal la manda a la página de su resultado
// (/tests/temperamento/gracias); en la app se le explica y se abre esa misma página.
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { olvidarAcceso, salir } from '@/nativo/cuenta';
import { PAGINA_WEB, abrirWeb } from '@/nativo/navegacion';
import { olvidarIdioma } from '@/nativo/idioma';
import { tApp } from '@/nativo/t';
import { BEIGE } from '@/nativo/tema';
import { Boton, Eyebrow, Parrafo, Tarjeta, Titulo } from '@/nativo/ui';

export default function SinAcceso() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: BEIGE }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 48, paddingBottom: insets.bottom + 48, paddingHorizontal: 18 }}>
      <Tarjeta>
        <Eyebrow>{tApp('sin_acceso.eyebrow')}</Eyebrow>
        <Titulo tam={26} style={{ marginTop: 10, marginBottom: 10 }}>
          {tApp('sin_acceso.titulo')}
        </Titulo>
        <Parrafo style={{ marginBottom: 22 }}>{tApp('sin_acceso.texto')}</Parrafo>
        <View style={{ gap: 12 }}>
          <Boton variante="sobreClaro" flecha ancho onPress={() => abrirWeb(PAGINA_WEB.resultadoTemperamento)}>
            {tApp('sin_acceso.ver')}
          </Boton>
          <Boton
            variante="contorno"
            ancho
            onPress={async () => {
              olvidarAcceso();
              await olvidarIdioma();
              await salir().catch(() => {});
              router.replace('/login');
            }}>
            {tApp('sin_acceso.salir')}
          </Boton>
        </View>
      </Tarjeta>
    </ScrollView>
  );
}
