import { ScreenWrapper } from '@/components/ScreenWrapper';
import { TaskScreen } from '@/components/TaskScreen';
import { TextToSpeechView } from '@/components/text-to-speech/TextToSpeechView';
import { VoiceRecorder, RecordAgain } from '@/components/text-to-speech/VoiceSampleControls';
import { useReverbSpeech } from '@/hooks/text-to-speech/useReverbSpeech';

function VoiceCloningTask() {
  const { model, status, error, input, setInput, playback, busy, sample, run } = useReverbSpeech();
  const ready = model.prepared && status.isReady;
  return (
    <TaskScreen
      title="Voice cloning"
      model={model}
      status={status}
      error={sample.visible ? null : error}
      busy={busy}
      scrollable={false}
    >
      {ready && sample.visible ? (
        <VoiceRecorder sample={sample} />
      ) : (
        <>
          {ready && <RecordAgain sample={sample} disabled={playback.busy} />}
          <TextToSpeechView
            title={ready ? 'Your voice is ready' : 'Hear your own voice'}
            description={
              ready
                ? 'Type a message or choose an example.'
                : 'Speak in English for 3–10 seconds to clone your voice for this session.'
            }
            input={input}
            onInputChange={setInput}
            onRun={run}
            onReplay={() => run(true)}
            playback={playback}
            model={model}
            status={status}
            canReplay={!!playback.text && !playback.busy}
          />
        </>
      )}
    </TaskScreen>
  );
}

export default function VoiceCloningScreen() {
  return (
    <ScreenWrapper unmountOnBlur>
      <VoiceCloningTask />
    </ScreenWrapper>
  );
}
