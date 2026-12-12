// Cuenta sin suscripción activa. En la web, el portal la manda a la página de su resultado
// (/tests/temperamento/gracias); en la app se le explica y se abre esa misma página.
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { olvidarAcceso, salir } from '@/nativo/cuenta';
import { PAGINA_WEB, abrirWeb } from '@/nativo/navegacion';
import { olvidarIdioma } from '@/nativo/idioma';
import { tApp } from '@/nativo/t';
import { BotonEntrada, FondoEntrada, Marca, ORO, TextoEntrada, TituloEntrada } from '@/nativo/entrada';
import { fuente } from '@/nativo/tema';

export default function SinAcceso() {
  const insets = useSafeAreaInsets();
  return (
    <FondoEntrada>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          <Marca />
          <Text style={{ ...fuente.body(500), fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: ORO, textAlign: 'center', marginBottom: 8 }}>
            {tApp('sin_acceso.eyebrow')}
          </Text>
          <TituloEntrada>{tApp('sin_acceso.titulo')}</TituloEntrada>
          <TextoEntrada style={{ marginTop: 10, marginBottom: 28 }}>{tApp('sin_acceso.texto')}</TextoEntrada>
          <View style={{ gap: 12 }}>
            <BotonEntrada onPress={() => abrirWeb(PAGINA_WEB.resultadoTemperamento)}>{tApp('sin_acceso.ver')}</BotonEntrada>
            {/* Por si se llegó aquí sin haber podido comprobarlo (sin red al abrir): vuelve a intentarlo. */}
            <BotonEntrada
              secundario
              onPress={() => {
                olvidarAcceso();
                router.replace('/portal');
              }}>
              {tApp('sin_acceso.reintentar')}
            </BotonEntrada>
            <BotonEntrada
              secundario
              onPress={async () => {
                olvidarAcceso();
                await olvidarIdioma();
                await salir().catch(() => {});
                router.replace('/login');
              }}>
              {tApp('sin_acceso.salir')}
            </BotonEntrada>
          </View>
        </View>
      </ScrollView>
    </FondoEntrada>
  );
}
