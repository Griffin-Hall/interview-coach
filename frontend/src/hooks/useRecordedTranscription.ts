import { useCallback, useEffect, useRef, useState } from 'react';
import { apiErrorMessage, transcribeAudio } from '../services/api';

/** Stop recording automatically so uploads stay under the server's size cap. */
const MAX_RECORDING_MS = 4 * 60 * 1000;

const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

/**
 * Voice input for browsers without built-in speech recognition (Firefox, Waterfox):
 * records the answer, then sends it to the server for transcription when you stop.
 */
export function useRecordedTranscription() {
  const isSupported =
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia;

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const contextRef = useRef<AudioContext | null>(null);
  const frameRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const resolveStopRef = useRef<((text: string) => void) | null>(null);

  const cleanup = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    frameRef.current = null;
    timeoutRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void contextRef.current?.close();
    contextRef.current = null;
    setAudioLevel(0);
  }, []);

  useEffect(
    () => () => {
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      cleanup();
    },
    [cleanup]
  );

  const start = useCallback(async (): Promise<boolean> => {
    if (!isSupported || recorderRef.current?.state === 'recording') return false;
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];

      // Level meter, same as the live speech mode.
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      contextRef.current = context;
      const data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const value of data) sum += ((value - 128) / 128) ** 2;
        setAudioLevel(Math.min(1, Math.sqrt(sum / data.length) * 4.5));
        frameRef.current = requestAnimationFrame(tick);
      };
      tick();

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        cleanup();
        setIsRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const resolve = resolveStopRef.current;
        resolveStopRef.current = null;
        if (blob.size === 0) {
          resolve?.('');
          return;
        }
        setIsTranscribing(true);
        try {
          resolve?.(await transcribeAudio(blob));
        } catch (transcribeError) {
          setError(apiErrorMessage(transcribeError, 'Could not transcribe the recording. Please type your answer.'));
          resolve?.('');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      timeoutRef.current = window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, MAX_RECORDING_MS);
      return true;
    } catch {
      cleanup();
      setError('Microphone permission was denied or no microphone was found.');
      return false;
    }
  }, [cleanup, isSupported]);

  /** Stops recording and resolves with the transcribed text ('' on failure). */
  const stop = useCallback((): Promise<string> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== 'recording') return Promise.resolve('');
    return new Promise((resolve) => {
      resolveStopRef.current = resolve;
      recorder.stop();
    });
  }, []);

  return { isSupported, isRecording, isTranscribing, error, audioLevel, start, stop };
}
