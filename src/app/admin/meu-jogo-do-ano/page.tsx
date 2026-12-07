import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/masthead";
import { PersonalGamesManager } from "@/components/personal/personal-games-manager";
import { requireAdminPage } from "@/lib/auth";
import { listPersonalGames } from "@/lib/personal-store";

export const metadata: Metadata = { title: "Meu Jogo do Ano" };

export default async function PersonalGamesPage() {
  await requireAdminPage();
  const games = await listPersonalGames();

  return (
    <>
      <Masthead>
        <Link href="/admin" className="transition-colors duration-150 ease-out hover:text-ink">
          Painel
        </Link>
      </Masthead>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 pt-8 pb-20">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-2xl leading-6 text-yolk">{games.length} jogos escolhidos</p>
          <h1 className="text-5xl leading-none font-medium sm:text-6xl">Meu Jogo do Ano</h1>
          <p className="max-w-prose text-lg leading-7 text-ink-2">
            Nomes iguais, sem contar acento, maiúscula e pontuação, já são juntados sozinhos. Selecione dois ou mais
            pra juntar os que foram escritos diferente, ou um só pra corrigir nome, desenvolvedora e imagem.
          </p>
        </div>
        <PersonalGamesManager games={games} />
      </main>
    </>
  );
}
