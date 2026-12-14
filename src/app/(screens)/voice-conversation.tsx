import { ConversationStage } from '@/components/audio/ConversationStage';
import { ModelSetup } from '@/components/ModelSetup';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { TaskHero } from '@/components/TaskHero';
import { TaskHeroStage } from '@/components/TaskHeroStage';
import { TaskScreen } from '@/components/TaskScreen';
import { useVoiceConversation } from '@/hooks/audio/useVoiceConversation';

function VoiceConversationTask() {
  const conversation = useVoiceConversation();
  const { model, status, error, phase } = conversation;
  return (
    <TaskScreen
      title="Voice conversation"
      model={model}
      status={status}
      busy={phase !== 'idle'}
      error={error}
      scrollable={false}
    >
      {model.prepared && status.isReady && !model.deleting ? (
        <ConversationStage conversation={conversation} />
      ) : (
        <TaskHeroStage>
          <TaskHero
            title="Talk with an assistant"
            description="Have a hands-free conversation in English, entirely on your device."
            setup={<ModelSetup model={model} status={status} />}
          />
        </TaskHeroStage>
      )}
    </TaskScreen>
  );
}

export default function VoiceConversationScreen() {
  return (
    <ScreenWrapper unmountOnBlur>
      <VoiceConversationTask />
    </ScreenWrapper>
  );
}
