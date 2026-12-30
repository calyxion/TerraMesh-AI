/**
 * Settings screen — language, connection, auth info.
 */
import React from 'react';
import { ScrollView, Text, View, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../../auth/AuthContext';
import { useI18n, LOCALES, LOCALE_NAMES, type Locale } from '../../i18n';
import { api } from '../../api/client';

import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../../theme/colors';
import { SectionHeader } from '../../components';

export function SettingsScreen() {
  const { user, logout } = useAuth();
  const { locale, setLocale } = useI18n();
  const [connectionState, setConnectionState] = React.useState('CHECKING');
  const [healthInfo, setHealthInfo] = React.useState<{
    db: string; redis: string; mqtt: string; ml: string; fcm: string;
  }>({ db: '—', redis: '—', mqtt: '—', ml: '—', fcm: '—' });

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const h = await api.getHealth() as Record<string, any>;
        if (!mounted) return;
        const s = h?.services || {};
        const ms = s?.ml_pipeline?.model_status || {};
        setConnectionState(h?.status === 'ok' ? 'ONLINE' : 'DEGRADED');
        setHealthInfo({
          db: String(s?.database?.status || 'unknown').toUpperCase(),
          redis: String(s?.redis?.status || 'offline').toUpperCase(),
          mqtt: String(s?.mqtt?.state || 'offline').toUpperCase(),
          ml: ms?.any_loaded ? `${ms.inference_mode} (XGB:${ms.xgboost_loaded ? 'ON' : 'OFF'} IF:${ms.isolation_forest_loaded ? 'ON' : 'OFF'})` : 'NO MODEL',
          fcm: String(s?.fcm?.status || 'disabled').toUpperCase(),
        });
      } catch {
        if (mounted) setConnectionState('OFFLINE');
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <ScrollView style={st.root} contentContainerStyle={st.content}>
      <SectionHeader title="OPERATOR" />
      <View style={st.card}>
        <View style={st.userInfo}>
          <View style={st.avatar}>
            <Text style={st.avatarText}>{user?.email?.[0]?.toUpperCase() || '?'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.email}>{user?.email || 'Not signed in'}</Text>
            <Text style={st.role}>{user?.role || '—'} · {user?.authMode || '—'}</Text>
          </View>
          <TouchableOpacity style={st.logoutButton} onPress={logout}>
            <Text style={st.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <SectionHeader title="LANGUAGE" />
      <View style={st.card}>
        {LOCALES.map((code: Locale) => (
          <TouchableOpacity
            key={code}
            style={st.langRow}
            onPress={() => setLocale(code)}
            accessibilityRole="button"
            accessibilityLabel={`Language: ${LOCALE_NAMES[code]}`}
            accessibilityState={{ selected: locale === code }}
          >
            <Text style={[st.langName, locale === code && st.langActive]}>
              {LOCALE_NAMES[code]}
            </Text>
            {locale === code ? <Text style={st.langCheck}>✓</Text> : null}
          </TouchableOpacity>
        ))}
      </View>

      <SectionHeader title="CONNECTION & BACKEND HEALTH" />
      <View style={st.card}>
        <Row label="API State" value={connectionState} />
        <Row label="Database" value={healthInfo.db} />
        <Row label="Redis" value={healthInfo.redis} />
        <Row label="MQTT" value={healthInfo.mqtt} />
        <Row label="ML Pipeline" value={healthInfo.ml} />
        <Row label="Data Quality" value={connectionState === 'ONLINE' ? 'LIVE' : connectionState === 'DEGRADED' ? 'DEGRADED' : 'CACHED DATA'} />
      </View>

      <SectionHeader title="NOTIFICATIONS" />
      <View style={st.card}>
        <Row label="FCM Status" value={healthInfo.fcm} />
        <Text style={st.fcmNote}>
          FCM push delivery requires Firebase credentials to be provisioned.
          Local notifications are used for in-app alerts.
        </Text>
      </View>

      <SectionHeader title="ABOUT" />
      <View style={st.card}>
        <Row label="Version" value="1.0.0 (SIH26025)" />
        <Row label="Framework" value="React Native + TypeScript" />
        <Row label="Backend" value="TerraMesh AI FastAPI" />
        <Row label="Provenance" value="6-class labelling enforced" />
      </View>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.row}>
      <Text style={st.rowLabel}>{label}</Text>
      <Text style={st.rowValue}>{value}</Text>
    </View>
  );
}



const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.BG },
  content: { padding: SPACING.LG },
  card: {
    backgroundColor: COLORS.SURFACE, borderRadius: RADIUS.MD,
    borderWidth: 1, borderColor: COLORS.BORDER,
    padding: SPACING.LG, marginBottom: SPACING.SM,
  },
  userInfo: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.SURFACE_ELEVATED,
    justifyContent: 'center', alignItems: 'center', marginRight: SPACING.MD,
    borderWidth: 1, borderColor: COLORS.BORDER,
  },
  avatarText: { fontSize: FONT_SIZE.BODY, fontWeight: '700', color: COLORS.ACCENT },
  email: { fontSize: FONT_SIZE.SMALL, fontWeight: '600', color: COLORS.TEXT_PRIMARY },
  role: { fontSize: FONT_SIZE.CAPTION, color: COLORS.TEXT_MUTED },
  logoutButton: {
    paddingHorizontal: SPACING.LG, paddingVertical: 6,
    borderRadius: RADIUS.MD, borderWidth: 1, borderColor: COLORS.CRITICAL_BORDER,
    backgroundColor: COLORS.CRITICAL_DIM,
  },
  logoutText: { fontSize: FONT_SIZE.MICRO, color: COLORS.CRITICAL, fontWeight: '600' },
  langRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 10, minHeight: 44,
  },
  langName: { fontSize: FONT_SIZE.BODY, fontWeight: '600', color: COLORS.TEXT_PRIMARY },
  langActive: { color: COLORS.ACCENT },
  langCheck: { fontSize: FONT_SIZE.BODY, color: COLORS.ACCENT, fontWeight: '700' },
  row: { flexDirection: 'row', paddingVertical: 6 },
  rowLabel: { width: 120, fontSize: FONT_SIZE.SMALL, color: COLORS.TEXT_MUTED },
  rowValue: { flex: 1, fontSize: FONT_SIZE.SMALL, fontWeight: '500', color: COLORS.TEXT_PRIMARY },
  fcmNote: { fontSize: FONT_SIZE.CAPTION, color: COLORS.TEXT_FAINT, marginTop: 4, fontStyle: 'italic' },
});
