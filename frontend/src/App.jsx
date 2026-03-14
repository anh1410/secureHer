import { useState, useEffect, useRef } from "react"
import Register from "./components/Register"
import Dashboard from "./components/Dashboard"

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user"))
  )
  const [isListening, setIsListening] = useState(Boolean(JSON.parse(localStorage.getItem("user"))))
  const [transcript, setTranscript] = useState("")
  const [keywordAlert, setKeywordAlert] = useState("")
  const [sosStatus, setSosStatus] = useState("")
  const lastTriggerAtRef = useRef(0)

  const triggerEmergency = () => {
    console.log("Emergency triggered")
    getLocation()
    startRecording()
  }

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude
          const lng = position.coords.longitude
          console.log("Location fetched", lat, lng)
          setSosStatus("Sending SOS...")
          sendAlert(lat, lng)
        },
        (error) => {
          console.error("Location permission denied or error:", error)
          setSosStatus("Unable to fetch location")
        }
      )
    } else {
      console.error("Geolocation is not supported by this browser.")
      setSosStatus("Geolocation not supported")
    }
  }

  const startRecording = () => {
    console.log("Recording started...")
    window.dispatchEvent(new CustomEvent("start-recording"))
  }

  const sendAlert = async (lat, lng) => {
    if (!user?._id) {
      console.warn("No registered user found. Skipping SOS send.")
      setSosStatus("User not registered")
      return
    }

    try {
      const response = await fetch("/api/alert/send-sos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          location: { lat, lng },
          userId: user._id
        })
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        console.error("Error sending alert:", result?.error || "Request failed")
        setSosStatus(result?.error || "SOS failed")
        return
      }

      if (!result?.success) {
        const firstFailure = Array.isArray(result?.failedDeliveries) && result.failedDeliveries.length > 0
          ? result.failedDeliveries[0]
          : null
        const failureReason = firstFailure?.reason ? ` (${firstFailure.reason})` : ""
        setSosStatus((result?.error || "Some messages failed") + failureReason)
        console.error("Twilio delivery failures:", result?.failedDeliveries || [])
        return
      }

      console.log("Alert sent to backend", result)
      setSosStatus(`SOS sent successfully (${result?.sentCount || 0})`)
    } catch (error) {
      console.error("Error sending alert:", error)
      setSosStatus("Network error while sending SOS")
    }
  }

  useEffect(() => {
    if (user) {
      setIsListening(true)
    }
  }, [user])

  useEffect(() => {
    if (!isListening || !user) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      console.error("Speech Recognition API not supported in this browser.")
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = "en-US"

    recognition.onresult = (event) => {
      let currentTranscript = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript
      }

      const lowerTranscript = currentTranscript.toLowerCase()
      setTranscript(lowerTranscript)

      const keywords = Array.isArray(user.keywords)
        ? user.keywords.map((keyword) => String(keyword).toLowerCase().trim()).filter(Boolean)
        : []

      const matched = keywords.find((keyword) => lowerTranscript.includes(keyword))
      if (matched) {
        const now = Date.now()
        if (now - lastTriggerAtRef.current < 15000) {
          return
        }

        lastTriggerAtRef.current = now
        setKeywordAlert(`🚨 Keyword detected: "${matched}"`)
        triggerEmergency()
      }
    }

    recognition.onend = () => {
      // Restart automatically if it stops
      try {
        recognition.start()
      } catch (error) {
        console.error("Failed to restart recognition:", error)
      }
    }

    try {
      recognition.start()
    } catch (error) {
      console.error("Failed to start speech recognition:", error)
    }

    return () => {
      recognition.onend = null // Prevent restarting when component unmounts
      recognition.stop()
    }
  }, [isListening, user])

  return (
    <div>
      {!user ?
        <Register setUser={setUser} />
        :
        <>
          <div style={{ textAlign: "center", padding: "10px", backgroundColor: "#ffe6e6" }}>
            {isListening ? (
              <p style={{ color: "red", fontWeight: "bold", margin: 0 }}>
                SecureHer Active — Listening for your keywords...
              </p>
            ) : (
              <button
                onClick={() => setIsListening(true)}
                style={{ padding: "10px 20px", fontSize: "16px", cursor: "pointer", backgroundColor: "#ff4d4d", color: "white", border: "none", borderRadius: "5px" }}
              >
                Start Listener
              </button>
            )}

            {isListening && (
              <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#555" }}>
                🎙️ Hearing: <em>{transcript || "..."}</em>
              </p>
            )}

            {keywordAlert && (
              <p style={{ margin: "6px 0 0", fontSize: "14px", color: "darkred", fontWeight: "bold", backgroundColor: "#ffcccc", padding: "6px", borderRadius: "4px" }}>
                {keywordAlert}
              </p>
            )}

            {sosStatus && (
              <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#333" }}>
                {sosStatus}
              </p>
            )}
          </div>

          <Dashboard />
        </>
      }
    </div>
  )
}

export default App