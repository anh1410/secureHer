import { useEffect, useRef, useState } from "react";

function CameraRecorder() {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const isRecordingRef = useRef(false);
    const [recording, setRecording] = useState(false);
    const [cameraReady, setCameraReady] = useState(false);
    const [cameraError, setCameraError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const initCamera = async () => {
            if (streamRef.current) {
                return streamRef.current;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                if (!isMounted) {
                    stream.getTracks().forEach((track) => track.stop());
                    return null;
                }

                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setCameraReady(true);
                setCameraError("");
                return stream;
            } catch (error) {
                setCameraReady(false);
                setCameraError("Camera/mic access blocked or unavailable.");
                console.error("Unable to initialize camera:", error);
                return null;
            }
        };

        const startAutoRecord = async () => {
            if (isRecordingRef.current) {
                return;
            }

            const stream = await initCamera();
            if (!stream) {
                return;
            }

            mediaRecorderRef.current = new MediaRecorder(stream);

            const chunks = [];
            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                isRecordingRef.current = false;
                setRecording(false);

                const blob = new Blob(chunks, { type: "video/webm" });
                if (!blob.size) {
                    return;
                }

                const uploadIncident = (lat = "", lng = "") => {
                    const user = JSON.parse(localStorage.getItem("user") || "null");
                    const formData = new FormData();
                    formData.append("video", blob, "incident.mp4");

                    if (user?._id) {
                        formData.append("userId", user._id);
                    }

                    if (lat !== "" && lng !== "") {
                        formData.append("lat", String(lat));
                        formData.append("lng", String(lng));
                    }

                    fetch("/api/alert/upload-incident", { method: "POST", body: formData })
                        .catch((error) => {
                            console.error("Video upload failed:", error);
                        });
                };

                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                        (position) => {
                            uploadIncident(position.coords.latitude, position.coords.longitude);
                        },
                        () => {
                            uploadIncident();
                        }
                    );
                } else {
                    uploadIncident();
                }
            };

            mediaRecorderRef.current.start();
            isRecordingRef.current = true;
            setRecording(true);
            setTimeout(() => {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                    mediaRecorderRef.current.stop();
                }
            }, 10000); // Record for 10s
        };

        initCamera();

        window.addEventListener("start-recording", startAutoRecord);
        return () => {
            isMounted = false;
            window.removeEventListener("start-recording", startAutoRecord);

            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                mediaRecorderRef.current.stop();
            }

            if (streamRef.current) {
                streamRef.current.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
            }
        };
    }, []);

    return (
        <div className="w-full max-w-md">
            <video ref={videoRef} autoPlay muted playsInline className="w-full rounded-md" />
            <div className="mt-2 text-sm">
                {cameraError
                    ? `⚠️ ${cameraError}`
                    : recording
                        ? "🔴 Recording Incident..."
                        : cameraReady
                            ? "🛡️ Camera Ready"
                            : "Initializing camera..."}
            </div>
        </div>
    );
}

export default CameraRecorder;