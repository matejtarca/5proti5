import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import prisma from "@/services/prisma";
import {
  addAnswer,
  addRound,
  addTeam,
  adjustTeamScore,
  deleteAnswer,
  deleteGame,
  deleteRound,
  deleteTeam,
  moveAnswer,
  moveRound,
  renameGame,
  resetScores,
  sortAnswersByPoints,
  updateAnswer,
  updateRound,
  updateTeam,
} from "@/server/actions/admin";
import { MAX_ANSWERS, TEAMS_PER_GAME } from "@/server/adminConstants";
import ConfirmButton from "../../ConfirmButton";
import { btn, btnDanger, btnIcon, btnPrimary, card, input } from "../../ui";

const MODIFIERS = [1, 2, 3];
const SCORE_STEPS = [-10, -5, -1, 1, 5, 10];

export default async function GameAdminPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  await connection();
  const { gameId } = await params;

  const game = await prisma.game.findUnique({
    where: { id: Number(gameId) },
    include: {
      teams: { orderBy: { id: "asc" } },
      rounds: {
        orderBy: { index: "asc" },
        include: { answers: { orderBy: { index: "asc" } } },
      },
    },
  });

  if (!game) notFound();

  const title = game.name || `Game #${game.id}`;
  const canStart = game.rounds.length > 0 && game.teams.length >= TEAMS_PER_GAME;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-800">
          ← All games
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <form
            key={game.name}
            action={renameGame.bind(null, game.id)}
            className="flex items-center gap-2"
          >
            <input
              name="name"
              defaultValue={game.name}
              placeholder={`Game #${game.id}`}
              className={`${input} text-lg font-semibold`}
              aria-label="Game name"
            />
            <button type="submit" className={btn}>
              Rename
            </button>
          </form>
          <form className="flex gap-2" action={deleteGame.bind(null, game.id)}>
            {canStart ? (
              <Link href={`/game/${game.id}`} target="_blank" className={btnPrimary}>
                ▶ Start game
              </Link>
            ) : (
              <span
                className={`${btnPrimary} pointer-events-none opacity-50`}
                title={`Needs at least one round and ${TEAMS_PER_GAME} teams`}
              >
                ▶ Start game
              </span>
            )}
            <ConfirmButton
              className={btnDanger}
              message={`Delete "${title}" with all its rounds, answers and teams?`}
            >
              Delete game
            </ConfirmButton>
          </form>
        </div>
      </div>

      <TeamsSection game={game} />

      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Rounds</h2>
          <span className="text-sm text-slate-500">
            Answers are revealed on the game screen with keys 1–{MAX_ANSWERS}.
          </span>
        </div>
        {game.rounds.length === 0 && (
          <p className="text-sm text-slate-500">No rounds yet. Add the first question below.</p>
        )}
        {game.rounds.map((round, i) => (
          <RoundCard
            key={round.id}
            gameId={game.id}
            round={round}
            isFirst={i === 0}
            isLast={i === game.rounds.length - 1}
          />
        ))}
        <NewRoundForm gameId={game.id} />
      </section>
    </div>
  );
}

type GameWithTeams = {
  id: number;
  teams: { id: number; name: string; score: number }[];
};

