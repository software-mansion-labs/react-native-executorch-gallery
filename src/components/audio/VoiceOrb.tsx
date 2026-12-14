import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import {
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';

import type { useVoiceConversation } from '@/hooks/audio/useVoiceConversation';
import { tokens } from '@/theme';

// Reverb's flowing surface and mirrored audio bands, with gallery logo colors.
// Integrate the spin separately so a phase change never jumps to a new angle.
const effect = Skia.RuntimeEffect.Make(`
uniform vec2 center;
uniform float time, rotation, level;
uniform float bands[16];
uniform vec3 state, blue, light;
uniform vec2 touch;
uniform float pressure;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

// the spectrum around the circle: low bands at the top, mirrored left and right
float band(float turn) {
  float x = abs(turn * 2.0 - 1.0) * 15.0;
  float v = 0.0;
  for (int i = 0; i < 16; i++) {
    v += bands[i] * max(0.0, 1.0 - abs(x - float(i)));
  }
  return v;
}

vec4 main(vec2 xy) {
  float radius = max(1.0, min(center.x, center.y) * 0.65);
  vec2 p = (xy - center) / radius;
  vec2 contact = (touch - center) / radius;
  vec2 delta = p - contact;
  float dent = pressure * exp(-dot(delta, delta) * 3.2);
  p *= 1.0 + pressure * 0.055;
  p += delta * dent * 0.42;
  float r = length(p);
  if (r > 1.53) return vec4(0.0);
  float ang = atan(p.y, p.x);
  float turn = fract((ang + 1.5707963) / 6.2831853 + 1.0);
  float t = time;
  float listen = state.x, think = state.y, speak = state.z;
  vec3 colA = blue * 0.74;
  vec3 colB = mix(blue, light, 0.38 + 0.16 * listen + 0.1 * speak);
  vec3 colC = light;
  float amp = band(turn) * smoothstep(0.0, 0.12, level);
  float wobble = fbm(p / max(r, 0.0001) * 1.4 + t * 0.30) - 0.5;
  float edge = 1.0 + wobble * (0.10 + 0.22 * think) + amp * (0.30 * speak + 0.20 * listen) + level * 0.07;
  float d = r - edge;
  float inside = smoothstep(0.015, -0.015, d);

  // the inside, computed only where it shows (the orb and its antialiased rim)
  vec3 body = vec3(0.0);
  if (inside > 0.0) {
    // two layers of flowing noise, twisted faster while thinking
    float twist = rotation + r * (1.2 + 3.0 * think);
    vec2 q = p * 1.6;
    float ct = cos(twist);
    float st = sin(twist);
    q = vec2(q.x * ct - q.y * st, q.x * st + q.y * ct);
    float n1 = fbm(q + vec2(t * 0.22, -t * 0.18));
    float n2 = fbm(q * 1.7 - vec2(t * 0.28, t * 0.14) + n1 * 1.6);
    vec3 col = mix(colA, colB, smoothstep(0.25, 0.75, n2));
    col = mix(col, colC, smoothstep(0.55, 0.95, n1 * (0.85 + level)));

    // lit as a sphere
    float rr = min(r / edge, 1.0);
    float z = sqrt(max(0.0, 1.0 - rr * rr));
    body = col * (0.30 + 0.80 * z) + colB * pow(1.0 - z, 2.5) * 0.9;
    body += light * pow(max(0.0, 1.0 - length(p - vec2(-0.34, -0.40))), 6.0) * 0.22;
  }

  // the glow around it
  float out_d = max(d, 0.0);
  vec3 halo = mix(colA, colB, 0.5 + 0.5 * sin(ang * 2.0 + t)) * exp(-out_d * (5.0 - 2.5 * level))
            * (0.50 + 0.95 * level + 0.30 * speak);

  body += light * dent * 0.28;
  float alpha = (1.0 - smoothstep(1.25, 1.53, r)) * min(1.0, max(halo.r, max(halo.g, halo.b)));
  return mix(vec4(colB * alpha, alpha), vec4(body + 0.2 * halo, 1.0), inside);
}
`)!;

const rgb = (color: string) => Array.from(Skia.Color(color)).slice(0, 3);
const [blue, light] = tokens.logoGradient.map(rgb);

export function VoiceOrb({
  phase,
  level,
  bands,
  ...action
}: Pick<ReturnType<typeof useVoiceConversation>, 'phase' | 'level' | 'bands'> &
  Pick<PressableProps, 'accessibilityLabel' | 'onPress' | 'disabled'>) {
  const reduced = useReducedMotion();
  const touch = useSharedValue([0, 0]);
  const pressure = useSharedValue(0);
  const rotation = useSharedValue(0);
  const clock = useSharedValue(0);
  const size = useSharedValue({ width: 0, height: 0 });
  const state = useSharedValue([0, 0, 0]);

  useEffect(() => {
    const options = { duration: 650, easing: Easing.inOut(Easing.cubic) };
    state.set(
      withTiming(
        ['listening', 'thinking', 'speaking'].map((key) => Number(key === phase)),
        options
      )
    );
  }, [phase, state]);
  const elapsed = useSharedValue(0);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = elapsed.get() + Math.min(timeSincePreviousFrame ?? 0, 50);
    if (dt >= 1000 / (phase === 'idle' ? 30 : 60) - 1) {
      clock.set(clock.get() + dt / 1000);
      rotation.set(rotation.get() + (dt / 1000) * (0.25 + 1.6 * state.get()[1]));
      elapsed.set(0);
    } else elapsed.set(dt);
  }, !reduced);
  const uniforms = useDerivedValue(() => {
    const { width, height } = size.get();

    return {
      center: [width / 2, height / 2],
      time: clock.get(),
      level: reduced ? 0 : level.get(),
      rotation: rotation.get(),
      bands: bands.get(),
      touch: touch.get(),
      pressure: pressure.get(),
      state: state.get(),
      blue,
      light,
    };
  });
  return (
    <Pressable
      {...action}
      accessibilityRole="button"
      style={styles.orb}
      onPressIn={({ nativeEvent }) => {
        touch.set([nativeEvent.locationX, nativeEvent.locationY]);
        pressure.set(withTiming(1, { duration: 90 }));
      }}
      onPressOut={() => pressure.set(withSpring(0, { damping: 13, stiffness: 190 }))}
    >
      <Canvas onSize={size} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Fill>
          <Shader source={effect} uniforms={uniforms} />
        </Fill>
      </Canvas>
    </Pressable>
  );
}

const size = tokens.layout.conversationOrbSize;
const styles = StyleSheet.create({ orb: { width: size, height: size, flexShrink: 1 } });
