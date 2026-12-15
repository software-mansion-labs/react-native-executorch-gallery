import { Ionicons } from '@expo/vector-icons';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PhotoActionButton } from '@/components/PhotoActionButton';
import { SpeechActivityHalo } from '@/components/speech-to-text/SpeechActivityHalo';
import { SAMPLE_TEXT, type useVoiceSample } from '@/hooks/text-to-speech/useVoiceSample';
import { tokens, useTheme } from '@/theme';

type Sample = ReturnType<typeof useVoiceSample>;

export function RecordAgain({ sample, disabled }: { sample: Sample; disabled: boolean }) {
  const { colors, iconSize } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Record again"
      disabled={disabled}
      style={[styles.link, disabled && { opacity: tokens.opacity.disabled }]}
      onPress={() => {
        Keyboard.dismiss();
        sample.open();
      }}
    >
      <View
        style={[
          styles.retake,
          { backgroundColor: colors.promptSurface, borderColor: colors.promptBorder },
        ]}
      >
        <Ionicons name="mic-outline" color={colors.text} size={iconSize.small} />
        <AppText variant="settingsBody">Record again</AppText>
      </View>
    </Pressable>
  );
}

export function VoiceRecorder({ sample }: { sample: Sample }) {
  const { colors } = useTheme();
  const { learning, isRecording, starting, voice, error } = sample;
  const instruction = learning
    ? 'Learning your voice…'
    : starting
      ? 'Starting microphone…'
      : isRecording
        ? `Tap stop when done · ${sample.remaining}s`
        : 'Tap the mic, then read aloud';
  return (
    <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
      <View style={styles.main}>
        <AppText
          accessibilityLiveRegion="polite"
          tone="muted"
          variant="title"
          style={styles.center}
        >
          {instruction}
        </AppText>
        <AppText variant="readAlong" style={styles.center}>
          “{SAMPLE_TEXT}”
        </AppText>
        <View style={styles.controls}>
          <View style={styles.record}>
            {isRecording && <SpeechActivityHalo level={sample.level} />}
            <PhotoActionButton
              primary={isRecording}
              iconName={isRecording ? 'stop' : 'mic-outline'}
              label={isRecording ? 'Stop recording' : 'Start recording'}
              loading={learning || starting}
              disabled={learning || starting}
              onPress={isRecording ? sample.finish : sample.record}
            />
          </View>
          {error && (
            <AppText accessibilityRole="alert" style={[styles.center, { color: colors.danger }]}>
              {error}
            </AppText>
          )}
        </View>
      </View>
      <View style={styles.actions}>
        {voice && !sample.busy && (
          <Pressable accessibilityRole="button" style={styles.link} onPress={sample.remove}>
            <AppText style={{ color: colors.danger }}>Forget my voice</AppText>
          </Pressable>
        )}
        {(voice || sample.busy) && (
          <Pressable accessibilityRole="button" style={styles.link} onPress={sample.close}>
            <AppText>Cancel</AppText>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const { spacing, layout } = tokens;
const styles = StyleSheet.create({
  retake: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: tokens.radius.pill,
    borderWidth: tokens.borderWidth.hairline,
  },
  link: { alignSelf: 'center', minHeight: layout.touchTarget, justifyContent: 'center' },
  screen: { flexGrow: 1, alignItems: 'center', gap: spacing.lg },
  main: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  center: { textAlign: 'center', paddingHorizontal: spacing.lg },
  controls: { alignItems: 'center', gap: spacing.sm },
  actions: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xxl,
  },
  record: {
    width: layout.speechActivitySize,
    height: layout.speechActivitySize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
