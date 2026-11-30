import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors } from '@/constants/theme';

export function ActionButton({ title, onPress, disabled = false, secondary = false }: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, disabled && styles.disabled, pressed && !disabled && styles.pressed]}
    >
      <Text style={[styles.text, secondary && styles.secondaryText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 50, borderRadius: 11, backgroundColor: Colors.primary, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  text: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryText: { color: Colors.primary },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.82 },
});
