import Link from "next/link";
import { connection } from "next/server";
import prisma from "@/services/prisma";
import { createGame, deleteGame } from "@/server/actions/admin";
import ConfirmButton from "./ConfirmButton";
import { btn, btnDanger, btnPrimary, card, input } from "./ui";

export default async function AdminPage() {
  await connection();

  const games = await prisma.game.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      teams: { orderBy: { id: "asc" } },
      _count: { select: { rounds: true } },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <section className={card}>
        <h2 className="mb-4 text-lg font-semibold">New game</h2>
        <form action={createGame} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Name
            <input name="name" placeholder="e.g. Christmas party" className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Team 1
            <input name="team1" placeholder="Tím 1" className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Team 2
            <input name="team2" placeholder="Tím 2" className={input} />
          </label>
          <button type="submit" className={btnPrimary}>
            Create game
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Games</h2>
        {games.length === 0 && (
          <p className="text-sm text-slate-500">No games yet. Create one above.</p>
        )}
        {games.map((game) => (
          <div
            key={game.id}
            className={`${card} flex flex-wrap items-center justify-between gap-4`}
          >
            <div>
              <Link
                href={`/admin/games/${game.id}`}
                className="text-base font-semibold hover:text-orange-600"
              >
                {game.name || `Game #${game.id}`}
              </Link>
              <div className="mt-1 text-sm text-slate-500">
                {game._count.rounds} rounds ·{" "}
                {game.teams.length > 0
                  ? game.teams.map((t) => `${t.name} (${t.score})`).join(" vs ")
                  : "no teams"}{" "}
                · created {game.createdAt.toLocaleDateString()}
              </div>
            </div>
            <form className="flex gap-2" action={deleteGame.bind(null, game.id)}>
              <Link href={`/admin/games/${game.id}`} className={btn}>
                Manage
              </Link>
              {game._count.rounds > 0 && (
                <Link href={`/game/${game.id}`} target="_blank" className={btnPrimary}>
                  ▶ Start
                </Link>
              )}
              <ConfirmButton
                className={btnDanger}
                message={`Delete "${game.name || `Game #${game.id}`}" with all its rounds, answers and teams?`}
              >
                Delete
              </ConfirmButton>
            </form>
          </div>
        ))}
      </section>
    </div>
  );
}
