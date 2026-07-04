import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from "react";

/**
 * Webcam viewfinder with animated corner brackets — the signature scan element.
 * state: "idle" | "scanning" | "match" | "unknown" | "error"
 */
const Viewfinder = forwardRef(function Viewfinder({ state = "idle", label }, ref) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } })
      .then((stream) => {
        if (!mounted) return;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setReady(true);
        }
      })
      .catch(() => setReady(false));
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useImperativeHandle(ref, () => ({
    capture: () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return Promise.resolve(null);
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    },
  }));

  return (
    <div className={`viewfinder viewfinder--${state}`}>
      <video ref={videoRef} autoPlay playsInline muted className="viewfinder__video" />
      <canvas ref={canvasRef} style={{ display: "none" }} />
      <div className="viewfinder__frame">
        <span className="corner corner--tl" />
        <span className="corner corner--tr" />
        <span className="corner corner--bl" />
        <span className="corner corner--br" />
        {state === "scanning" && <span className="scanline" />}
      </div>
      {!ready && <div className="viewfinder__placeholder">Requesting camera access…</div>}
      {label && <div className="viewfinder__label">{label}</div>}
    </div>
  );
});

export default Viewfinder;
