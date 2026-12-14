import {
  Atlas,
  Canvas,
  Circle,
  rect,
  useRSXformBuffer,
  useTexture,
} from '@shopify/react-native-skia';
import { createContext, memo, useContext } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, {
  clamp,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useGeneratingPulse } from '@/hooks/useGeneratingPulse';
import { tokens, useTheme } from '@/theme';

export const GlobeTilt = createContext<SharedValue<number> | null>(null);

const cycle = Math.PI * 2;
const count = 1550;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
// Fibonacci spacing avoids clusters at the poles as the surface turns.
const points = Array.from({ length: count }, (_, index) => {
  const y = 1 - (2 * index + 1) / count;
  const latitudeRadius = Math.sqrt(1 - y * y);
  const x = latitudeRadius * Math.cos(index * goldenAngle);
  const z = latitudeRadius * Math.sin(index * goldenAngle);
  return { x, y, z, fold: 3 * x + 2 * y - 2 * z, ripple: 4 * y + 3 * z };
});
const spriteSize = { width: 16, height: 16 };
const sprites = points.map(() => rect(0, 0, spriteSize.width, spriteSize.height));

/** A rotating, gently deforming surface for empty demos. The keyboard scales the whole projection. */
export const ParticleGlobe = memo(function ParticleGlobe() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const diameter = Math.min(width, height * 0.405, tokens.layout.contentMaxWidth);
  const center = diameter / 2;
  const { phase, reducedMotion } = useGeneratingPulse(true, tokens.motion.globeDuration);
  const { progress } = useReanimatedKeyboardAnimation();
  const tilt = useContext(GlobeTilt);
  const dot = useTexture(
    <Circle cx={8} cy={8} r={7} color={colors.accent} opacity={0.44} />,
    spriteSize,
    [colors.accent]
  );

  // Keep the canvas resolution stable through interactive keyboard dismissal.
  const layout = useAnimatedStyle(() => {
    const scale = 1 - 0.45 * progress.get();
    return { transform: [{ translateY: center * (scale - 1) }, { scale }] };
  });
  const rotation = useDerivedValue(() => {
    const time = phase.get() * cycle;
    const yaw = time + (reducedMotion ? 0 : (tilt?.get() ?? 0));
    const pitch = 0.32 * Math.sin(time) + 0.2;
    return {
      time,
      cosY: Math.cos(yaw),
      sinY: Math.sin(yaw),
      cosX: Math.cos(pitch),
      sinX: Math.sin(pitch),
    };
  });
  const transforms = useRSXformBuffer(count, (transform, index) => {
    'worklet';
    const point = points[index];
    const { time, cosY, sinY, cosX, sinX } = rotation.get();
    const x = point.x * cosY + point.z * sinY;
    const rotatedZ = point.z * cosY - point.x * sinY;
    const y = point.y * cosX - rotatedZ * sinX;
    const z = point.y * sinX + rotatedZ * cosX;
    const shape =
      0.82 + 0.1 * Math.sin(point.fold + 2 * time) + 0.055 * Math.cos(point.ripple - time);
    // Perspective and foreshortening keep the near surface distinct as it rotates.
    const distance = (center * shape) / (1 - 0.14 * z);
    const depth = clamp(z, 0, 1);
    const textFade = 1 - 0.7 * clamp((y - 0.25) * 2, 0, 1);
    const radius = (0.32 + 1.65 * depth) * textFade;
    const scale = radius / 7;
    transform.set(scale, 0, center + x * distance - 8 * scale, center + y * distance - 8 * scale);
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.globe, { width: diameter, height: diameter }, layout]}
      accessible={false}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Atlas image={dot} sprites={sprites} transforms={transforms} />
      </Canvas>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  globe: { position: 'absolute', top: 0, alignSelf: 'center' },
});
