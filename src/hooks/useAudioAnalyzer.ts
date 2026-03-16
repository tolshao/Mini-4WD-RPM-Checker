import { useState, useEffect, useRef, useCallback } from 'react';

export interface ChartDataPoint {
  rpm: number;
  amplitude: number;
  isPeak: boolean;
}

interface AudioAnalyzerResult {
  rpm: number;
  isRecording: boolean;
  startRecording: () => void;
  stopRecording: () => void;
  error: string | null;
  chartData: ChartDataPoint[];
}

export function useAudioAnalyzer(): AudioAnalyzerResult {
  const [isRecording, setIsRecording] = useState(false);
  const [rpm, setRpm] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef<number | null>(null);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 16384; // High resolution for better frequency detection
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      setIsRecording(true);
      setError(null);
      analyzeAudio();
    } catch (err) {
      setError('Microphone access denied or not available.');
      console.error(err);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    setIsRecording(false);
    setRpm(0);
    setChartData([]);
  }, []);

  const analyzeAudio = () => {
    if (!analyserRef.current || !audioContextRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const data = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(data);

    const sampleRate = audioContextRef.current.sampleRate;
    const binWidth = sampleRate / analyser.fftSize;

    // Mini 4WD motors typically run between 10,000 and 60,000 RPM
    // 10,000 RPM = 166.6 Hz
    // 60,000 RPM = 1000.0 Hz
    const minFreq = 166.6;
    const maxFreq = 1000.0;
    const minBin = Math.floor(minFreq / binWidth);
    const maxBin = Math.ceil(maxFreq / binWidth);

    // 1. Calculate overall volume to detect silence
    let totalVolume = 0;
    for (let i = 0; i < bufferLength; i++) {
      totalVolume += data[i];
    }
    const avgVolume = totalVolume / bufferLength;

    let maxAmplitude = 0;
    let peakBin = 0;
    let rangeSum = 0;
    let rangeCount = 0;

    // 2. Find peak in the target range
    for (let i = minBin; i <= maxBin; i++) {
      rangeSum += data[i];
      rangeCount++;
      if (data[i] > maxAmplitude) {
        maxAmplitude = data[i];
        peakBin = i;
      }
    }

    const rangeAvg = rangeSum / rangeCount;
    // Prominence: How much the peak stands out from the surrounding frequencies
    const prominence = maxAmplitude - rangeAvg;

    let detectedRpm = 0;

    // 3. Logic: Must not be silent, must be loud enough, and must be a narrow band (high prominence)
    // Environmental noise is wide-band (low prominence), motor is narrow-band (high prominence)
    if (avgVolume > 5 && maxAmplitude > 100 && prominence > 40) {
      const peakFreq = peakBin * binWidth;
      detectedRpm = Math.round(peakFreq * 60);
      
      setRpm((prevRpm) => {
        if (prevRpm === 0) return detectedRpm;
        return Math.round(prevRpm * 0.8 + detectedRpm * 0.2); // Smoothing
      });
    } else {
      setRpm(0);
    }

    // 4. Generate Chart Data (Downsample for UI, exactly mapping 10k to 60k RPM)
    const BARS = 60;
    const newChartData: ChartDataPoint[] = [];
    const binStep = (maxBin - minBin) / BARS;

    for (let i = 0; i < BARS; i++) {
      const startBin = Math.floor(minBin + i * binStep);
      const endBin = Math.floor(minBin + (i + 1) * binStep);
      let maxInBar = 0;
      let barPeakBin = startBin;
      
      for (let j = startBin; j < endBin; j++) {
        if (data[j] > maxInBar) {
          maxInBar = data[j];
          barPeakBin = j;
        }
      }
      
      const barRpm = Math.round((startBin * binWidth) * 60);
      const isPeak = detectedRpm > 0 && barPeakBin === peakBin;
      
      newChartData.push({
        rpm: barRpm,
        amplitude: maxInBar,
        isPeak
      });
    }

    setChartData(newChartData);
    requestRef.current = requestAnimationFrame(analyzeAudio);
  };

  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  return { rpm, isRecording, startRecording, stopRecording, error, chartData };
}
