
import React, { useEffect, useRef, useState, useCallback } from "react";
import { GestureRecognizer, FilesetResolver } from "@mediapipe/tasks-vision";
import { AppState, RomanticPlan } from "./types";
import { generateRomanticPlan } from "./services/geminiService";
import HeartParticles from "./components/HeartParticles";

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [recognizer, setRecognizer] = useState<GestureRecognizer | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [isBlackedOut, setIsBlackedOut] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [romanticPlan, setRomanticPlan] = useState<RomanticPlan | null>(null);
  const [loadingText, setLoadingText] = useState("Preparing a beautiful moment...");
  const [hasStarted, setHasStarted] = useState(false);
  
  const lastHandCountRef = useRef(0);
  const stateCooldownRef = useRef(false);

  /**
   * Selection logic for a "Beautiful Girl Voice" with even overtones.
   */
  const getBeautifulGirlVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    const neuralVoices = voices.filter(v => 
      v.name.includes("Neural") || 
      v.name.includes("Natural") || 
      v.name.includes("Online")
    );
    
    const aria = neuralVoices.find(v => v.name.includes("Aria") || v.name.includes("Jenny"));
    if (aria) return aria;

    const googlePremium = voices.find(v => v.name.includes("Google UK English Female") || v.name.includes("Google US English Female"));
    if (googlePremium) return googlePremium;

    const siri = voices.find(v => v.name.includes("Siri") || v.name.includes("Samantha (Enhanced)") || v.name.includes("Victoria"));
    if (siri) return siri;

    return voices.find(v => v.name.includes("Female") || v.name.includes("Zira")) || voices[0];
  };

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getBeautifulGirlVoice();
    if (voice) utterance.voice = voice;
    
    utterance.rate = 0.88; 
    utterance.pitch = 1.18; 
    utterance.volume = 1.0;
    
    window.speechSynthesis.speak(utterance);
  }, []);

  // Initialize MediaPipe
  useEffect(() => {
    if (!hasStarted) return;

    let active = true;
    const initMediaPipe = async () => {
      try {
        setLoadingText("Invoking the vision of love...");
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm"
        );
        
        const gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
        });
        
        if (active) {
          setRecognizer(gestureRecognizer);
          setIsModelLoading(false);
        }
      } catch (err) {
        console.error("MediaPipe initialization failed", err);
      }
    };

    initMediaPipe();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    return () => { active = false; };
  }, [hasStarted]);

  // Detection Loop
  useEffect(() => {
    let animationFrameId: number;

    const detect = () => {
      if (recognizer && videoRef.current && videoRef.current.readyState === 4) {
        const now = performance.now();
        try {
          const results = recognizer.recognizeForVideo(videoRef.current, now);

          if (results && results.gestures && results.gestures.length > 0) {
            const gesture = results.gestures[0][0].categoryName;
            const handCount = results.landmarks ? results.landmarks.length : 0;
            
            const isNewHandShow = handCount > 0 && lastHandCountRef.current === 0;

            if (isNewHandShow && !stateCooldownRef.current) {
              triggerCooldown();
              
              setIsBlackedOut(currentBlackout => {
                const nextBlackout = !currentBlackout;
                
                // --- TOGGLE LOGIC ---
                if (nextBlackout) {
                  // If we are entering blackout from IDLE, start the proposal journey
                  if (appState === AppState.IDLE) {
                    speak("Privyet... Hey, close your eyes for a second, mi amor.");
                  } else {
                    speak("Wait, mi amor... close your eyes.");
                  }
                } else {
                  // If we are exiting blackout
                  if (appState === AppState.IDLE) {
                    handleProposal();
                    setAppState(AppState.PROPOSED);
                  } else {
                    speak("Okay... you can open them now.");
                  }
                }
                
                return nextBlackout;
              });
            }

            // Regular gesture logic (only if NOT blacked out)
            if (!isBlackedOut && !stateCooldownRef.current) {
              if (appState === AppState.PROPOSED && gesture === "Thumb_Up") {
                triggerCooldown();
                handleAcceptance();
                setAppState(AppState.ACCEPTED);
              }
            }
            
            lastHandCountRef.current = handCount;
          } else {
            lastHandCountRef.current = 0;
          }
        } catch (e) { }
      }
      animationFrameId = requestAnimationFrame(detect);
    };

    detect();
    return () => cancelAnimationFrame(animationFrameId);
  }, [recognizer, speak, appState, isBlackedOut]);

  const triggerCooldown = () => {
    stateCooldownRef.current = true;
    setTimeout(() => {
      stateCooldownRef.current = false;
    }, 1200);
  };

  const handleProposal = async () => {
    const plan = await generateRomanticPlan();
    setRomanticPlan(plan);
    speak("Now, open them. I have planned something beautiful just for us, mi amor.");
  };

  const handleAcceptance = () => {
    speak("I am so happy. I love you so much, mi amor. Our night will be magical.");
  };

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } 
        });
        if (videoRef.current) videoRef.current.srcObject = stream;
      }
    } catch (e) { }
  };

  const handleBegin = () => {
    setHasStarted(true);
    startCamera();
    const silent = new SpeechSynthesisUtterance("");
    window.speechSynthesis.speak(silent);
  };

  return (
    <div className="relative w-screen h-screen bg-black flex items-center justify-center overflow-hidden font-poppins">
      
      {/* 0. Start Button Overlay */}
      {!hasStarted && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black">
          <button onClick={handleBegin} className="group flex flex-col items-center space-y-4">
            <div className="w-24 h-24 rounded-full border border-pink-500/50 flex items-center justify-center group-hover:scale-110 transition-all duration-500 bg-pink-500/5">
              <span className="text-pink-500 text-3xl">✨</span>
            </div>
            <span className="text-white/40 text-[10px] uppercase tracking-[0.5em]">Enter the Magic</span>
          </button>
        </div>
      )}

      {/* 1. Loading State */}
      {hasStarted && isModelLoading && (
        <div className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md">
          <div className="w-12 h-12 border border-pink-500/20 border-t-pink-500 rounded-full animate-spin mb-4"></div>
          <p className="text-white/40 text-[10px] tracking-[0.3em] uppercase">{loadingText}</p>
        </div>
      )}

      {/* 2. Global Blackout Curtain (Always takes priority) */}
      <div className={`absolute inset-0 bg-black transition-opacity duration-[800ms] pointer-events-none z-[90] ${
        isBlackedOut ? 'opacity-100' : 'opacity-0'
      }`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-white/10 text-[9px] tracking-[2em] uppercase animate-pulse select-none">
            Show hand to unveil
          </p>
        </div>
      </div>

      {/* 3. Main Application Content (Hidden when blacked out) */}
      <div className={`w-full h-full relative transition-opacity duration-1000 ${isBlackedOut ? 'opacity-0' : 'opacity-100'}`}>
        
        {/* Camera Layer (Background) */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-[2000ms] ${
            appState === AppState.IDLE ? 'grayscale-[0.3] brightness-[0.7] sepia-[0.1]' : 'opacity-0 scale-105'
          }`}
        />

        {/* Idle View */}
        {appState === AppState.IDLE && (
          <div className="absolute bottom-16 left-0 w-full flex flex-col items-center z-10 animate-in fade-in slide-in-from-bottom-6 duration-1000">
            <div className="bg-white/5 backdrop-blur-2xl px-12 py-5 rounded-full border border-white/10 shadow-2xl">
              <p className="text-white/70 text-[11px] font-light uppercase tracking-[0.3em]">
                Show hand to start <span className="text-pink-400 ml-3 animate-pulse">✨</span>
              </p>
            </div>
          </div>
        )}

        {/* Proposed View */}
        {appState === AppState.PROPOSED && (
          <div className="absolute inset-0 flex items-center justify-center p-8 z-40 animate-in fade-in zoom-in-95 duration-1000">
            <div className="max-w-xl w-full bg-white/[0.02] backdrop-blur-[40px] border border-white/10 rounded-[3rem] p-12 md:p-16 shadow-2xl text-center space-y-12">
              <div className="space-y-4">
                <h2 className="text-pink-400/60 uppercase tracking-[0.5em] text-[10px] font-bold">A Heartfelt Invitation</h2>
                <h1 className="font-playfair text-5xl md:text-6xl text-white glow-text italic">{romanticPlan?.title}</h1>
              </div>
              <p className="text-gray-400 text-lg font-light leading-relaxed italic max-w-sm mx-auto opacity-90">"{romanticPlan?.description}"</p>
              <div className="space-y-3 pt-6">
                {romanticPlan?.menu.map((item, idx) => (
                  <div key={idx} className="text-white/50 text-[13px] font-light py-1 border-b border-white/5 last:border-0">{item}</div>
                ))}
              </div>
              <div className="pt-10">
                <div className="inline-flex items-center space-x-6 bg-pink-500/5 text-pink-300 px-12 py-6 rounded-full border border-pink-500/20 shadow-xl">
                  <span className="text-3xl animate-bounce">👍</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.3em]">Thumbs up to say Yes</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Accepted View */}
        {appState === AppState.ACCEPTED && (
          <div className="absolute inset-0 flex items-center justify-center z-50 animate-in fade-in duration-[2500ms]">
            <HeartParticles />
            <div className="text-center space-y-12 relative px-4">
              <h1 className="font-playfair text-7xl md:text-[11rem] text-white glow-text italic leading-none">I Love You</h1>
              <p className="text-pink-400 tracking-[0.6em] uppercase text-[10px] font-bold animate-pulse">Mi amor, our magic begins tonight</p>
              <button 
                onClick={() => setAppState(AppState.IDLE)}
                className="text-white/20 hover:text-white/80 border border-white/5 px-12 py-5 rounded-full text-[9px] tracking-[0.4em] uppercase transition-all duration-500"
              >
                Restart the Magic
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Cinematic Frame Decors */}
      <div className="absolute inset-0 pointer-events-none z-[95] border-[40px] border-black/10">
        <div className="absolute top-0 left-0 w-16 h-16 border-l border-t border-white/10 m-8"></div>
        <div className="absolute top-0 right-0 w-16 h-16 border-r border-t border-white/10 m-8"></div>
        <div className="absolute bottom-0 left-0 w-16 h-16 border-l border-b border-white/10 m-8"></div>
        <div className="absolute bottom-0 right-0 w-16 h-16 border-r border-b border-white/10 m-8"></div>
      </div>
    </div>
  );
};

export default App;
