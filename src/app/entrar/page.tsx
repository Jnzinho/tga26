import { redirect } from "next/navigation";
import { enterAction } from "@/app/actions";
import { SingleFieldForm } from "@/components/single-field-form";
import { TitleScreen } from "@/components/title-screen";
import { hasVoterAccess } from "@/lib/auth";
import { ceremony } from "@/lib/catalog";

export default async function EnterPage() {
  if (await hasVoterAccess()) redirect("/");

  return (
    <TitleScreen eyebrow="The Game Awards 2026" title="Bolão TGA Vaca Amarela">
      <div className="flex flex-col gap-2">
        <p className="max-w-md text-lg leading-7 text-ink-2">
          Crave quem leva cada categoria e diga pra quem você torce. O ranking do grupo sai depois da premiação.
        </p>
        <p className="font-mono text-xl leading-6 text-ink-3">{ceremony.label}</p>
      </div>
      <SingleFieldForm
        action={enterAction}
        name="password"
        type="password"
        label="Senha do grupo"
        autoComplete="current-password"
        submitLabel="Entrar"
        pendingLabel="Conferindo"
      />
    </TitleScreen>
  );
}
