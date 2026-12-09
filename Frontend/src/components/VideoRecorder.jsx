import { useEffect, useRef, useState } from 'react';

const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB (backend limit ke hisaab se)

const VideoRecorder = ({ onMediaReady }) => {
  const videoPreviewRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const isMountedRef = useRef(true);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState('');
  const [error, setError] = useState('');

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopCameraStream = () => {
    clearTimer();
    setIsRecording(false);
    setSeconds(0);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
    setIsCameraOn(false);
  };

  useEffect(() => {
    if (isCameraOn && streamRef.current && videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = streamRef.current;
    }
  }, [isCameraOn]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCameraStream();
      if (recordedVideoUrl) {
        URL.revokeObjectURL(recordedVideoUrl);
      }
    };
  }, [recordedVideoUrl]);

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;
      setIsCameraOn(true);
    } catch (err) {
      setError('Camera or microphone permission denied/unavailable.');
    }
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    setError('');

    const mimeType =
      typeof MediaRecorder !== 'undefined' &&
      MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

    const recorder = mimeType
      ? new MediaRecorder(streamRef.current, { mimeType })
      : new MediaRecorder(streamRef.current);

    chunksRef.current = [];
    setSeconds(0);

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const finalType = recorder.mimeType || 'video/webm';
      const blob = new Blob(chunksRef.current, { type: finalType });
      const ext = finalType.includes('mp4') ? 'mp4' : 'webm';
      const file = new File([blob], `video-wish-${Date.now()}.${ext}`, {
        type: finalType,
      });

      stopCameraStream();

      if (!isMountedRef.current) return;

      if (recordedVideoUrl) {
        URL.revokeObjectURL(recordedVideoUrl);
      }
      const url = URL.createObjectURL(blob);
      setRecordedVideoUrl(url);
      onMediaReady(file);
    };

    mediaRecorderRef.current = recorder;
    recorder.start(250);
    setIsRecording(true);

    timerRef.current = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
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

    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setError('Video file size must be 50 MB or less.');
      return;
    }

    stopCameraStream();
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl(URL.createObjectURL(file));
    onMediaReady(file);
  };

  const clearVideo = () => {
    stopCameraStream();
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl('');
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
        {!isCameraOn && !isRecording && (
          <button
            type="button"
            onClick={startCamera}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
          >
            🎥 Open Camera
          </button>
        )}

        {isCameraOn && !isRecording && (
          <button
            type="button"
            onClick={startRecording}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
          >
            ⏺️ Start Recording
          </button>
        )}

        {isRecording && (
          <button
            type="button"
            onClick={stopRecording}
            className="bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
          >
            ⏹️ Stop & Save ({formatTime(seconds)})
          </button>
        )}

        {isCameraOn && !isRecording && (
          <button
            type="button"
            onClick={stopCameraStream}
            className="text-xs text-gray-600 hover:underline cursor-pointer"
          >
            Close Camera
          </button>
        )}

        <label className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium cursor-pointer">
          Upload Video File
          <input
            type="file"
            accept="video/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        {recordedVideoUrl && (
          <button
            type="button"
            onClick={clearVideo}
            className="text-xs text-red-600 hover:underline cursor-pointer"
          >
            Remove
          </button>
        )}
      </div>

      {isRecording && (
        <p className="text-xs text-red-600 font-medium animate-pulse">
          Recording video wish ({formatTime(seconds)})...
        </p>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {isCameraOn && (
        <video
          ref={videoPreviewRef}
          autoPlay
          muted
          playsInline
          className="w-full max-h-64 rounded-lg bg-black object-cover"
        />
      )}

      {recordedVideoUrl && !isCameraOn && (
        <video
          controls
          src={recordedVideoUrl}
          className="w-full max-h-64 rounded-lg bg-black"
        />
      )}
    </div>
  );
};

export default VideoRecorder;