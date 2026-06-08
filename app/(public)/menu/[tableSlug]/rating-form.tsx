"use client";
// =============================================================================
// app/(public)/menu/[tableSlug]/rating-form.tsx
// Formulário de avaliação do garçom — mostrado após pedido entregue
// =============================================================================

import { useState } from "react";
import Image from "next/image";
import { submitRating } from "./actions";

const POS_TAGS = [
  "Muito atencioso",
  "Rápido a servir",
  "Conhece bem o menu",
  "Simpático",
  "Proactivo",
  "Boa apresentação",
  "Recomendou bem",
];
const NEG_TAGS = [
  "Demorou muito",
  "Esqueceu itens",
  "Pouco simpático",
  "Pedido errado",
  "Difícil de encontrar",
  "Não conhecia o menu",
];

const STAR_LABELS = ["", "Muito mau", "Fraco", "Aceitável", "Bom", "Excelente!"];

interface Props {
  orderId: string;
  waiter: { id: string; name: string; avatarUrl: string | null };
  sessionId: string;
  tableNumber: number;
  onDone: () => void;
}

export function RatingForm({ orderId, waiter, sessionId, tableNumber, onDone }: Props) {
  const [overall, setOverall] = useState(0);
  const [cats, setCats] = useState({ speed: 0, kindness: 0, accuracy: 0, knowledge: 0 });
  const [posTags, setPosTags] = useState<Set<string>>(new Set());
  const [negTags, setNegTags] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");

  function toggleTag(tag: string, set: "pos" | "neg") {
    const setter = set === "pos" ? setPosTags : setNegTags;
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  async function handleSubmit() {
    if (overall === 0) return;
    setStatus("submitting");

    const res = await submitRating({
      orderId,
      waiterId: waiter.id,
      sessionId,
      overall,
      speed: cats.speed || undefined,
      kindness: cats.kindness || undefined,
      accuracy: cats.accuracy || undefined,
      knowledge: cats.knowledge || undefined,
      comment: comment || undefined,
      positiveTags: [...posTags],
      negativeTags: [...negTags],
    });

    if (res.success) setStatus("done");
    else setStatus("idle");
  }

  if (status === "done") {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="text-7xl mb-6 animate-bounce"></div>
        <h2 className="font-serif text-3xl text-gray-800 mb-3">Obrigado!</h2>
        <p className="text-gray-600 text-sm leading-relaxed max-w-xs">
          A sua avaliação ajuda a melhorar o serviço e motiva a nossa equipa.
        </p>
        <div className="text-3xl mt-6 tracking-widest text-gray-800">
          {"⭐".repeat(overall)}{"☆".repeat(5 - overall)}
        </div>
        <button
          onClick={onDone}
          className="mt-8 px-6 py-3 rounded-full border border-gray-300 text-gray-800 text-sm hover:bg-gray-100"
        >
          ← Voltar ao menu
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* Top gradient */}
      <div className="h-40 bg-gradient-to-b from-gray-100 to-transparent flex flex-col items-center justify-end pb-5">
        <h1 className="font-serif text-2xl text-gray-800">Sabores do Mar</h1>
        <p className="text-xs text-gray-600 mt-1">Como foi a sua experiência?</p>
      </div>

      <div className="px-5 pb-20 max-w-lg mx-auto">
        {/* Mesa */}
        <div className="inline-flex items-center gap-2 bg-gray-100 border border-gray-300 rounded-full px-4 py-1.5 text-xs text-gray-800 mb-5">
          Mesa {tableNumber}
        </div>

        {/* Card do garçom */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 flex items-center gap-4 mb-4">
          {waiter.avatarUrl ? (
            <div className="relative w-14 h-14 rounded-full overflow-hidden flex-shrink-0">
              <Image src={waiter.avatarUrl} alt={waiter.name} fill className="object-cover" />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-full bg-gray-200 border-2 border-gray-300 flex items-center justify-center text-2xl flex-shrink-0">
              
            </div>
          )}
          <div>
            <p className="font-serif text-xl text-gray-800">{waiter.name}</p>
            <p className="text-xs text-gray-600 mt-1">Empregado de mesa</p>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] text-green-600 font-semibold">Em serviço</span>
            </div>
          </div>
        </div>

        {/* Estrelas gerais */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-4">
            Classificação geral
          </p>
          <div className="flex justify-center gap-3 mb-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setOverall(n)}
                className={`text-4xl transition-all active:scale-125 ${
                  n <= overall ? "grayscale-0" : "grayscale brightness-50"
                }`}
              >
                ⭐
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-gray-600 min-h-5">
            {STAR_LABELS[overall] || "Toque numa estrela para avaliar"}
          </p>
        </div>

        {/* Categorias */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-4">
            Avaliar por categoria
          </p>
          {(
            [
              { key: "speed", label: "Rapidez" },
              { key: "kindness", label: "Simpatia" },
              { key: "accuracy", label: "Precisão" },
              { key: "knowledge", label: "Conhecimento" },
            ] as const
          ).map(({ key, label }) => (
            <div key={key} className="flex items-center gap-3 mb-3">
              <span className="text-xs text-gray-600 w-28 flex-shrink-0">{label}</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setCats((prev) => ({ ...prev, [key]: n }))}
                    className={`text-lg transition-all ${
                      n <= cats[key] ? "grayscale-0" : "grayscale brightness-50"
                    }`}
                  >
                    ⭐
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Tags positivas */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-3">
            O que correu bem?
          </p>
          <div className="flex flex-wrap gap-2">
            {POS_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => toggleTag(tag, "pos")}
                className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                  posTags.has(tag)
                    ? "bg-green-100 border-green-300 text-green-600"
                    : "bg-gray-200 border-gray-300 text-gray-600"
                } hover:bg-gray-300`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Tags negativas */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-3">
            O que pode melhorar?
          </p>
          <div className="flex flex-wrap gap-2">
            {NEG_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => toggleTag(tag, "neg")}
                className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                  negTags.has(tag)
                    ? "bg-red-100 border-red-300 text-red-600"
                    : "bg-gray-200 border-gray-300 text-gray-600"
                } hover:bg-gray-300`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Comentário */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 mb-5">
          <p className="text-[10px] uppercase tracking-widest text-gray-600 mb-3">
            Comentário (opcional)
          </p>
          <textarea
            className="w-full bg-gray-100 border border-gray-300 rounded-xl p-3 text-sm text-gray-800 placeholder:text-gray-600 outline-none resize-none focus:border-blue-500"
            rows={3}
            placeholder="Diga-nos mais sobre a sua experiência..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>

        <button
          disabled={overall === 0 || status === "submitting"}
          onClick={handleSubmit}
          className="w-full bg-gradient-to-r from-blue-500 to-blue-400 text-white font-bold py-4 rounded-2xl text-base disabled:opacity-40 active:scale-[0.99] transition-transform hover:bg-blue-600"
        >
          {status === "submitting" ? "A guardar..." : "Enviar avaliação"}
        </button>
      </div>
    </div>
  );
}