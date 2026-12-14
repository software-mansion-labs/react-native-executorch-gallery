import { Canvas, Circle, vec } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, useReducedMotion, type SharedValue } from 'react-native-reanimated';

import { tokens, useTheme } from '@/theme';

/** A recording ring that expands with microphone energy. */
export function SpeechActivityHalo({ level }: { level: SharedValue<number> }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const radius = useDerivedValue(
    () => buttonRadius + spacing.xs + (reducedMotion ? 0 : level.get() * spacing.sm)
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Circle c={center} r={radius} style="stroke" strokeWidth={1.5} color={colors.accent} />
      </Canvas>
    </View>
  );
}

const { layout, spacing } = tokens;
const size = layout.speechActivitySize;
const center = vec(size / 2, size / 2);
const buttonRadius = layout.photoControlSize / 2;
