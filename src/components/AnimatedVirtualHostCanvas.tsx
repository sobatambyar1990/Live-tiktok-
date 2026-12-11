import React, { useCallback, useState } from 'react';
import { Expressive2DHeadCanvas } from './Expressive2DHeadCanvas';
import { ThreeVirtualHeadCanvas } from './ThreeVirtualHeadCanvas';
import type {
  AvatarBehaviorId,
  AvatarGesturePulse,
  SpokenWordPulse,
  StageBackdropMode,
  VirtualAvatarConfig,
} from '../types/bridge';

interface AnimatedVirtualHostCanvasProps {
  avatar: VirtualAvatarConfig;
  renderMode?: '3D' | '2D';
  isSpeaking: boolean;
  isSynthesizing: boolean;
  activeText: string;
  wordPulse: SpokenWordPulse;
  behavior: AvatarBehaviorId;
  gesturePulse: AvatarGesturePulse;
  audioLevel?: number;
  backdropMode?: StageBackdropMode;
  className?: string;
}

export const AnimatedVirtualHostCanvas: React.FC<AnimatedVirtualHostCanvasProps> = ({
  renderMode = '3D',
  ...props
}) => {
  const [webglFailed, setWebglFailed] = useState(false);

  const handleFallback = useCallback(() => {
    setWebglFailed(true);
  }, []);

  if (renderMode === '2D' || webglFailed) {
    return (
      <Expressive2DHeadCanvas
        avatar={props.avatar}
        isSpeaking={props.isSpeaking}
        isSynthesizing={props.isSynthesizing}
        wordPulse={props.wordPulse}
        behavior={props.behavior}
        gesturePulse={props.gesturePulse}
        audioLevel={props.audioLevel}
        backdropMode={props.backdropMode}
        className={props.className}
      />
    );
  }

  return (
    <ThreeVirtualHeadCanvas
      avatar={props.avatar}
      isSpeaking={props.isSpeaking}
      isSynthesizing={props.isSynthesizing}
      wordPulse={props.wordPulse}
      behavior={props.behavior}
      gesturePulse={props.gesturePulse}
      audioLevel={props.audioLevel}
      backdropMode={props.backdropMode}
      onWebglFallback={handleFallback}
      className={props.className}
    />
  );
};
