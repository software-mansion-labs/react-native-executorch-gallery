import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconToggle } from '@/components/IconToggle';
import { VoiceOrb } from '@/components/audio/VoiceOrb';
import { AppText } from '@/components/AppText';
import { PhotoActionButton } from '@/components/PhotoActionButton';
import type { useVoiceConversation } from '@/hooks/audio/useVoiceConversation';
import { tokens, useTheme } from '@/theme';

type Conversation = ReturnType<typeof useVoiceConversation>;
const labels = {
  idle: 'Tap to talk',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  stopping: 'Stopping',
};
const size = tokens.layout.conversationOrbSize;

export function ConversationStage({ conversation }: { conversation: Conversation }) {
  const { phase, matchVoice, setMatchVoice, start, stop, send, canSend } = conversation;
  const { iconSize } = useTheme();
  const idle = phase === 'idle';
  return (
    <View style={styles.root}>
      <View style={styles.center}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={idle ? 'Start conversation' : 'Stop conversation'}
          disabled={phase === 'stopping'}
          onPress={idle ? start : stop}
          style={styles.orb}
        >
          <VoiceOrb phase={phase} level={conversation.level} />
        </Pressable>
        <AppText accessibilityLiveRegion="polite" variant="hero">
          {labels[phase]}
        </AppText>
        <AppText variant="discoverySubtitle" tone="muted" style={styles.hint}>
          {idle
            ? matchVoice
              ? 'Reverb learns your voice from a 2–20 second sample and uses it until you stop.'
              : 'Ask a question in English and pause for a reply.'
            : phase === 'listening'
              ? 'Pause to send or tap the orb to stop.'
              : 'Tap the orb to stop.'}
        </AppText>
      </View>
      <View style={styles.controls}>
        {idle && (
          <View style={styles.preference}>
            <AppText variant="title">Use my voice</AppText>
            <IconToggle
              label="Use my voice"
              value={matchVoice}
              onChange={setMatchVoice}
              renderIcon={(personal, color) => (
                <Ionicons
                  accessible={false}
                  name={personal ? 'person-outline' : 'volume-high-outline'}
                  size={iconSize.small}
                  color={color}
                />
              )}
            />
          </View>
        )}
        {canSend && (
          <PhotoActionButton
            iconName="arrow-up"
            label="Send now"
            disabled={false}
            onPress={send}
            primary
          />
        )}
      </View>
    </View>
  );
}
const { spacing, layout } = tokens;
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  orb: { width: size, height: size, flexShrink: 1, alignItems: 'center', justifyContent: 'center' },
  hint: {
    minHeight: tokens.typography.discoverySubtitle.lineHeight * 2,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  controls: { height: layout.photoControlSize, justifyContent: 'center' },
  preference: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
