"use server";

import prisma from "@/services/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { MAX_ANSWERS, TEAMS_PER_GAME } from "@/server/adminConstants";

// NOTE: these actions have no authentication. The app is meant to run locally
// for the person hosting the show; don't expose it publicly without adding auth.

function text(formData: FormData, key: string, required = true): string {
  const value = formData.get(key);
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (required && !trimmed) {
    throw new Error(`Field "${key}" is required`);
  }
  return trimmed;
}

function int(formData: FormData, key: string, fallback: number): number {
  const value = formData.get(key);
  if (typeof value !== "string" || value.trim() === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Field "${key}" must be a whole number`);
  }
  return parsed;
}

function refresh() {
  // Admin pages and the game screens all read the same data.
  revalidatePath("/", "layout");
}

/**
 * Rewrites `index` to 1..n in the given order. Rows are first moved to
 * negative indexes so the @@unique([parentId, index]) constraint never clashes.
 */
async function reindexRounds(orderedIds: number[]) {
  await prisma.$transaction([
    ...orderedIds.map((id, i) =>
      prisma.round.update({ where: { id }, data: { index: -(i + 1) } }),
    ),
    ...orderedIds.map((id, i) =>
      prisma.round.update({ where: { id }, data: { index: i + 1 } }),
    ),
  ]);
}

async function reindexAnswers(orderedIds: number[]) {
  await prisma.$transaction([
    ...orderedIds.map((id, i) =>
      prisma.answer.update({ where: { id }, data: { index: -(i + 1) } }),
    ),
    ...orderedIds.map((id, i) =>
      prisma.answer.update({ where: { id }, data: { index: i + 1 } }),
    ),
  ]);
}

function moveInList(ids: number[], id: number, direction: -1 | 1) {
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= ids.length) return null;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Parses "answer | 32", "answer;32", "answer 32" … into answer + points. */
function parseAnswerLines(raw: string) {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(.*?)[\s|;,:\t-]+(\d+)$/);
      if (match && match[1].trim()) {
        return { answer: match[1].trim(), points: Number(match[2]) };
      }
      return { answer: line, points: 0 };
    });
}

// ---------- Games ----------

export async function createGame(formData: FormData) {
  const name = text(formData, "name", false);
  const team1 = text(formData, "team1", false) || "Tím 1";
  const team2 = text(formData, "team2", false) || "Tím 2";

  const game = await prisma.game.create({
    data: {
      name,
      teams: { create: [{ name: team1 }, { name: team2 }] },
    },
  });

  refresh();
  redirect(`/admin/games/${game.id}`);
}

export async function renameGame(gameId: number, formData: FormData) {
  await prisma.game.update({
    where: { id: gameId },
    data: { name: text(formData, "name", false) },
  });
  refresh();
}

export async function deleteGame(gameId: number) {
  await prisma.$transaction([
    prisma.answer.deleteMany({ where: { round: { gameId } } }),
    prisma.round.deleteMany({ where: { gameId } }),
    prisma.team.deleteMany({ where: { gameId } }),
    prisma.game.delete({ where: { id: gameId } }),
  ]);
  refresh();
  redirect("/admin");
}

// ---------- Teams ----------

export async function addTeam(gameId: number, formData: FormData) {
  const count = await prisma.team.count({ where: { gameId } });
  if (count >= TEAMS_PER_GAME) {
    throw new Error(`A game can have at most ${TEAMS_PER_GAME} teams`);
  }
  await prisma.team.create({
    data: { gameId, name: text(formData, "name") },
  });
  refresh();
}

export async function updateTeam(teamId: number, formData: FormData) {
  await prisma.team.update({
    where: { id: teamId },
    data: {
      name: text(formData, "name"),
      score: int(formData, "score", 0),
    },
  });
  refresh();
}

export async function adjustTeamScore(teamId: number, delta: number) {
  await prisma.team.update({
    where: { id: teamId },
    data: { score: { increment: delta } },
  });
  refresh();
}

export async function resetScores(gameId: number) {
  await prisma.team.updateMany({ where: { gameId }, data: { score: 0 } });
  refresh();
}

export async function deleteTeam(teamId: number) {
  await prisma.team.delete({ where: { id: teamId } });
  refresh();
}

// ---------- Rounds ----------

export async function addRound(gameId: number, formData: FormData) {
  const question = text(formData, "question");
  const modifier = int(formData, "modifier", 1);
  const answers = parseAnswerLines(text(formData, "answers", false));

  if (answers.length > MAX_ANSWERS) {
    throw new Error(`A round can have at most ${MAX_ANSWERS} answers`);
  }

  const last = await prisma.round.findFirst({
    where: { gameId },
    orderBy: { index: "desc" },
  });

  await prisma.round.create({
    data: {
      gameId,
      question,
      modifier,
      index: (last?.index ?? 0) + 1,
      answers: {
        create: answers.map((a, i) => ({ ...a, index: i + 1 })),
      },
    },
  });
  refresh();
}

export async function updateRound(roundId: number, formData: FormData) {
  await prisma.round.update({
    where: { id: roundId },
    data: {
      question: text(formData, "question"),
      modifier: int(formData, "modifier", 1),
    },
  });
  refresh();
}

export async function moveRound(roundId: number, direction: -1 | 1) {
  const round = await prisma.round.findUniqueOrThrow({ where: { id: roundId } });
  const siblings = await prisma.round.findMany({
    where: { gameId: round.gameId },
    orderBy: { index: "asc" },
    select: { id: true },
  });
  const order = moveInList(
    siblings.map((r) => r.id),
    roundId,
    direction,
  );
  if (order) await reindexRounds(order);
  refresh();
}

export async function deleteRound(roundId: number) {
  const round = await prisma.round.findUniqueOrThrow({ where: { id: roundId } });
  await prisma.$transaction([
    prisma.answer.deleteMany({ where: { roundId } }),
    prisma.round.delete({ where: { id: roundId } }),
  ]);
  const remaining = await prisma.round.findMany({
    where: { gameId: round.gameId },
    orderBy: { index: "asc" },
    select: { id: true },
  });
  await reindexRounds(remaining.map((r) => r.id));
  refresh();
}

// ---------- Answers ----------

export async function addAnswer(roundId: number, formData: FormData) {
  const count = await prisma.answer.count({ where: { roundId } });
  if (count >= MAX_ANSWERS) {
    throw new Error(`A round can have at most ${MAX_ANSWERS} answers`);
  }
  const last = await prisma.answer.findFirst({
    where: { roundId },
    orderBy: { index: "desc" },
  });
  await prisma.answer.create({
    data: {
      roundId,
      answer: text(formData, "answer"),
      points: int(formData, "points", 0),
      index: (last?.index ?? 0) + 1,
    },
  });
  refresh();
}

export async function updateAnswer(answerId: number, formData: FormData) {
  await prisma.answer.update({
    where: { id: answerId },
    data: {
      answer: text(formData, "answer"),
      points: int(formData, "points", 0),
    },
  });
  refresh();
}

export async function moveAnswer(answerId: number, direction: -1 | 1) {
  const answer = await prisma.answer.findUniqueOrThrow({
    where: { id: answerId },
  });
  const siblings = await prisma.answer.findMany({
    where: { roundId: answer.roundId },
    orderBy: { index: "asc" },
    select: { id: true },
  });
  const order = moveInList(
    siblings.map((a) => a.id),
    answerId,
    direction,
  );
  if (order) await reindexAnswers(order);
  refresh();
}

export async function sortAnswersByPoints(roundId: number) {
  const answers = await prisma.answer.findMany({
    where: { roundId },
    orderBy: [{ points: "desc" }, { index: "asc" }],
    select: { id: true },
  });
  await reindexAnswers(answers.map((a) => a.id));
  refresh();
}

export async function deleteAnswer(answerId: number) {
  const answer = await prisma.answer.findUniqueOrThrow({
    where: { id: answerId },
  });
  await prisma.answer.delete({ where: { id: answerId } });
  const remaining = await prisma.answer.findMany({
    where: { roundId: answer.roundId },
    orderBy: { index: "asc" },
    select: { id: true },
  });
  await reindexAnswers(remaining.map((a) => a.id));
  refresh();
}
