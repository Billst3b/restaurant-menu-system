// =============================================================================
// app/(admin)/admin/ratings/page.tsx
// Painel de avaliações — leaderboard + detalhes por garçom
// =============================================================================

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export default async function AdminRatingsPage() {
  await requireAdmin();

  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) return null;

  // Todos os garçoms com estatísticas de rating
  const waiters = await prisma.waiter.findMany({
    where: { restaurantId: restaurant.id },
    include: {
      ratings: {
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { table: { select: { number: true } } } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const waitersWithStats = waiters
    .map((w) => {
      const n = w.ratings.length;
      const avg = n > 0 ? w.ratings.reduce((s, r) => s + r.overall, 0) / n : 0;
      const cats = {
        speed:     n > 0 ? w.ratings.reduce((s, r) => s + (r.speed ?? 0), 0) / n : 0,
        kindness:  n > 0 ? w.ratings.reduce((s, r) => s + (r.kindness ?? 0), 0) / n : 0,
        accuracy:  n > 0 ? w.ratings.reduce((s, r) => s + (r.accuracy ?? 0), 0) / n : 0,
        knowledge: n > 0 ? w.ratings.reduce((s, r) => s + (r.knowledge ?? 0), 0) / n : 0,
      };
      // Top tags
      const posCount: Record<string, number> = {};
      const negCount: Record<string, number> = {};
      w.ratings.forEach((r) => {
        r.positiveTags.forEach((t) => (posCount[t] = (posCount[t] ?? 0) + 1));
        r.negativeTags.forEach((t) => (negCount[t] = (negCount[t] ?? 0) + 1));
      });
      const topPos = Object.entries(posCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const topNeg = Object.entries(negCount).sort((a, b) => b[1] - a[1]).slice(0, 3);

      return { ...w, avg, count: n, cats, topPos, topNeg };
    })
    .sort((a, b) => b.avg - a.avg); // ordenar por rating desc

  const RANK_EMOJI = ["1º", "2º", "3º"];

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg">
      <h1 className="font-serif text-2xl text-gray-800 mb-6">Avaliações dos Garçoms</h1>

      {/* Leaderboard */}
      <section className="mb-8">
        <h2 className="text-xs uppercase tracking-widest text-gray-600 mb-3">
          Classificação
        </h2>
        <div className="flex flex-col gap-3">
          {waitersWithStats.map((w, i) => (
            <div
              key={w.id}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex items-center gap-4"
            >
              <span className="font-serif text-2xl w-8 text-center text-gray-800">
                {i < 3 ? RANK_EMOJI[i] : <span className="text-gray-600 text-sm">{i + 1}</span>}
              </span>
              <div className="w-10 h-10 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center text-xl flex-shrink-0">
                {w.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={w.avatarUrl} alt={w.name} className="w-full h-full object-cover rounded-full" />
                ) : (
                  ""
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-gray-800">{w.name}</p>
                <p className="text-[10px] text-gray-600">{w.count} avaliações</p>
                {w.topPos.length > 0 && (
                  <p className="text-[10px] text-green-600 mt-0.5">
                    {w.topPos.map((t) => t[0]).join(" · ")}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-blue-500">
                  {w.avg ? w.avg.toFixed(1) : "—"}
                </p>
                <p className="text-xs mt-0.5 text-gray-600">
                  {"⭐".repeat(Math.round(w.avg))}{"☆".repeat(5 - Math.round(w.avg))}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Detalhes por garçom */}
      <section>
        <h2 className="text-xs uppercase tracking-widest text-gray-600 mb-3">
          Detalhes
        </h2>
        <div className="flex flex-col gap-6">
          {waitersWithStats.map((w) => (
            <div
              key={w.id}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-lg text-gray-800">{w.name}</h3>
                <p className="text-2xl font-bold text-blue-500">
                  {w.avg ? w.avg.toFixed(1) : "—"} ⭐
                </p>
              </div>

              {/* Barras por categoria */}
              {w.count > 0 && (
                <div className="space-y-2 mb-4">
                  {(
                    [
                      { key: "speed", label: "Rapidez" },
                      { key: "kindness", label: "Simpatia" },
                      { key: "accuracy", label: "Precisão" },
                      { key: "knowledge", label: "Conhecimento" },
                    ] as const
                  ).map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-3">
                      <span className="text-xs text-gray-600 w-28 flex-shrink-0">{label}</span>
                      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full"
                          style={{ width: `${(w.cats[key] / 5) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-blue-500 w-6 text-right">
                        {w.cats[key] ? w.cats[key].toFixed(1) : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Tags */}
              {(w.topPos.length > 0 || w.topNeg.length > 0) && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {w.topPos.map(([t, n]) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-green-100 border border-green-300 text-green-600">
                      {t} ({n}×)
                    </span>
                  ))}
                  {w.topNeg.map(([t, n]) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 border border-red-300 text-red-600">
                      {t} ({n}×)
                    </span>
                  ))}
                </div>
              )}

              {/* Avaliações recentes */}
              {w.ratings.slice(0, 3).map((r) => (
                <div key={r.id} className="bg-gray-100 rounded-xl p-3 mb-2">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-semibold text-gray-700">
                      Mesa {r.order.table.number}
                    </p>
                    <p className="text-xs text-gray-600">
                      {"⭐".repeat(r.overall)}{"☆".repeat(5 - r.overall)}
                    </p>
                  </div>
                  {r.comment && (
                    <p className="text-[11px] text-gray-600 italic mt-1">"{r.comment}"</p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}