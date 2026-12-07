import prisma from "@/services/prisma";
import { notFound, redirect } from "next/navigation";

export default async function Page({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const game = await prisma.game.findUnique({
    where: {
      id: Number(gameId),
    },
    include: {
      rounds: { orderBy: { index: "asc" }, take: 1 },
    },
  });

  if (!game) {
    notFound();
  }

  const firstRoundId = game.rounds[0]?.id;

  if (!firstRoundId) {
    notFound();
  }

  redirect(`/game/${gameId}/round/${firstRoundId}`);
}
