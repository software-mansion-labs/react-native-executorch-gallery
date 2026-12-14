import { Image } from 'expo-image';
import { Animated, StyleSheet, View } from 'react-native';

import { tokens } from '@/theme';

const LOGO = require('@/assets/images/logo-hero.svg');

type ExecuTorchLogoProps = {
  shineOpacity: Animated.AnimatedInterpolation<number>;
};

/** The official mark with a soft, full-flame highlight during headline changes. */
export function ExecuTorchLogo({ shineOpacity }: ExecuTorchLogoProps) {
  return (
    <View style={styles.logo} accessible accessibilityLabel="ExecuTorch">
      <Image source={LOGO} style={styles.fill} contentFit="contain" />
      <Animated.View pointerEvents="none" style={[styles.fill, { opacity: shineOpacity }]}>
        <Image
          source={LOGO}
          style={styles.fill}
          contentFit="contain"
          tintColor={tokens.logoHighlight}
        />
      </Animated.View>
    </View>
  );
}

const { layout } = tokens;

const styles = StyleSheet.create({
  logo: {
    width: layout.logoWidth,
    height: layout.logoHeight,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
});
