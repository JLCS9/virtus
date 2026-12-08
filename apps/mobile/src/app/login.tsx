// Acceso (src/pages/Login.jsx de la web): email + contraseña, «¿Has olvidado tu contraseña?» y enlace al test.
// Es la primera pantalla de la app: lleva la marca y el mismo aspecto que el portal (ver nativo/entrada.tsx).
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { AccountError, hayCuentas, sendPasswordReset, signIn, useSession } from '@/nativo/cuenta';
import { AvisoEntrada, BORDE, BotonEntrada, CAJA, EnlaceEntrada, FondoEntrada, Marca, ORO, SUAVE, TextoEntrada, TituloEntrada } from '@/nativo/entrada';
import { PAGINA_WEB, abrirWeb } from '@/nativo/navegacion';
import { t } from '@/nativo/t';
import { fuente } from '@/nativo/tema';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Ojo({ visible }: { visible: boolean }) {
  const p = { stroke: SUAVE, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" {...p} />
      <Circle cx="12" cy="12" r="3" {...p} />
      {visible ? <Line x1="4" y1="4" x2="20" y2="20" {...p} /> : null}
    </Svg>
  );
}

function Campo({
  label,
  value,
  onChangeText,
  password,
  refCampo,
  onSubmit,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  password?: boolean;
  refCampo?: React.RefObject<TextInput | null>;
  onSubmit?: () => void;
}) {
  const [foco, setFoco] = useState(false);
  const [ver, setVer] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ ...fuente.body(500), fontSize: 15, color: '#fff', marginBottom: 8 }}>{label}</Text>
      <View>
        <TextInput
          ref={refCampo}
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          onSubmitEditing={onSubmit}
          returnKeyType={password ? 'go' : 'next'}
          submitBehavior={password ? 'blurAndSubmit' : 'submit'}
          secureTextEntry={password && !ver}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardAppearance="dark"
          selectionColor={ORO}
          keyboardType={password ? 'default' : 'email-address'}
          textContentType={password ? 'password' : 'emailAddress'}
          autoComplete={password ? 'current-password' : 'email'}
          style={{
            ...fuente.body(400),
            fontSize: 17,
            minHeight: 54,
            paddingVertical: 14,
            paddingLeft: 18,
            paddingRight: password ? 56 : 18,
            backgroundColor: CAJA,
            color: '#fff',
            borderWidth: 1,
            borderColor: foco ? ORO : BORDE,
            borderRadius: 16,
          }}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ver ? 'Ocultar' : 'Mostrar'}
            onPress={() => setVer((v) => !v)}
            style={{ position: 'absolute', right: 5, top: 0, bottom: 0, width: 46, alignItems: 'center', justifyContent: 'center' }}>
            <Ojo visible={ver} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const campoClave = useRef<TextInput>(null);

  const cabecera = (
    <>
      <Marca />
      <TituloEntrada>{t('panel.login_title')}</TituloEntrada>
    </>
  );

  if (!hayCuentas) {
    return (
      <View>
        {cabecera}
        <TextoEntrada style={{ marginTop: 10, marginBottom: 24 }}>{t('panel.no_accounts')}</TextoEntrada>
        <BotonEntrada onPress={() => abrirWeb(PAGINA_WEB.testTemperamento)}>{t('panel.take_test')}</BotonEntrada>
      </View>
    );
  }

  async function submit() {
    if (busy) return;
    setError(null);
    setResetSent(false);
    if (!EMAIL_RE.test(email.trim()) || !password) {
      setError(t('panel.errors.invalid'));
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (err) {
      const code = err instanceof AccountError ? err.code : 'failed';
      setError(t(code === 'invalid' ? 'panel.errors.invalid' : code === 'pending_guardian' ? 'panel.errors.pending_guardian' : 'panel.errors.generic'));
      setBusy(false);
    }
  }

  async function forgot() {
    setError(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError(t('panel.errors.email_for_reset'));
      return;
    }
    try {
      // El enlace del email lleva a la página de la web para elegir la contraseña nueva.
      await sendPasswordReset(email.trim().toLowerCase(), PAGINA_WEB.restablecer);
      setResetSent(true);
    } catch {
      setError(t('panel.errors.generic'));
    }
  }

  return (
    <View>
      {cabecera}
      <TextoEntrada style={{ marginTop: 10, marginBottom: 28 }}>{t('panel.login_intro')}</TextoEntrada>

      {error ? <AvisoEntrada>{error}</AvisoEntrada> : null}
      {resetSent ? <AvisoEntrada ok>{t('panel.reset_sent')}</AvisoEntrada> : null}

      <Campo label={t('panel.fields.email')} value={email} onChangeText={setEmail} onSubmit={() => campoClave.current?.focus()} />
      <Campo label={t('panel.fields.password')} value={password} onChangeText={setPassword} password refCampo={campoClave} onSubmit={submit} />
      <BotonEntrada onPress={submit} ocupado={busy} style={{ marginTop: 8 }}>
        {busy ? t('panel.submitting') : t('panel.submit')}
      </BotonEntrada>

      <View style={{ marginTop: 18, alignItems: 'center', gap: 2 }}>
        <EnlaceEntrada onPress={forgot}>{t('panel.forgot')}</EnlaceEntrada>
        <EnlaceEntrada dorado onPress={() => abrirWeb(PAGINA_WEB.testTemperamento)}>
          {t('panel.no_account')}
        </EnlaceEntrada>
      </View>
    </View>
  );
}

export default function Login() {
  const session = useSession();
  const insets = useSafeAreaInsets();
  if (session) return <Redirect href="/portal" />;
  return (
    <FondoEntrada>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
          {session === undefined ? null : (
            <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
              <LoginForm />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </FondoEntrada>
  );
}
