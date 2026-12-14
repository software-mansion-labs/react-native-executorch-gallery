import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { tokens, useTheme } from '@/theme';

// Anchor the lattice at the top center. Only the fade follows the available height.
const grid = Skia.RuntimeEffect.Make(`
uniform float2 size;
uniform float4 accent;
uniform float pitch;
uniform float keyboard;

half4 main(float2 p) {
  float2 offset = p - float2(size.x * 0.5, 0);
  float2 cell = floor(offset / pitch + 0.5);
  float2 d = abs(offset - cell * pitch);
  float mark = length(d) - 1.0;
  if (length(mod(cell, float2(5.0))) < 0.5) {
    mark = max(min(d.x, d.y) - 0.45, max(d.x, d.y) - 2.5);
  }
  float ink = 1.0 - smoothstep(-0.4, 0.4, mark);
  float edge = smoothstep(0.0, 4.0 * pitch, min(p.y, size.y - p.y));
  float2 copy = (p - size * 0.5) / float2(1.7, 1.0);
  float clear = smoothstep(2.5 * pitch, 8.0 * pitch, length(copy));
  float variation = sin(cell.x * 0.18 + cell.y * 0.24) + cos(cell.y * 0.34 - cell.x * 0.19);
  return accent * (ink * edge * mix(clear, 1.0, keyboard) * (0.19 + 0.045 * variation));
}
`);

/** A fixed-spacing texture behind the welcome copy, clear of the header and controls. */
export const TaskDotGrid = memo(function TaskDotGrid() {
  const { colors } = useTheme();
  const { progress } = useReanimatedKeyboardAnimation();
  const size = useSharedValue({ width: 0, height: 0 });
  const accent = Array.from(Skia.Color(colors.accent));
  const uniforms = useDerivedValue(() => ({
    size: [size.get().width, size.get().height],
    accent,
    pitch: tokens.spacing.lg,
    keyboard: progress.get(),
  }));

  if (!grid) return null;
  return (
    <View pointerEvents="none" style={styles.grid} accessible={false}>
      <Canvas style={StyleSheet.absoluteFill} onSize={size}>
        <Fill>
          <Shader source={grid} uniforms={uniforms} />
        </Fill>
      </Canvas>
    </View>
  );
});

const styles = StyleSheet.create({
  grid: {
    ...StyleSheet.absoluteFill,
    bottom: tokens.layout.taskHeroBottomInset,
    left: -tokens.spacing.xl,
    right: -tokens.spacing.xl,
  },
});
