import { useEffect, useRef, useState } from 'react';

const MAX_AUDIO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB (backend limit ke hisaab se)

const AudioRecorder = ({ onMediaReady }) => {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const isMountedRef = useRef(true);

  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimer();
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType =
        typeof MediaRecorder !== 'undefined' &&
        MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      setSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        clearTimer();
        stream.getTracks().forEach((track) => track.stop());

        if (!isMountedRef.current) return;

        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        const ext = finalType.includes('mp4')
          ? 'm4a'
          : finalType.includes('ogg')
          ? 'ogg'
          : 'webm';
        const file = new File([blob], `voice-wish-${Date.now()}.${ext}`, {
          type: finalType,
        });

        if (audioUrl) {
          URL.revokeObjectURL(audioUrl);
        }
        const previewUrl = URL.createObjectURL(blob);
        setAudioUrl(previewUrl);
        onMediaReady(file);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      clearTimer();
      setIsRecording(false);
      setError('Microphone permission denied or not available on this device.');
    }
  };

  const stopRecording = () => {
    clearTimer();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === 'recording'
    ) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileUpload = (e) => {
    setError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_AUDIO_SIZE_BYTES) {
      setError('Audio file size must be 50 MB or less.');
      return;
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(URL.createObjectURL(file));
    onMediaReady(file);
  };

  const clearAudio = () => {
    clearTimer();
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl('');
    setSeconds(0);
    setError('');
    onMediaReady(null);
  };

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="border border-purple-200 bg-purple-50/40 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
          >
            🎙️ Record Voice Note
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
          >
            ⏹️ Stop Recording ({formatTime(seconds)})
          </button>
        )}

        <label className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium cursor-pointer">
          Upload Audio File
          <input
            type="file"
            accept="audio/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        {audioUrl && (
          <button
            type="button"
            onClick={clearAudio}
            className="text-xs text-red-600 hover:underline cursor-pointer"
          >
            Remove
          </button>
        )}
      </div>

      {isRecording && (
        <p className="text-xs text-red-600 font-medium animate-pulse">
          Recording voice note ({formatTime(seconds)})... Speak your wish clearly.
        </p>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {audioUrl && (
        <audio controls src={audioUrl} className="w-full mt-2" />
      )}
    </div>
  );
};

export default AudioRecorder;