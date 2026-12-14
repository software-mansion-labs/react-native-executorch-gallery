import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { IconToggle } from '@/components/IconToggle';
import { VoiceOrb } from '@/components/audio/VoiceOrb';
import { AppText } from '@/components/AppText';
import type { useVoiceConversation } from '@/hooks/audio/useVoiceConversation';
import { tokens, useTheme } from '@/theme';

type Conversation = ReturnType<typeof useVoiceConversation>;
const labels = {
  idle: 'Tap to talk',
  listening: 'Listening',
  transcribing: 'Transcribing',
  cloning: 'Learning your voice',
  thinking: 'Thinking',
  speaking: 'Speaking',
  stopping: 'Stopping',
};

export function ConversationStage({ conversation }: { conversation: Conversation }) {
  const { phase, matchVoice, setMatchVoice, start, stop, send, canSend } = conversation;
  const { iconSize } = useTheme();
  const idle = phase === 'idle';
  const hint = idle
    ? matchVoice
      ? 'The voice is cloned from your first turn of a conversation.'
      : 'Everything runs on this phone'
    : phase === 'listening' && conversation.needsVoice
      ? 'Say a few sentences. I will answer in your voice'
      : canSend
        ? 'Pause or tap to send'
        : 'Tap to end';
  return (
    <View style={styles.root}>
      <View style={styles.center}>
        <VoiceOrb
          phase={phase === 'transcribing' || phase === 'cloning' ? 'thinking' : phase}
          level={conversation.level}
          accessibilityLabel={
            idle ? 'Start conversation' : canSend ? 'Send voice message' : 'Stop conversation'
          }
          disabled={phase === 'stopping'}
          onPress={idle ? start : canSend ? send : stop}
        />
        <AppText accessibilityLiveRegion="polite" variant="hero">
          {labels[phase]}
        </AppText>
        <AppText variant="discoverySubtitle" tone="muted" style={styles.hint}>
          {hint}
        </AppText>
      </View>
      <View style={styles.controls}>
        {idle && (
          <View style={styles.preference}>
            <AppText variant="title">Answer in my voice</AppText>
            <IconToggle
              label="Answer in my voice"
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
      </View>
    </View>
  );
}
const { spacing, layout } = tokens;
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  hint: {
    minHeight: tokens.typography.discoverySubtitle.lineHeight * 2,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  controls: { height: layout.photoControlSize, justifyContent: 'center' },
  preference: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
