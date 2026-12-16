import { useEffect, useRef, useState } from 'react';
import { models, useTranslator } from 'react-native-executorch';

import { ScreenWrapper } from '@/components/ScreenWrapper';
import { TaskScreen } from '@/components/TaskScreen';
import { TextTaskView, type TextTaskResult } from '@/components/TextTaskView';
import { LanguagePicker } from '@/components/translation/LanguagePicker';
import { useModelControls } from '@/hooks/useModelControls';
import { useTaskState } from '@/hooks/useTaskState';
import { languages, type LanguagePair } from '@/lib/translation';

const MODEL = models.translation.VERSORMT_EU10.DEFAULT;
const initialPair: LanguagePair = { sourceLanguage: 'en', targetLanguage: 'pl' };

function TranslationTask() {
  const model = useModelControls(MODEL.modelPath, { name: 'versorMT-EU10' });
  const [pair, setPair] = useTaskState(initialPair, model.revision);
  const [input, setInput] = useTaskState('', model.revision);
  const [result, setResult] = useTaskState<TextTaskResult | null>(null, model.revision);
  const [error, setError] = useTaskState<string | null>(null, model.revision);
  const [busy, setBusy] = useState(false);
  const translator = useTranslator(MODEL, { preventLoad: !model.loaded });
  const { name, suggestions } = languages[pair.sourceLanguage];
  const stopped = useRef(false);
  const { translateStop } = translator;
  useEffect(() => () => translateStop?.(), [translateStop]);

  const stop = () => {
    stopped.current = true;
    translateStop?.();
  };

  const changePair = (next: LanguagePair) => {
    if (busy) return;
    if (!input && result) {
      if (next.sourceLanguage === pair.sourceLanguage) setInput(result.input);
      if (next.sourceLanguage === pair.targetLanguage) setInput(result.text);
    }
    setPair(next);
    setResult(null);
    setError(null);
  };

  const run = async () => {
    const source = input.trim();
    if (!source || !model.loaded || !translator.isReady || !translator.translate) return;
    if (busy || model.deleting) return;
    stopped.current = false;
    setBusy(true);
    setError(null);
    setInput('');
    setResult({ input: source, text: '' });
    let streaming = true;
    try {
      const started = performance.now();
      const text = await translator.translate(source, pair, (token) => {
        if (streaming)
          setResult((current) => current && { ...current, text: current.text + token });
      });
      if (stopped.current) setInput(source);
      setResult({
        input: source,
        text,
        stopped: stopped.current,
        latency: Math.round(performance.now() - started),
      });
    } catch (cause) {
      setInput(source);
      setResult(null);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      streaming = false;
      setBusy(false);
    }
  };

  return (
    <TaskScreen
      title="Translation"
      model={model}
      status={translator}
      busy={busy}
      error={error}
      scrollable={false}
    >
      <TextTaskView
        header={<LanguagePicker pair={pair} onChange={changePair} disabled={busy} />}
        title="Find the words"
        description="Translate between 10 European languages, even offline."
        placeholder={`Write in ${name}…`}
        submitLabel="Translate text"
        suggestions={suggestions}
        model={model}
        status={translator}
        task={{ input, setInput, result, busy, run, stop }}
      />
    </TaskScreen>
  );
}

export default function TranslationScreen() {
  return (
    <ScreenWrapper unmountOnBlur>
      <TranslationTask />
    </ScreenWrapper>
  );
}
