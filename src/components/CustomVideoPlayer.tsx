"use client";

import { useRef, useState, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize } from "lucide-react";

export function CustomVideoPlayer({ src, title, onPlay }: { src: string; title?: string; onPlay?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isCustomFullscreen, setIsCustomFullscreen] = useState(false);

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
        if (onPlay) onPlay();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const total = videoRef.current.duration;
      setProgress((current / total) * 100);
      setCurrentTime(current);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    if (videoRef.current) {
      const time = (value / 100) * videoRef.current.duration;
      videoRef.current.currentTime = time;
      setProgress(value);
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    setVolume(value);
    if (videoRef.current) {
      videoRef.current.volume = value;
      setIsMuted(value === 0);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
      if (isMuted && volume === 0) {
        setVolume(1);
        videoRef.current.volume = 1;
      }
    }
  };

  const toggleFullscreen = () => {
    if (!isCustomFullscreen) {
      dialogRef.current?.showModal();
      setIsCustomFullscreen(true);
    } else {
      dialogRef.current?.close();
      setIsCustomFullscreen(false);
    }
  };

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
    }
  }, []);

  return (
    <dialog 
      ref={dialogRef}
      onClose={() => setIsCustomFullscreen(false)}
      className={`group bg-black p-0 m-0 border-0 flex justify-center items-center transition-all duration-300 backdrop:bg-slate-900/60 backdrop:backdrop-blur-sm ${
        isCustomFullscreen 
          ? "fixed inset-0 z-[100] w-screen h-screen flex-col bg-transparent" 
          : "w-full h-full relative overflow-hidden"
      }`}
      style={{
        display: isCustomFullscreen ? undefined : 'flex',
        maxWidth: isCustomFullscreen ? '100vw' : undefined,
        maxHeight: isCustomFullscreen ? '100vh' : undefined
      }}
    >
      {/* Fullscreen Title Overlay */}
      {isCustomFullscreen && title && (
        <div className="absolute top-0 left-0 right-0 p-6 pt-8 bg-gradient-to-b from-black/80 to-transparent z-[101] max-w-[1000px] mx-auto opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <h2 className="text-white text-xl md:text-2xl font-bold tracking-tight drop-shadow-md">{title} Explainer</h2>
        </div>
      )}

      <video
        ref={videoRef}
        src={src}
        className={`w-full ${isCustomFullscreen ? 'max-w-[1000px] shadow-2xl rounded-xl' : 'h-full object-cover'}`}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        controlsList="nodownload"
        disablePictureInPicture
        onClick={togglePlay}
      />

      {/* Controls Overlay */}
      <div 
        className={`absolute bottom-0 left-0 right-0 p-4 pt-16 bg-gradient-to-t from-black/80 to-transparent flex flex-col gap-2 transition-opacity duration-300 opacity-0 group-hover:opacity-100 ${
          isCustomFullscreen ? 'max-w-[1000px] mx-auto bottom-8' : ''
        }`}
      >
        <input
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={handleSeek}
          className="w-full h-1.5 appearance-none bg-slate-600 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-teal-500"
        />

        <div className="flex items-center justify-between text-white mt-1">
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} className="hover:text-teal-400 transition-colors focus:outline-none" aria-label={isPlaying ? "Pause" : "Play"}>
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>
            
            <div className="flex items-center gap-2 group/vol">
              <button onClick={toggleMute} className="hover:text-teal-400 transition-colors focus:outline-none" aria-label={isMuted ? "Unmute" : "Mute"}>
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-0 opacity-0 group-hover/vol:w-20 group-hover/vol:opacity-100 transition-all duration-300 h-1.5 appearance-none bg-slate-600 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-teal-500"
              />
            </div>
            
            <div className="text-xs font-medium text-slate-200 tracking-wide min-w-[80px]">
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>

          <button 
            onClick={toggleFullscreen} 
            className="hover:text-teal-400 transition-colors focus:outline-none"
            aria-label="Toggle Fullscreen"
          >
            {isCustomFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </dialog>
  );
}
