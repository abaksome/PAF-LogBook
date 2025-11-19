
import React, { useRef, useState, useEffect } from 'react';
import { XMarkIcon, CameraIcon } from './icons';
import { ThemeConfig } from '../utils/theme';

interface CameraCaptureProps {
  onCancel: () => void;
  onConfirm: (base64Image: string) => void;
  themeConfig: ThemeConfig;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCancel, onConfirm, themeConfig }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isMounted = true;

    const startCamera = async () => {
        try {
            setError(null);
            // Prefer user facing camera for selfies/profile, but allow system default
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            
            if (!isMounted) {
                mediaStream.getTracks().forEach(track => track.stop());
                return;
            }

            activeStream = mediaStream;
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err) {
            if (!isMounted) return;
            console.error("Error accessing camera: ", err);
            setError("Could not access camera. Please ensure you have granted camera permissions.");
        }
    };

    if (!capturedImage) {
        startCamera();
    }

    return () => {
        isMounted = false;
        if (activeStream) {
            activeStream.getTracks().forEach(track => track.stop());
        }
    };
  }, [capturedImage]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        // Draw the video frame to the canvas
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedImage(dataUrl);
        // Stop stream immediately after capture to save resources
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
      }
    }
  };

  const handleRetake = () => {
      setCapturedImage(null);
      // Effect will restart camera when capturedImage becomes null
  };
  
  const handleConfirm = () => capturedImage && onConfirm(capturedImage);

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md relative overflow-hidden border border-slate-700 flex flex-col max-h-[90vh]">
        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent z-10 flex justify-between items-start">
            <h3 className="text-white font-medium shadow-sm">Take Photo</h3>
            <button onClick={onCancel} className="bg-black/30 text-white rounded-full p-2 hover:bg-black/50 transition-colors backdrop-blur-md">
                <XMarkIcon className="w-6 h-6" />
            </button>
        </div>
        
        <canvas ref={canvasRef} className="hidden" />
        
        <div className="relative flex-grow bg-black flex items-center justify-center overflow-hidden">
            {error ? (
                <div className="text-center p-6">
                    <CameraIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-red-400 mb-4">{error}</p>
                    <button onClick={onCancel} className="px-4 py-2 bg-slate-700 text-white rounded-md hover:bg-slate-600 transition-colors">Close</button>
                </div>
            ) : capturedImage ? (
                <img src={capturedImage} alt="Captured preview" className="w-full h-full object-contain" />
            ) : (
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-contain scale-x-[-1]" />
            )}
        </div>

        <div className="p-6 bg-slate-900 flex justify-center items-center gap-6 shrink-0">
            {capturedImage ? (
            <>
                <button onClick={handleRetake} className="px-6 py-2.5 rounded-full bg-slate-700 text-white font-medium hover:bg-slate-600 transition-colors">Retake</button>
                <button onClick={handleConfirm} className={`px-6 py-2.5 rounded-full ${themeConfig.primaryBg} text-white font-medium ${themeConfig.primaryBgHover} transition-colors shadow-lg shadow-purple-500/20`}>Use Photo</button>
            </>
            ) : !error && (
            <button onClick={handleCapture} className="p-1.5 rounded-full border-4 border-white/30 hover:border-white/50 transition-colors group">
                <div className="w-16 h-16 bg-white rounded-full shadow-lg transform group-active:scale-90 transition-transform duration-150"></div>
            </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
