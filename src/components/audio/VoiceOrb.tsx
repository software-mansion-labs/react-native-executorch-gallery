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

// Project flowing noise onto a sphere. Two refracted layers move at different
// speeds beneath a glossy rim. Only the light outside the orb is translucent.
const effect = Skia.RuntimeEffect.Make(`
uniform float2 center;
uniform float time, energy, rotation, pressure;
uniform float2 touch;
uniform float3 state;
uniform float3 blue, light;

float hash(float2 p) {
  float3 q = fract(p.xyx * float3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(float2 p) {
  float2 i=floor(p), u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+float2(1,0)),u.x),
             mix(hash(i+float2(0,1)),hash(i+1.),u.x),u.y);
}
float flow(float2 p) {
  float sum=0., gain=.54;
  for(int i=0;i<4;i++){
    sum+=gain*noise(p);
    p=float2(1.62*p.x+1.23*p.y,1.62*p.y-1.23*p.x)+8.7;
    gain*=.5;
  }
  return sum;
}
half4 main(float2 xy) {
  float radius=max(1.,min(center.x,center.y)*.65);
  float2 p=(xy-center)/radius;
  float2 delta=(xy-touch)/radius;
  float dent=pressure*exp(-dot(delta,delta)*3.2);
  p*=1.+pressure*.055;
  p+=delta*dent*.42;
  float r=length(p);
  if(r>1.53) return half4(0);
  float2 dir=p/max(.0001,r);
  float t=time;
  float listen=state.x, think=state.y, speak=state.z;
  float ripple=flow(dir*1.7+t*.42)-.5;
  float edge=1.+(.085+.12*think+.3*energy)*ripple+.07*energy+.012*sin(t*1.6);
  float d=r-edge;
  float3 mid=mix(blue,light,.17+.18*listen+.1*speak);
  float3 body=float3(0);
  if(d<.012){
    float z=sqrt(max(0.,1.-r*r/(edge*edge)));
    float twist=1.6*(1.-z)+rotation+think*(1.-z)*2.;
    float2 q=p*(1.9-.5*z);
    q=float2(dot(q,float2(cos(twist),-sin(twist))),dot(q,float2(sin(twist),cos(twist))));
    float2 drift=float2(.19*t,-.13*t);
    float2 warp=float2(flow(q+drift),flow(q*1.25-drift+3.));
    float layer=flow(q*1.35+warp*2.6+drift.yx);
    float veil=flow(q*1.85-warp*2.+layer*1.6-drift*.6);
    float band=abs(layer-.48+.12*(veil-.5));
    float3 ink=mix(blue*.52,mid,smoothstep(.22,.67,layer));
    ink=mix(ink,light,smoothstep(.37,.73,veil)*.89);
    ink+=light*(.28+energy*.4)*exp(-band*30.);
    float rim=pow(1.-z,2.);
    body=ink*(.55+.53*z-.18*p.y)+light*rim*.76;
    float glint=length((p+float2(.33,.48))*float2(1.,1.4));
    body+=light*(.28*dent+.34*exp(-glint*glint*6.)+.24*pow(1.-z,6.));
  }
  float halo=exp(-max(0.,d)*7.)*(.44+energy*.48);
  float alpha=clamp(halo,0.,1.)*(1.-smoothstep(1.29,1.53,r));
  return mix(half4(mix(mid,light,.4)*alpha,alpha),half4(body,1.),1.-smoothstep(-.008,.008,d));
}
`)!;

const rgb = (color: string) => Array.from(Skia.Color(color)).slice(0, 3);
const [blue, light] = tokens.logoGradient.map(rgb);

export function VoiceOrb({
  phase,
  level,
  ...action
}: Pick<ReturnType<typeof useVoiceConversation>, 'phase' | 'level'> &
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
      energy: reduced ? 0 : level.get(),
      rotation: rotation.get(),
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
