import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { colors, shadows } from '../config/theme';
import { IS_DEMO_MODE, SUPPORT_PHONE } from '../config/constants';
import { LegalDocumentType } from '../config/legalDocuments';
import { login } from '../services/api';
import { saveAuth } from '../services/authStorage';
import { User } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (user: User) => void;
  legalAccepted: boolean;
  onToggleLegalAccepted: (accepted: boolean) => void;
  onOpenLegal: (doc: LegalDocumentType) => void;
}

export function LoginScreen({
  onLoginSuccess,
  legalAccepted,
  onToggleLegalAccepted,
  onOpenLegal,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Ingresa tu correo y contraseña asignada');
      return;
    }

    if (!legalAccepted) {
      setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad para ingresar.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await login(email.trim(), password);
      if (data.user.role !== 'DELIVERY_DRIVER' && data.user.role !== 'ADMIN') {
        setError('Acceso restringido: Esta aplicación es exclusiva para el equipo de reparto.');
        setLoading(false);
        return;
      }

      await saveAuth(data);
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || 'Error al autenticar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = () => {
    setEmail('carlos.repartidor@bautistago.mx');
    setPassword('BautistaGo2026!');
    setError(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Brand Card */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.brandTitle}>
            Bautista<Text style={styles.brandTitleAccent}>Go</Text>
          </Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>APP REPARTIDOR</Text>
          </View>
          <Text style={styles.brandSubtitle}>
            Logística y Telemetría en Tiempo Real • San Miguel de Allende
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Iniciar Turno de Reparto</Text>
          <Text style={styles.formHelp}>Ingresa con tu cuenta registrada en Matriz Centro</Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Correo Institucional</Text>
            <TextInput
              style={styles.input}
              placeholder="reparto@bautistago.com"
              placeholderTextColor={colors.outline}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!loading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••••••"
              placeholderTextColor={colors.outline}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!loading}
            />
          </View>

          <View style={styles.legalConsentRow}>
            <TouchableOpacity
              style={[styles.checkbox, legalAccepted && styles.checkboxChecked]}
              onPress={() => {
                onToggleLegalAccepted(!legalAccepted);
                if (!legalAccepted && error) {
                  setError(null);
                }
              }}
              activeOpacity={0.75}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: legalAccepted }}
              accessibilityLabel="Aceptar términos y condiciones y política de privacidad"
            >
              {legalAccepted && <Text style={styles.checkboxMark}>✓</Text>}
            </TouchableOpacity>
            <Text style={styles.legalConsentText}>
              He leído y acepto los{' '}
              <Text style={styles.legalLink} onPress={() => onOpenLegal('TERMS')}>
                Términos y Condiciones
              </Text>{' '}
              y la{' '}
              <Text style={styles.legalLink} onPress={() => onOpenLegal('PRIVACY')}>
                Política de Privacidad
              </Text>
              .
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.submitBtnText}>INGRESAR A RUTA</Text>
            )}
          </TouchableOpacity>

          {IS_DEMO_MODE && (
            <TouchableOpacity
              style={styles.demoFillBtn}
              onPress={handleDemoFill}
              activeOpacity={0.7}
            >
              <Text style={styles.demoFillText}>⚡ Rellenar credenciales de prueba (Modo Demo)</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerLinksRow}>
            <TouchableOpacity onPress={() => onOpenLegal('TERMS')} activeOpacity={0.7}>
              <Text style={styles.footerLinkText}>Términos y Condiciones</Text>
            </TouchableOpacity>
            <Text style={styles.footerLinkSeparator}>•</Text>
            <TouchableOpacity onPress={() => onOpenLegal('PRIVACY')} activeOpacity={0.7}>
              <Text style={styles.footerLinkText}>Política de Privacidad</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.footerText}>Carnitas Bautista © 2026 • San Miguel de Allende</Text>
          <Text style={styles.footerSubtext}>
            Cobros exclusivamente en efectivo • Soporte: {SUPPORT_PHONE}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 112,
    height: 112,
    borderRadius: 28,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
    ...shadows.md,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.onSurface,
    letterSpacing: -0.5,
  },
  brandTitleAccent: {
    color: colors.primary,
  },
  roleBadge: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
    marginBottom: 6,
  },
  roleBadgeText: {
    color: colors.onSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 280,
  },
  formCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 22,
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHigh,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.onSurface,
    marginBottom: 4,
  },
  formHelp: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: colors.errorContainer,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: colors.onErrorContainer,
    fontSize: 12,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
    marginBottom: 6,
  },
  input: {
    height: 50,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.onSurface,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHighest,
  },
  legalConsentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 4,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxMark: {
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: '900',
  },
  legalConsentText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  legalLink: {
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  submitBtn: {
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    ...shadows.md,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  demoFillBtn: {
    marginTop: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  demoFillText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: 20,
  },
  footerLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  footerLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  footerLinkSeparator: {
    fontSize: 11,
    color: colors.outline,
  },
  footerText: {
    fontSize: 11,
    color: colors.outline,
    fontWeight: '500',
  },
  footerSubtext: {
    fontSize: 10,
    color: colors.outline,
    marginTop: 2,
  },
});
