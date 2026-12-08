// Piezas de las pantallas nativas de entrada (acceso y «sin acceso»), con el mismo aspecto que el portal en su
// modo oscuro: fondo negro con un velo dorado arriba, la marca, letras Roboto Slab + Roboto, campos y botones
// redondeados. Son lo primero que ve quien abre la app, así que van a juego con lo que hay dentro.
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

import { fuente } from './tema';

export const NEGRO = '#0A0A0A'; // fondo del modo oscuro del portal
export const CAJA = '#161616';
export const BORDE = 'rgba(255,255,255,0.14)';
export const BLANCO = '#F4F1EA';
export const SUAVE = 'rgba(255,255,255,0.66)';
export const ORO = '#C9AB42';

const logo = require('../web/assets/logo-1.png');

/** Fondo de la pantalla: negro, con un velo de luz dorada que cae desde arriba. */
export function FondoEntrada({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: NEGRO }}>
      <StatusBar style="light" />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(201,171,66,0.20)', 'rgba(201,171,66,0.05)', 'rgba(10,10,10,0)']}
        locations={[0, 0.45, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380 }}
      />
      {children}
    </View>
  );
}

/** La marca: el logo y el nombre de la app. */
export function Marca() {
  return (
    <View style={{ alignItems: 'center', marginBottom: 28 }}>
      <Image source={logo} accessibilityIgnoresInvertColors style={{ width: 72, height: 72, borderRadius: 36 }} />
      <Text style={{ ...fuente.slab(700), fontSize: 30, letterSpacing: 0.4, color: '#fff', marginTop: 14 }}>Magna</Text>
    </View>
  );
}

export function TituloEntrada({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[{ ...fuente.slab(700), fontSize: 26, lineHeight: 32, color: '#fff', textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

export function TextoEntrada({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ ...fuente.body(400), fontSize: 16, lineHeight: 24, color: SUAVE, textAlign: 'center' }, style]}>{children}</Text>;
}

/** Botón en píldora: el principal (claro sobre negro) o el secundario (contorno). */
export function BotonEntrada({
  children,
  onPress,
  secundario,
  ocupado,
  style,
}: {
  children: ReactNode;
  onPress: () => void;
  secundario?: boolean;
  ocupado?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const color = secundario ? '#fff' : NEGRO;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={ocupado}
      style={({ pressed }) => [
        {
          minHeight: 54,
          borderRadius: 27,
          paddingHorizontal: 24,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          backgroundColor: secundario ? 'transparent' : BLANCO,
          borderWidth: secundario ? 1 : 0,
          borderColor: BORDE,
          opacity: ocupado ? 0.7 : pressed ? 0.82 : 1,
        },
        style,
      ]}>
      {ocupado ? <ActivityIndicator color={color} /> : null}
      <Text style={{ ...fuente.body(700), fontSize: 17, color }}>{children}</Text>
    </Pressable>
  );
}

/** Enlace de texto centrado, con zona de toque cómoda. */
export function EnlaceEntrada({ children, onPress, dorado }: { children: ReactNode; onPress: () => void; dorado?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={6} style={{ minHeight: 44, justifyContent: 'center' }}>
      {({ pressed }) => (
        <Text style={{ ...fuente.body(500), fontSize: 16, textAlign: 'center', color: dorado ? ORO : '#fff', opacity: pressed ? 0.6 : 1 }}>{children}</Text>
      )}
    </Pressable>
  );
}

/** Aviso (error u ok) sobre fondo oscuro. */
export function AvisoEntrada({ children, ok }: { children: ReactNode; ok?: boolean }) {
  return (
    <View
      accessibilityRole={ok ? 'text' : 'alert'}
      style={{
        marginBottom: 18,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 16,
        backgroundColor: ok ? 'rgba(111,170,120,0.16)' : 'rgba(214,96,96,0.16)',
        borderWidth: 1,
        borderColor: ok ? 'rgba(111,170,120,0.45)' : 'rgba(214,96,96,0.45)',
      }}>
      <Text style={{ ...fuente.body(400), fontSize: 15, lineHeight: 21, color: ok ? '#BFE3C5' : '#F3B9B9' }}>{children}</Text>
    </View>
  );
}
