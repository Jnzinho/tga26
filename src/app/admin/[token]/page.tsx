import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";
import { Masthead } from "@/components/masthead";
import { ResultsBody, Section } from "@/components/results/results-body";
import { SubmitButton } from "@/components/submit-button";
import { primaryButton, secondaryButton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { categories, ceremony } from "@/lib/catalog";
import { countStatuses } from "@/lib/picks";
import { committeeAwards } from "@/lib/stats";
import { getAppState, listBallots } from "@/lib/store";
import type { Nominee } from "@/lib/types";
import { deleteBallotAction, setResultsReleasedAction, setVotingOpenAction, setWinnerAction } from "./actions";

export const metadata: Metadata = { title: "Painel do bolão" };

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

function winnerControlFor(token: string) {
  return (categoryId: string) =>
    function WinnerControl(nominee: Nominee, isWinner: boolean) {
      return (
        <form action={setWinnerAction.bind(null, token, categoryId, isWinner ? null : nominee.id)}>
          <SubmitButton
            className={`font-mono text-lg whitespace-nowrap transition-colors duration-150 ease-out hover:text-ink ${
              isWinner ? "text-ink-3" : "text-yolk"
            }`}
          >
            {isWinner ? "Desmarcar" : "Marcar vencedor"}
          </SubmitButton>
        </form>
      );
    };
}

export default async function AdminPage({ params }: PageProps<"/admin/[token]">) {
  const { token } = await params;
  requireAdmin(token);

  const [state, ballots] = await Promise.all([getAppState(), listBallots()]);
  const counts = ballots.map((ballot) => countStatuses(categories, ballot.picks));
  const voted = counts.reduce((sum, count) => sum + count.done + count.partial, 0);
  const skipped = counts.reduce((sum, count) => sum + count.skipped, 0);
  const average = ballots.length === 0 ? 0 : Math.round(voted / ballots.length);
  const decided = categories.filter((category) => state.winners[category.id]).length;
  const awardCount = committeeAwards(categories, ballots, state.winners).length;

  const stats = [
    { label: "Votantes", value: String(ballots.length) },
    { label: "Média de categorias votadas", value: `${average}/${categories.length}` },
    { label: "Categorias puladas", value: String(skipped) },
    { label: "Vencedores marcados", value: `${decided}/${categories.length}` },
  ];

  return (
    <>
      <Masthead>
        <span>Painel</span>
      </Masthead>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 pt-8 pb-20">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-2xl leading-6 text-yolk">{ceremony.label}</p>
          <h1 className="text-5xl leading-none font-medium sm:text-6xl">Painel do bolão</h1>
          <p className="max-w-prose text-lg leading-7 text-ink-2">
            Este link é a única entrada do painel. Não compartilhe.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1 border-t border-line pt-3">
              <dt className="text-ink-2">{label}</dt>
              <dd className="font-mono text-5xl leading-none tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <Section title="Controles">
          <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
            <div className="flex flex-col items-start gap-3 bg-screen p-6">
              <h3 className="text-xl font-medium">Votação {state.votingOpen ? "aberta" : "encerrada"}</h3>
              <p className="text-ink-2">
                {state.votingOpen
                  ? "O grupo vota e edita o voto. Encerre quando a transmissão começar."
                  : "Ninguém vota nem edita mais."}
              </p>
              <form action={setVotingOpenAction.bind(null, token, !state.votingOpen)} className="mt-auto">
                <SubmitButton className={secondaryButton}>
                  {state.votingOpen ? "Encerrar votação" : "Reabrir votação"}
                </SubmitButton>
              </form>
            </div>
            <div className="flex flex-col items-start gap-3 bg-screen p-6">
              <h3 className="text-xl font-medium">Marcar vencedores</h3>
              <p className="text-ink-2">
                {decided > 0
                  ? `${decided} de ${categories.length} categorias decididas. Marque quem levou enquanto assistem e veja na hora quem acertou.`
                  : "Durante a transmissão, marque quem levou cada categoria e veja na hora quem acertou."}
              </p>
              <Link href={`/admin/${token}/ao-vivo`} className={`${primaryButton} mt-auto`}>
                Abrir modo ao vivo <ChevronRightIcon className="text-sm" />
              </Link>
            </div>
            <div className="flex flex-col items-start gap-3 bg-screen p-6">
              <h3 className="text-xl font-medium">Resultado {state.resultsReleased ? "liberado" : "oculto"}</h3>
              <p className="text-ink-2">
                {state.resultsReleased
                  ? "O grupo vê o ranking, as curiosidades e quem votou em quem."
                  : "Só você vê o resultado. Liberar também encerra a votação."}
              </p>
              <form action={setResultsReleasedAction.bind(null, token, !state.resultsReleased)} className="mt-auto">
                <SubmitButton
                  className={secondaryButton}
                  confirmMessage={state.resultsReleased ? undefined : "Liberar o resultado e encerrar a votação?"}
                >
                  {state.resultsReleased ? "Ocultar resultado" : "Liberar resultado"}
                </SubmitButton>
              </form>
            </div>
            <div className="flex flex-col items-start gap-3 bg-screen p-6">
              <h3 className="text-xl font-medium">Vaca Amarela Awards</h3>
              <p className="text-ink-2">
                {awardCount > 0
                  ? `A premiação do grupo: em cada categoria vence quem teve mais torcida. ${awardCount} categorias com vencedor.`
                  : "A premiação do grupo aparece quando alguém marcar torcida."}
              </p>
              {awardCount > 0 && (
                <Link href={`/admin/${token}/vaca-amarela-awards`} className={`${secondaryButton} mt-auto`}>
                  Abrir cerimônia <ChevronRightIcon className="text-sm" />
                </Link>
              )}
            </div>
          </div>
        </Section>

        <Section title="Quem votou" aside={`${ballots.length} ${ballots.length === 1 ? "pessoa" : "pessoas"}`}>
          {ballots.length === 0 ? (
            <p className="text-ink-2">Ninguém votou ainda. Mande o link do site e a senha pro grupo.</p>
          ) : (
            <table className="w-full border-t border-line text-left">
              <thead className="font-mono text-lg text-ink-3">
                <tr className="border-b border-line">
                  <th className="h-10 pr-4 font-normal">Apelido</th>
                  <th className="h-10 pr-4 text-right font-normal">Completas</th>
                  <th className="hidden h-10 pr-4 text-right font-normal sm:table-cell">Puladas</th>
                  <th className="hidden h-10 pr-4 text-right font-normal sm:table-cell">Última alteração</th>
                  <th className="h-10 font-normal">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ballots.map((ballot, index) => (
                  <tr key={ballot.deviceId} className="border-b border-line">
                    <td className="h-12 pr-4 font-medium">{ballot.nickname}</td>
                    <td className="h-12 pr-4 text-right font-mono text-xl tabular-nums">
                      {counts[index].done}/{categories.length}
                    </td>
                    <td className="hidden h-12 pr-4 text-right font-mono text-xl tabular-nums sm:table-cell">
                      {counts[index].skipped}
                    </td>
                    <td className="hidden h-12 pr-4 text-right font-mono text-xl text-ink-3 tabular-nums sm:table-cell">
                      {dateFormat.format(ballot.updatedAt)}
                    </td>
                    <td className="h-12 text-right">
                      <form action={deleteBallotAction.bind(null, token, ballot.deviceId)}>
                        <SubmitButton
                          pendingLabel="Apagando"
                          confirmMessage={`Apagar o voto de ${ballot.nickname}? Não dá pra desfazer.`}
                          className="font-mono text-lg text-ink-3 transition-colors duration-150 ease-out hover:text-alert"
                        >
                          Apagar
                        </SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <ResultsBody
          categories={categories}
          ballots={ballots}
          winners={state.winners}
          winnerControl={winnerControlFor(token)}
        />
      </main>
    </>
  );
}
