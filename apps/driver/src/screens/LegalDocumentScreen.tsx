import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { colors, shadows } from '../config/theme';
import { SUPPORT_PHONE } from '../config/constants';
import {
  LEGAL_DOCUMENTS,
  LegalDocumentType,
  PRIVACY_CONTACT_EMAIL,
} from '../config/legalDocuments';
import { BackIcon } from '../components/Icons';

interface LegalDocumentScreenProps {
  initialDocument: LegalDocumentType;
  acceptedAt?: string | null;
  showAcceptAction?: boolean;
  onAcceptAndClose?: () => void;
  onBack: () => void;
}

function formatAcceptedDate(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function LegalDocumentScreen({
  initialDocument,
  acceptedAt,
  showAcceptAction = false,
  onAcceptAndClose,
  onBack,
}: LegalDocumentScreenProps) {
  const [selectedDoc, setSelectedDoc] = useState<LegalDocumentType>(initialDocument);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    setSelectedDoc(initialDocument);
  }, [initialDocument]);

  const doc = LEGAL_DOCUMENTS[selectedDoc];
  const formattedAccepted = formatAcceptedDate(acceptedAt);

  const handleSelectDoc = (next: LegalDocumentType) => {
    setSelectedDoc(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleCallSupport = () => {
    void Linking.openURL(`tel:${SUPPORT_PHONE}`);
  };

  const handleEmailPrivacy = () => {
    void Linking.openURL(`mailto:${PRIVACY_CONTACT_EMAIL}`);
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.7}
          accessibilityLabel="Volver"
        >
          <BackIcon size={20} color={colors.onSurface} />
        </TouchableOpacity>

        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>INFORMACIÓN LEGAL</Text>
          <Text style={styles.topBarSubtitle}>BautistaGo Repartidor • v{doc.version}</Text>
        </View>

        <View style={styles.topBarSpacer} />
      </View>

      {/* Segmented Switcher */}
      <View style={styles.tabsWrapper}>
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, selectedDoc === 'TERMS' && styles.tabBtnActive]}
            onPress={() => handleSelectDoc('TERMS')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, selectedDoc === 'TERMS' && styles.tabTextActive]}>
              Términos y Condiciones
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, selectedDoc === 'PRIVACY' && styles.tabBtnActive]}
            onPress={() => handleSelectDoc('PRIVACY')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, selectedDoc === 'PRIVACY' && styles.tabTextActive]}>
              Política de Privacidad
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Document Body */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator
      >
        {/* Header / Summary Card */}
        <View style={styles.heroCard}>
          <View style={styles.badgeRow}>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeText}>{doc.summaryBadge}</Text>
            </View>
            {formattedAccepted && (
              <View style={styles.acceptedBadge}>
                <Text style={styles.acceptedBadgeText}>✓ Aceptado {formattedAccepted}</Text>
              </View>
            )}
          </View>

          <Text style={styles.docTitle}>{doc.title}</Text>
          <Text style={styles.docSubtitle}>{doc.subtitle}</Text>
          <Text style={styles.docMeta}>
            Versión {doc.version} • Vigente desde el {doc.effectiveDate}
          </Text>

          <View style={styles.summaryBox}>
            <Text style={styles.summaryText}>{doc.summaryText}</Text>
          </View>
        </View>

        {/* Sections */}
        {doc.sections.map((section) => (
          <View key={section.id} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{section.title}</Text>

            {section.paragraphs.map((paragraph, idx) => (
              <Text key={`${section.id}-p-${idx}`} style={styles.paragraph}>
                {paragraph}
              </Text>
            ))}

            {section.bullets && section.bullets.length > 0 && (
              <View style={styles.bulletList}>
                {section.bullets.map((bullet, idx) => (
                  <View key={`${section.id}-b-${idx}`} style={styles.bulletRow}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}

        {/* Contact Card */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Contacto y Derechos ARCO</Text>
          <Text style={styles.contactDesc}>
            Si tienes dudas sobre estos documentos o deseas ejercer tus derechos de privacidad, comunícate con Matriz Centro.
          </Text>
          <View style={styles.contactActions}>
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={handleCallSupport}
              activeOpacity={0.8}
            >
              <Text style={styles.contactBtnText}>📞 Soporte {SUPPORT_PHONE}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.contactBtnSecondary}
              onPress={handleEmailPrivacy}
              activeOpacity={0.8}
            >
              <Text style={styles.contactBtnSecondaryText}>✉️ {PRIVACY_CONTACT_EMAIL}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.footerBar}>
        {showAcceptAction && onAcceptAndClose ? (
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={onAcceptAndClose}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryActionBtnText}>ACEPTAR Y CONTINUAR</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.secondaryActionBtn}
            onPress={onBack}
            activeOpacity={0.85}
          >
            <Text style={styles.secondaryActionBtnText}>ENTENDIDO</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHighest,
    ...shadows.sm,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.onSurface,
    letterSpacing: 0.5,
  },
  topBarSubtitle: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
    marginTop: 1,
  },
  topBarSpacer: {
    width: 36,
  },
  tabsWrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: colors.surface,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainer,
    borderRadius: 12,
    padding: 4,
    ...shadows.sm,
  },
  tabBtn: {
    flex: 1,
    height: 40,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  tabBtnActive: {
    backgroundColor: colors.surfaceContainerLowest,
    ...shadows.sm,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
  },
  tabTextActive: {
    color: colors.primary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 12,
  },
  heroCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHigh,
    ...shadows.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  summaryBadge: {
    backgroundColor: colors.primaryFixed,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  summaryBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onPrimaryFixedVariant,
    letterSpacing: 0.5,
  },
  acceptedBadge: {
    backgroundColor: colors.emeraldLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  acceptedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.emeraldDark,
  },
  docTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.onSurface,
    letterSpacing: -0.3,
  },
  docSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  docMeta: {
    fontSize: 11,
    color: colors.outline,
    marginTop: 6,
  },
  summaryBox: {
    marginTop: 12,
    backgroundColor: colors.surfaceContainerLow,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    borderRadius: 8,
    padding: 11,
  },
  summaryText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurface,
    fontWeight: '500',
  },
  sectionCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHigh,
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
    marginBottom: 8,
  },
  bulletList: {
    marginTop: 2,
    gap: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  bulletText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.onSurfaceVariant,
  },
  contactCard: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHighest,
  },
  contactTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.onSurface,
    marginBottom: 4,
  },
  contactDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
    marginBottom: 12,
  },
  contactActions: {
    gap: 8,
  },
  contactBtn: {
    backgroundColor: colors.primaryFixed,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.onPrimaryFixedVariant,
  },
  contactBtnSecondary: {
    backgroundColor: colors.surfaceContainerLowest,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.surfaceContainerHighest,
  },
  contactBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
  },
  footerBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainerHighest,
  },
  primaryActionBtn: {
    height: 50,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  primaryActionBtnText: {
    color: colors.onPrimary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  secondaryActionBtn: {
    height: 48,
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionBtnText: {
    color: colors.onSurface,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
