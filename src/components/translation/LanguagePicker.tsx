import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { IconButton } from '@/components/IconButton';
import { languages, type Language, type LanguagePair } from '@/lib/translation';
import { tokens, useTheme } from '@/theme';

const labels = { sourceLanguage: 'Translate from', targetLanguage: 'Translate to' } as const;

export function LanguagePicker({
  pair,
  onChange,
  disabled,
}: {
  pair: LanguagePair;
  onChange: (pair: LanguagePair) => void;
  disabled: boolean;
}) {
  const [side, setSide] = useState<keyof LanguagePair | null>(null);
  const { colors, iconSize } = useTheme();
  const { sourceLanguage, targetLanguage } = pair;
  const swap = () => onChange({ sourceLanguage: targetLanguage, targetLanguage: sourceLanguage });
  const button = (key: keyof LanguagePair) => {
    const name = languages[pair[key]][0];
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${labels[key]} ${name}`}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          setSide(key);
        }}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.promptSurface, borderColor: colors.promptBorder },
          pressed && styles.pressed,
        ]}
      >
        <AppText variant="secondary">{name}</AppText>
        <Ionicons name="chevron-down" size={iconSize.small} color={colors.muted} />
      </Pressable>
    );
  };
  return (
    <View style={styles.row}>
      {button('sourceLanguage')}
      <IconButton
        icon="swap-horizontal"
        accessibilityLabel="Swap languages"
        disabled={disabled}
        onPress={swap}
      />
      {button('targetLanguage')}
      <BottomSheet
        title={labels[side ?? 'sourceLanguage']}
        visible={!!side}
        onClose={() => setSide(null)}
      >
        {(Object.keys(languages) as Language[]).map((code) => {
          const selected = side !== null && pair[side] === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              onPress={() => {
                setSide(null);
                if (!side || selected) return;
                if (code === sourceLanguage || code === targetLanguage) swap();
                else onChange({ ...pair, [side]: code });
              }}
            >
              <AppText>{languages[code][0]}</AppText>
              {selected && <Ionicons name="checkmark" size={iconSize.medium} color={colors.text} />}
            </Pressable>
          );
        })}
      </BottomSheet>
    </View>
  );
}

const { layout, spacing, radius, borderWidth, opacity } = tokens;
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  button: {
    flex: 1,
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
  },
  option: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pressed: { opacity: opacity.pressed },
});
