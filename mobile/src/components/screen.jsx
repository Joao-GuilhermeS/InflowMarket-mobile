import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { observarFalhaApi } from '../services/api-status';
export function Screen({ title, subtitle, children }) {
    const [apiComFalha, setApiComFalha] = useState(false);
    useEffect(() => observarFalhaApi(setApiComFalha), []);
    return (<SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text style={styles.brand}>INFLOWMARKET</Text>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {apiComFalha ? <View accessibilityRole="alert" style={styles.apiWarning}>
          <Text style={styles.apiWarningText}>Sem conexão ou resposta válida da API. Consultas podem mostrar dados locais salvos; cadastros e alterações precisam da API ativa.</Text>
        </View> : null}
        {children}
      </ScrollView>
    </SafeAreaView>);
}
export function SectionTitle({ children }) {
    return <Text style={styles.sectionTitle}>{children}</Text>;
}
export function InfoCard({ label, value, detail }) {
    return (<View style={styles.card}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={styles.cardValue}>{value}</Text>
      {detail ? <Text style={styles.cardDetail}>{detail}</Text> : null}
    </View>);
}
export function Notice({ children }) {
    return <View style={styles.notice}><Text style={styles.noticeText}>{children}</Text></View>;
}
const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    content: { padding: Spacing.medium, paddingBottom: Spacing.xlarge, gap: Spacing.medium },
    heading: { gap: 5, marginBottom: 4 },
    brand: { color: Colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.3 },
    title: { color: Colors.text, fontSize: 28, fontWeight: '700' },
    subtitle: { color: Colors.muted, fontSize: 14, lineHeight: 20 },
    sectionTitle: { color: Colors.text, fontSize: 17, fontWeight: '700', marginTop: 4 },
    card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 7, flex: 1, minWidth: 145 },
    cardLabel: { color: Colors.muted, fontSize: 13 },
    cardValue: { color: Colors.text, fontSize: 22, fontWeight: '700' },
    cardDetail: { color: Colors.muted, fontSize: 12 },
    notice: { borderRadius: 12, padding: Spacing.medium, backgroundColor: '#E7F3F1' },
    noticeText: { color: Colors.primaryDark, fontSize: 13, lineHeight: 19 },
    apiWarning: { borderRadius: 12, padding: Spacing.medium, backgroundColor: '#FFF2D8' },
    apiWarningText: { color: '#704B12', fontSize: 13, lineHeight: 19 },
});