function TeamsSection({ game }: { game: GameWithTeams }) {
  return (
    <section className={card}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Teams &amp; score</h2>
        {game.teams.length > 0 && (
          <form action={resetScores.bind(null, game.id)}>
            <ConfirmButton className={btn} message="Reset all team scores to 0?">
              Reset scores
            </ConfirmButton>
          </form>
        )}
      </div>

      {game.teams.length < TEAMS_PER_GAME && (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          A game is played by {TEAMS_PER_GAME} teams. Add{" "}
          {TEAMS_PER_GAME - game.teams.length} more to start it.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {game.teams.map((team, i) => (
          <form
            key={`${team.id}-${team.name}-${team.score}`}
            action={updateTeam.bind(null, team.id)}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="w-16 text-sm text-slate-500">
              {i < TEAMS_PER_GAME ? (i === 0 ? "Left" : "Right") : "Hidden"}
            </span>
            <input
              name="name"
              required
              defaultValue={team.name}
              className={`${input} w-48`}
              aria-label="Team name"
            />
            <input
              name="score"
              type="number"
              defaultValue={team.score}
              className={`${input} w-24 text-right tabular-nums`}
              aria-label="Score"
            />
            <button type="submit" className={btn}>
              Save
            </button>
            <div className="flex gap-1">
              {SCORE_STEPS.map((step) => (
                <button
                  key={step}
                  type="submit"
                  formNoValidate
                  formAction={adjustTeamScore.bind(null, team.id, step)}
                  className={btnIcon}
                >
                  {step > 0 ? `+${step}` : step}
                </button>
              ))}
            </div>
            <ConfirmButton
              className={btnDanger}
              formAction={deleteTeam.bind(null, team.id)}
              message={`Delete team "${team.name}"?`}
            >
              Delete
            </ConfirmButton>
          </form>
        ))}
      </div>

      {game.teams.length < TEAMS_PER_GAME && (
        <form
          action={addTeam.bind(null, game.id)}
          className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4"
        >
          <input name="name" required placeholder="New team name" className={`${input} w-48`} />
          <button type="submit" className={btn}>
            Add team
          </button>
        </form>
      )}
    </section>
  );
}

type RoundWithAnswers = {
  id: number;
  index: number;
  question: string;
  modifier: number | null;
  answers: { id: number; index: number; answer: string; points: number }[];
};

function RoundCard({
  gameId,
  round,
  isFirst,
  isLast,
}: {
  gameId: number;
  round: RoundWithAnswers;
  isFirst: boolean;
  isLast: boolean;
}) {
  const modifier = round.modifier ?? 1;
  const total = round.answers.reduce((sum, a) => sum + a.points, 0);
  const full = round.answers.length >= MAX_ANSWERS;

  return (
    <div className={card}>
      <form
        key={`${round.question}-${modifier}`}
        action={updateRound.bind(null, round.id)}
        className="flex flex-wrap items-center gap-2"
      >
        <span className="w-16 text-sm font-semibold text-orange-600">
          Round {round.index}
        </span>
        <input
          name="question"
          required
          defaultValue={round.question}
          className={`${input} min-w-64 flex-1`}
          aria-label="Question"
        />
        <select
          name="modifier"
          defaultValue={modifier}
          className={input}
          aria-label="Points multiplier"
        >
          {MODIFIERS.map((m) => (
            <option key={m} value={m}>
              ×{m}
            </option>
          ))}
        </select>
        <button type="submit" className={btn}>
          Save
        </button>
        <button
          type="submit"
          formNoValidate
          formAction={moveRound.bind(null, round.id, -1)}
          disabled={isFirst}
          className={btnIcon}
          title="Move up"
        >
          ↑
        </button>
        <button
          type="submit"
          formNoValidate
          formAction={moveRound.bind(null, round.id, 1)}
          disabled={isLast}
          className={btnIcon}
          title="Move down"
        >
          ↓
        </button>
        {round.answers.length > 0 && (
          <Link
            href={`/game/${gameId}/round/${round.id}`}
            target="_blank"
            className={btn}
            title="Open the game screen at this round"
          >
            ▶ Play
          </Link>
        )}
        <ConfirmButton
          className={btnDanger}
          formAction={deleteRound.bind(null, round.id)}
          message={`Delete round ${round.index} and its answers?`}
        >
          Delete
        </ConfirmButton>
      </form>

      <div className="mt-4 flex flex-col gap-2 pl-0 sm:pl-[4.5rem]">
        {round.answers.length === 0 && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            This round has no answers yet.
          </p>
        )}
        {round.answers.map((answer, i) => (
          <form
            key={`${answer.id}-${answer.answer}-${answer.points}`}
            action={updateAnswer.bind(null, answer.id)}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="w-6 text-right text-sm tabular-nums text-slate-500">
              {answer.index}.
            </span>
            <input
              name="answer"
              required
              defaultValue={answer.answer}
              className={`${input} min-w-48 flex-1`}
              aria-label="Answer"
            />
            <input
              name="points"
              type="number"
              min={0}
              defaultValue={answer.points}
              className={`${input} w-20 text-right tabular-nums`}
              aria-label="Points"
            />
            <button type="submit" className={btn}>
              Save
            </button>
            <button
              type="submit"
              formNoValidate
              formAction={moveAnswer.bind(null, answer.id, -1)}
              disabled={i === 0}
              className={btnIcon}
              title="Move up"
            >
              ↑
            </button>
            <button
              type="submit"
              formNoValidate
              formAction={moveAnswer.bind(null, answer.id, 1)}
              disabled={i === round.answers.length - 1}
              className={btnIcon}
              title="Move down"
            >
              ↓
            </button>
            <button
              type="submit"
              formNoValidate
              formAction={deleteAnswer.bind(null, answer.id)}
              className={btnDanger}
              title="Delete answer"
            >
              ✕
            </button>
          </form>
        ))}

        {!full && (
          <form
            action={addAnswer.bind(null, round.id)}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="w-6 text-right text-sm tabular-nums text-slate-400">
              {round.answers.length + 1}.
            </span>
            <input
              name="answer"
              required
              placeholder="New answer"
              className={`${input} min-w-48 flex-1`}
            />
            <input
              name="points"
              type="number"
              min={0}
              placeholder="Pts"
              className={`${input} w-20 text-right tabular-nums`}
            />
            <button type="submit" className={btnPrimary}>
              Add answer
            </button>
          </form>
        )}

        <div className="flex items-center justify-between pt-1 text-sm text-slate-500">
          <span>
            {round.answers.length}/{MAX_ANSWERS} answers · {total} points total
            {modifier > 1 && ` · worth up to ${total * modifier} with ×${modifier}`}
          </span>
          {round.answers.length > 1 && (
            <form action={sortAnswersByPoints.bind(null, round.id)}>
              <button type="submit" className="text-orange-600 hover:underline">
                Sort by points
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function NewRoundForm({ gameId }: { gameId: number }) {
  return (
    <form
      action={addRound.bind(null, gameId)}
      className={`${card} flex flex-col gap-3 border-dashed`}
    >
      <h3 className="font-semibold">New round</h3>
      <div className="flex flex-wrap gap-2">
        <input
          name="question"
          required
          placeholder="Question, e.g. Name something you bring to the beach"
          className={`${input} min-w-64 flex-1`}
        />
        <select name="modifier" defaultValue={1} className={input} aria-label="Points multiplier">
          {MODIFIERS.map((m) => (
            <option key={m} value={m}>
              ×{m}
            </option>
          ))}
        </select>
      </div>
      <label className="flex flex-col gap-1 text-sm text-slate-600">
        Answers (optional, one per line as &quot;answer | points&quot;, max {MAX_ANSWERS})
        <textarea
          name="answers"
          rows={5}
          placeholder={"Towel | 38\nSunscreen | 25\nBall | 12"}
          className={`${input} font-mono`}
        />
      </label>
      <div>
        <button type="submit" className={btnPrimary}>
          Add round
        </button>
      </div>
    </form>
  );
}
