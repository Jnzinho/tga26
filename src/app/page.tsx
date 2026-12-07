import { redirect } from "next/navigation";
import { createBallotAction } from "@/app/actions";
import { Ballot } from "@/components/ballot/ballot";
import { Masthead } from "@/components/masthead";
import { SingleFieldForm } from "@/components/single-field-form";
import { TitleScreen } from "@/components/title-screen";
import { getDeviceId, requireVoterAccess } from "@/lib/auth";
import { categories, ceremony } from "@/lib/catalog";
import { getPersonalPick } from "@/lib/personal-store";
import { getAppState, getBallot } from "@/lib/store";

export default async function Home() {
  await requireVoterAccess();
  const state = await getAppState();
  if (state.resultsReleased) redirect("/resultados");

  const deviceId = await getDeviceId();
  const ballot = deviceId ? await getBallot(deviceId) : null;

  if (ballot) {
    const personal = await getPersonalPick(ballot.deviceId);
    return (
      <Ballot
        categories={categories}
        nickname={ballot.nickname}
        initialPicks={ballot.picks}
        initialPersonal={personal}
        votingOpen={state.votingOpen}
        ceremonyLabel={ceremony.label}
      />
    );
  }

  return (
    <>
      <Masthead />
      {state.votingOpen ? (
        <TitleScreen eyebrow={`${categories.length} categorias`} title="Escolha seu apelido">
          <p className="max-w-md text-lg leading-7 text-ink-2">
            É o nome que aparece no ranking. O voto fica salvo neste aparelho e dá pra editar até a votação fechar.
          </p>
          <SingleFieldForm
            action={createBallotAction}
            name="nickname"
            label="Apelido"
            autoComplete="nickname"
            maxLength={24}
            submitLabel="Começar"
            pendingLabel="Preparando"
          />
        </TitleScreen>
      ) : (
        <TitleScreen eyebrow={ceremony.label} title="Votação encerrada">
          <p className="max-w-md text-lg leading-7 text-ink-2">
            O resultado aparece aqui quando a organização liberar, depois da premiação.
          </p>
        </TitleScreen>
      )}
    </>
  );
}
