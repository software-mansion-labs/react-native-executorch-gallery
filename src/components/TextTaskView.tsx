import { useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { ModelSetup } from '@/components/ModelSetup';
import type { ModelStatus } from '@/components/ModelSheet';
import { PromptInput } from '@/components/PromptInput';
import { PromptStage } from '@/components/PromptStage';
import { TaskHero } from '@/components/TaskHero';
import { TaskHeroStage } from '@/components/TaskHeroStage';
import { ThinkingIndicator } from '@/components/ThinkingIndicator';
import { useChatKeyboard } from '@/hooks/useChatKeyboard';
import type { ModelControls } from '@/hooks/useModelControls';
import { tokens } from '@/theme';

export type TextTaskResult = { input: string; text: string; latency?: number; stopped?: boolean };

const previewLines = 3;

function OriginalText({ text, onToggle }: { text: string; onToggle: (expanded: boolean) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [long, setLong] = useState(false);
  return (
    <View>
      <AppText
        variant="secondary"
        style={styles.measure}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        numberOfLines={previewLines + 1}
        onTextLayout={({ nativeEvent }) => setLong(nativeEvent.lines.length > previewLines)}
      >
        {text}
      </AppText>
      <AppText variant="secondary" tone="muted" numberOfLines={expanded ? undefined : previewLines}>
        {text}
      </AppText>
      {long && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          style={styles.toggle}
          onPress={() => {
            onToggle(!expanded);
            setExpanded(!expanded);
          }}
        >
          <AppText variant="secondary">{expanded ? 'Show less' : 'Show more'}</AppText>
        </Pressable>
      )}
    </View>
  );
}

/** Shared text-task presentation with explicit model setup, editable examples and a readable result. */
export function TextTaskView({
  header,
  title,
  description,
  placeholder,
  submitLabel,
  suggestions,
  model,
  status,
  task,
}: {
  header?: ReactNode;
  title: string;
  description: string;
  placeholder: string;
  submitLabel: string;
  suggestions: readonly { label: string; prompt: string }[];
  model: ModelControls;
  status: ModelStatus;
  task: {
    input: string;
    setInput: (value: string) => void;
    result: TextTaskResult | null;
    busy: boolean;
    run: () => Promise<void>;
    stop?: () => void;
  };
}) {
  const { keyboardStyle, heroStyle } = useChatKeyboard();
  const scroll = useRef<ScrollView>(null);
  const followOutput = useRef(false);
  const ready = model.prepared && model.loaded && status.isReady && !model.deleting;
  return (
    <Animated.View style={[styles.root, keyboardStyle]}>
      {ready && header}
      <PromptStage
        footer={
          ready ? (
            <>
              {task.busy && !task.result?.text && (
                <View style={styles.activity}>
                  <ThinkingIndicator accessibilityLabel="Processing text" />
                </View>
              )}
              <PromptInput
                value={task.input}
                onChangeText={task.setInput}
                onSubmit={() => {
                  followOutput.current = true;
                  Keyboard.dismiss();
                  void task.run();
                }}
                isGenerating={task.busy}
                onStop={task.stop}
                disabled={task.busy}
                canSubmit={!!task.input.trim() && !task.busy}
                placeholder={placeholder}
                submitLabel={submitLabel}
                suggestions={suggestions}
              />
            </>
          ) : null
        }
      >
        {(contentInset) => (
          <>
            <ScrollView
              ref={scroll}
              onScrollBeginDrag={() => {
                followOutput.current = false;
              }}
              onContentSizeChange={() => {
                if (followOutput.current && task.result)
                  scroll.current?.scrollToEnd({ animated: false });
              }}
              style={styles.content}
              contentContainerStyle={[styles.result, contentInset]}
              keyboardDismissMode="interactive"
            >
              {task.result && (
                <>
                  <OriginalText
                    key={task.result.input}
                    text={task.result.input}
                    onToggle={(expanded) => {
                      followOutput.current = !expanded && task.busy;
                    }}
                  />
                  <AppText selectable>{task.result.text}</AppText>
                  {task.result.latency !== undefined && (
                    <AppText variant="secondary" tone="muted">
                      {task.result.stopped ? 'Stopped' : `${task.result.latency} ms`}
                    </AppText>
                  )}
                </>
              )}
            </ScrollView>

            {!task.result && !task.busy && (
              <TaskHeroStage style={heroStyle} pointerEvents={ready ? 'none' : 'box-none'}>
                <TaskHero
                  title={title}
                  description={description}
                  setup={<ModelSetup model={model} status={status} />}
                />
              </TaskHeroStage>
            )}
          </>
        )}
      </PromptStage>
    </Animated.View>
  );
}

const { spacing } = tokens;
const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
  result: { flexGrow: 1, justifyContent: 'center', gap: spacing.xl, paddingVertical: spacing.xl },
  measure: { position: 'absolute', left: 0, right: 0, opacity: 0 },
  toggle: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: tokens.layout.touchTarget,
  },
  activity: { alignItems: 'center' },
});
