"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

function respostaRick(texto: string) {
  const t = texto.toLowerCase();

  if (t.includes("oi") || t.includes("olá")) return "Fala Gustavo. Sistema online.";
  if (t.includes("tudo bem")) return "Tudo sob controle. E você?";
  if (t.includes("quem é você")) return "Eu sou Rick IA. Seu assistente pessoal.";
  if (t.includes("jarvis")) return "Ainda não sou o Jarvis completo, mas estou evoluindo rápido.";
  if (t.includes("programação")) return "Você já saiu do zero e construiu algo real.";
  if (t.includes("voz")) return "Agora eu consigo te ouvir e responder com voz.";
  if (t.includes("rick")) return "Estou aqui.";

  return "Entendi. Continue falando.";
}

type OrbitMarker = {
  id: number;
  angle: number;
  radius: number;
  width: number;
  height: number;
  opacity: number;
  delay: number;
};

export default function Home() {
  const [ouvindo, setOuvindo] = useState(false);
  const [falando, setFalando] = useState(false);
  const [modoContinuo, setModoContinuo] = useState(false);
  const [ultimoTexto, setUltimoTexto] = useState("Toque no microfone");
  const [textoParcial, setTextoParcial] = useState("");
  const [markers, setMarkers] = useState<OrbitMarker[]>([]);

  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const textoFinalRef = useRef("");
  const modoContinuoRef = useRef(false);
  const falandoRef = useRef(false);
  const reiniciandoRef = useRef(false);

  useEffect(() => {
    const lista: OrbitMarker[] = Array.from({ length: 56 }).map((_, i) => ({
      id: i,
      angle: (360 / 56) * i,
      radius: 120 + (i % 4) * 14,
      width: i % 6 === 0 ? 16 : i % 3 === 0 ? 10 : 6,
      height: i % 6 === 0 ? 3 : 2,
      opacity: 0.35 + Math.random() * 0.55,
      delay: Math.random() * 2,
    }));

    setMarkers(lista);
  }, []);

  useEffect(() => {
    modoContinuoRef.current = modoContinuo;
  }, [modoContinuo]);

  useEffect(() => {
    falandoRef.current = falando;
  }, [falando]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setOuvindo(true);
      reiniciandoRef.current = false;
      if (!falandoRef.current) {
        setUltimoTexto("Estou ouvindo...");
      }
    };

    recognition.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const trecho = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalText += trecho + " ";
        } else {
          interimText += trecho;
        }
      }

      if (finalText.trim()) {
        textoFinalRef.current = `${textoFinalRef.current} ${finalText}`.trim();
      }

      const textoAtual = `${textoFinalRef.current} ${interimText}`.trim();
      setTextoParcial(textoAtual);

      if (textoAtual) {
        setUltimoTexto(textoAtual);
      }

      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }

      silenceTimerRef.current = setTimeout(() => {
        const textoCompleto = `${textoFinalRef.current} ${interimText}`.trim();

        if (textoCompleto && !falandoRef.current) {
          processarMensagem(textoCompleto);
        }
      }, 1800);
    };

    recognition.onerror = () => {
      setOuvindo(false);
      if (!falandoRef.current) {
        setUltimoTexto("Erro no microfone");
      }
    };

    recognition.onend = () => {
      setOuvindo(false);

      if (modoContinuoRef.current && !falandoRef.current && !reiniciandoRef.current) {
        reiniciandoRef.current = true;

        setTimeout(() => {
          try {
            recognition.start();
          } catch {}
        }, 500);
      } else if (!falandoRef.current && !modoContinuoRef.current) {
        setUltimoTexto("Microfone desligado");
      }
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {}
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, []);

  function falarTexto(texto: string) {
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = "pt-BR";
    fala.rate = 1;
    fala.pitch = 1;

    fala.onstart = () => {
      setFalando(true);
      setUltimoTexto(`Rick: ${texto}`);

      try {
        recognitionRef.current?.stop();
      } catch {}
    };

    fala.onend = () => {
      setFalando(false);

      if (modoContinuoRef.current) {
        setUltimoTexto("Estou ouvindo...");
        setTimeout(() => {
          try {
            recognitionRef.current?.start();
          } catch {}
        }, 350);
      } else {
        setUltimoTexto("Toque no microfone");
      }
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(fala);
  }

  function processarMensagem(texto: string) {
    if (!texto.trim()) return;

    textoFinalRef.current = "";
    setTextoParcial("");
    setUltimoTexto(`Você disse: ${texto}`);

    const resposta = respostaRick(texto);

    setTimeout(() => {
      falarTexto(resposta);
    }, 250);
  }

  function ligarModoContinuo() {
    if (!recognitionRef.current) {
      alert("Seu navegador não suporta reconhecimento de voz.");
      return;
    }

    setModoContinuo(true);
    textoFinalRef.current = "";
    setTextoParcial("");
    window.speechSynthesis.cancel();

    try {
      recognitionRef.current.start();
    } catch {}
  }

  function desligarModoContinuo() {
    setModoContinuo(false);
    setOuvindo(false);
    setFalando(false);
    textoFinalRef.current = "";
    setTextoParcial("");
    window.speechSynthesis.cancel();

    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }

    try {
      recognitionRef.current?.stop();
    } catch {}

    setUltimoTexto("Microfone desligado");
  }

  const tema = ouvindo
    ? {
        glow: "#67e8f9",
        glowSoft: "rgba(103,232,249,0.16)",
        glowMid: "rgba(34,211,238,0.35)",
        line: "rgba(103,232,249,0.7)",
        text: "text-cyan-200",
        buttonBorder: "border-cyan-300/30",
        buttonHover: "hover:border-cyan-200/60 hover:bg-cyan-300/10",
      }
    : falando
    ? {
        glow: "#c084fc",
        glowSoft: "rgba(192,132,252,0.16)",
        glowMid: "rgba(168,85,247,0.35)",
        line: "rgba(216,180,254,0.72)",
        text: "text-fuchsia-200",
        buttonBorder: "border-fuchsia-300/30",
        buttonHover: "hover:border-fuchsia-200/60 hover:bg-fuchsia-300/10",
      }
    : {
        glow: "#7dd3fc",
        glowSoft: "rgba(125,211,252,0.10)",
        glowMid: "rgba(56,189,248,0.22)",
        line: "rgba(125,211,252,0.45)",
        text: "text-sky-200",
        buttonBorder: "border-white/10",
        buttonHover: "hover:border-white/20 hover:bg-white/10",
      };

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      <style jsx global>{`
        @keyframes spinClockwise {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes spinCounter {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }

        @keyframes pulseCore {
          0% {
            transform: scale(0.96);
            opacity: 0.85;
          }
          50% {
            transform: scale(1.05);
            opacity: 1;
          }
          100% {
            transform: scale(0.96);
            opacity: 0.85;
          }
        }

        @keyframes pulseRing {
          0% {
            transform: scale(0.97);
            opacity: 0.25;
          }
          50% {
            transform: scale(1.03);
            opacity: 0.75;
          }
          100% {
            transform: scale(0.97);
            opacity: 0.25;
          }
        }

        @keyframes markerBlink {
          0%, 100% {
            opacity: 0.2;
          }
          50% {
            opacity: 1;
          }
        }

        @keyframes barPulse {
          0% {
            transform: scaleY(0.35);
            opacity: 0.35;
          }
          50% {
            transform: scaleY(1);
            opacity: 1;
          }
          100% {
            transform: scaleY(0.35);
            opacity: 0.35;
          }
        }

        @keyframes starMove {
          0% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(8px);
          }
          100% {
            transform: translateY(0px);
          }
        }
      `}</style>

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.18),transparent_22%),radial-gradient(circle_at_center,rgba(124,58,237,0.10),transparent_42%),radial-gradient(circle_at_center,rgba(255,255,255,0.03),transparent_62%)]" />

      <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:72px_72px]" />

      <div className="absolute inset-0 overflow-hidden">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white/40"
            style={{
              width: `${i % 3 === 0 ? 2 : 1}px`,
              height: `${i % 3 === 0 ? 2 : 1}px`,
              left: `${(i * 17) % 100}%`,
              top: `${(i * 19) % 100}%`,
              animation: `starMove ${5 + (i % 5)}s ease-in-out ${i * 0.2}s infinite`,
              opacity: 0.2 + (i % 5) * 0.08,
            }}
          />
        ))}
      </div>

      <div className="relative flex min-h-screen flex-col items-center justify-center px-6">
        <div className="absolute left-6 top-6 flex items-center gap-3 rounded-full border border-white/10 bg-black/20 px-3 py-2 backdrop-blur-xl">
          <img
            src="/rick.png"
            alt="Rick"
            className="h-9 w-9 rounded-full border border-white/20 object-cover"
          />
          <div className="leading-tight">
            <p className="text-[10px] tracking-[0.35em] text-zinc-500">RICK IA</p>
            <p className={`text-[11px] ${tema.text}`}>
              {modoContinuo ? "SISTEMA ONLINE" : "EM ESPERA"}
            </p>
          </div>
        </div>

        <div className="relative flex h-[620px] w-[620px] items-center justify-center max-md:h-[420px] max-md:w-[420px]">
          <div
            className="absolute h-[460px] w-[460px] rounded-full blur-3xl max-md:h-[300px] max-md:w-[300px]"
            style={{ backgroundColor: tema.glowSoft }}
          />

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-[560px] w-[560px] rounded-full border max-md:h-[380px] max-md:w-[380px]"
              style={{
                borderColor: tema.line,
                animation: "spinClockwise 30s linear infinite",
                boxShadow: `0 0 40px ${tema.glowSoft}`,
              }}
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-[500px] w-[500px] rounded-full border border-white/10 max-md:h-[340px] max-md:w-[340px]"
              style={{ animation: "spinCounter 22s linear infinite" }}
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-[420px] w-[420px] rounded-full border max-md:h-[280px] max-md:w-[280px]"
              style={{
                borderColor: tema.line,
                animation: "spinClockwise 14s linear infinite",
              }}
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-[345px] w-[345px] rounded-full border border-white/10 max-md:h-[225px] max-md:w-[225px]"
              style={{ animation: "spinCounter 11s linear infinite" }}
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-[260px] w-[260px] rounded-full max-md:h-[170px] max-md:w-[170px]"
              style={{
                animation: "pulseRing 2.4s ease-in-out infinite",
                boxShadow: `0 0 0 1px ${tema.line}, 0 0 35px ${tema.glowSoft}`,
              }}
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative h-[610px] w-[610px] max-md:h-[420px] max-md:w-[420px]">
              {markers.map((m) => (
                <span
                  key={m.id}
                  className="absolute left-1/2 top-1/2 rounded-full"
                  style={{
                    width: `${m.width}px`,
                    height: `${m.height}px`,
                    transform: `rotate(${m.angle}deg) translate(${m.radius}px)`,
                    transformOrigin: "0 0",
                    backgroundColor: tema.glow,
                    opacity: m.opacity,
                    boxShadow: `0 0 8px ${tema.glow}`,
                    animation: `markerBlink ${1.2 + (m.id % 6) * 0.28}s ease-in-out ${m.delay}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="absolute h-[190px] w-[190px] rounded-full border border-white/10 bg-black/25 backdrop-blur-md max-md:h-[120px] max-md:w-[120px]" />

          <div
            className="absolute h-[138px] w-[138px] rounded-full max-md:h-[88px] max-md:w-[88px]"
            style={{
              animation: "pulseCore 2s ease-in-out infinite",
              background: `radial-gradient(circle, ${tema.glow} 0%, rgba(255,255,255,0.08) 38%, transparent 78%)`,
              boxShadow: `0 0 35px ${tema.glowMid}, 0 0 90px ${tema.glowSoft}`,
            }}
          />

          <div className="absolute flex h-[84px] w-[84px] items-end justify-center gap-[3px] max-md:h-[54px] max-md:w-[54px]">
            {Array.from({ length: 11 }).map((_, i) => (
              <span
                key={i}
                className="origin-bottom rounded-full"
                style={{
                  width: "4px",
                  height: `${16 + (i % 4) * 8}px`,
                  backgroundColor: tema.glow,
                  animation: `barPulse ${0.85 + i * 0.07}s ease-in-out infinite`,
                  boxShadow: `0 0 10px ${tema.glow}`,
                  opacity: ouvindo || falando ? 1 : 0.45,
                }}
              />
            ))}
          </div>

          <div className="absolute h-[240px] w-[240px] rounded-full border border-white/5 max-md:h-[150px] max-md:w-[150px]" />
        </div>

        <div className="mt-2 min-h-[58px] px-6">
          <p className="max-w-3xl text-center text-sm text-zinc-300">
            {ultimoTexto}
          </p>

          {textoParcial && ouvindo && (
            <p className={`mt-2 text-center text-xs ${tema.text}`}>
              {textoParcial}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center gap-4">
          <button
            onClick={ligarModoContinuo}
            className={`group relative flex h-11 w-11 items-center justify-center rounded-full border bg-white/5 backdrop-blur-xl transition hover:scale-105 ${tema.buttonBorder} ${tema.buttonHover}`}
            aria-label="Ligar microfone"
            title="Ligar microfone"
          >
            <span
              className="absolute inset-0 rounded-full blur-md"
              style={{ backgroundColor: tema.glowSoft }}
            />
            <svg
              viewBox="0 0 24 24"
              className={`relative h-4 w-4 ${tema.text}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0" />
              <path d="M12 18v3" />
              <path d="M8 21h8" />
            </svg>
          </button>

          <button
            onClick={desligarModoContinuo}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] tracking-[0.22em] text-zinc-300 backdrop-blur-xl transition hover:bg-white/10"
          >
            OFF
          </button>
        </div>
      </div>
    </main>
  );
}