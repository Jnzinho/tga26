"use client";

import Image from "next/image";
import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { savePersonalGameAction, type PersonalFormState } from "@/app/actions";
import { Cover } from "@/components/cover";
import { field, primaryButton, secondaryButton } from "@/components/ui";
import {
  PERSONAL_DEVELOPER_MAX,
  PERSONAL_TITLE_MAX,
  personalAsNominee,
} from "@/lib/personal";
import type { PersonalPick } from "@/lib/types";

export const PERSONAL_LABEL = "Meu Jogo do Ano";
export const PERSONAL_DESCRIPTION =
  "Sem importar a data de lançamento, qual foi o jogo que mais te marcou este ano?";

const MAX_UPLOAD_SIDE = 900;

type ImageSource = "url" | "file";

async function shrinkForUpload(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(
      1,
      MAX_UPLOAD_SIDE / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

interface PersonalStepProps {
  pick: PersonalPick;
  votingOpen: boolean;
  onSaved: (pick: PersonalPick) => void;
}

export function PersonalStep({ pick, votingOpen, onSaved }: PersonalStepProps) {
  const [editing, setEditing] = useState(pick.game === null);
  const handleSaved = useCallback(
    (saved: PersonalPick) => {
      onSaved(saved);
      setEditing(false);
    },
    [onSaved],
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl leading-tight font-medium sm:text-5xl">
          {PERSONAL_LABEL}
        </h1>
        <p className="max-w-prose text-lg leading-7 text-ink-2">
          {PERSONAL_DESCRIPTION}
        </p>
      </div>

      {pick.skipped ? (
        <p className="text-ink-2">Categoria pulada</p>
      ) : pick.game && !editing ? (
        <div className="flex items-end gap-6">
          <div className="aspect-[2/3] w-32 shrink-0 bg-surface outline-3 outline-offset-4 outline-ink sm:w-40">
            <Cover nominee={personalAsNominee(pick.game)} />
          </div>
          <div className="flex min-w-0 flex-col items-start gap-3">
            <h2 className="text-3xl leading-none font-medium sm:text-4xl">
              {pick.game.title}
            </h2>
            {pick.game.developer && (
              <p className="font-mono text-xl leading-6 text-ink-3">
                {pick.game.developer}
              </p>
            )}
            {votingOpen && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={secondaryButton}
              >
                Trocar o jogo
              </button>
            )}
          </div>
        </div>
      ) : (
        <PersonalForm
          pick={pick}
          disabled={!votingOpen}
          onSaved={handleSaved}
          onCancel={pick.game ? () => setEditing(false) : undefined}
        />
      )}
    </>
  );
}

interface PersonalFormProps {
  pick: PersonalPick;
  disabled: boolean;
  onSaved: (pick: PersonalPick) => void;
  onCancel?: () => void;
}

function PersonalForm({
  pick,
  disabled,
  onSaved,
  onCancel,
}: PersonalFormProps) {
  const [state, formAction, pending] = useActionState<
    PersonalFormState,
    FormData
  >(savePersonalGameAction, {});
  const [source, setSource] = useState<ImageSource>("url");
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (state.saved) onSaved(state.saved);
  }, [state, onSaved]);

  useEffect(() => {
    if (!preview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const file = formData.get("imageFile");
    if (source === "file" && file instanceof File && file.size > 0) {
      formData.set("imageFile", await shrinkForUpload(file), "capa.jpg");
      formData.delete("imageUrl");
    } else {
      formData.delete("imageFile");
      if (source === "file") formData.delete("imageUrl");
    }
    startTransition(() => formAction(formData));
  }

  const sourceButton = (value: ImageSource, label: string) => (
    <button
      type="button"
      onClick={() => {
        setSource(value);
        setPreview(null);
      }}
      aria-pressed={source === value}
      className={`h-10 border px-4 transition-colors duration-150 ease-out ${
        source === value
          ? "border-ink bg-ink text-screen"
          : "border-line text-ink-2 hover:bg-raised hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={submit} className="grid gap-8 sm:grid-cols-[1fr_160px]">
      <fieldset
        disabled={disabled || pending}
        className="flex max-w-lg flex-col gap-5"
      >
        <label className="flex flex-col gap-2">
          <span className="text-ink-2">Nome do jogo</span>
          <input
            name="title"
            required
            maxLength={PERSONAL_TITLE_MAX}
            defaultValue={pick.game?.title}
            autoComplete="off"
            className={field}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-ink-2">Desenvolvedora</span>
          <input
            name="developer"
            maxLength={PERSONAL_DEVELOPER_MAX}
            defaultValue={pick.game?.developer}
            autoComplete="off"
            className={field}
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-ink-2">Imagem</span>
          <div className="flex gap-1">
            {sourceButton("url", "Link da imagem")}
            {sourceButton("file", "Foto do aparelho")}
          </div>
          {source === "url" ? (
            <input
              key="url"
              name="imageUrl"
              type="url"
              inputMode="url"
              placeholder="https://"
              aria-label="Link da imagem"
              onChange={(event) =>
                setPreview(
                  event.target.value.startsWith("http")
                    ? event.target.value
                    : null,
                )
              }
              className={field}
            />
          ) : (
            <input
              key="file"
              name="imageFile"
              type="file"
              accept="image/*"
              aria-label="Foto do aparelho"
              onChange={(event) => {
                const file = event.target.files?.[0];
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
              className="text-ink-2 file:mr-4 file:h-10 file:border file:border-line file:bg-surface file:px-4 file:text-ink"
            />
          )}
          <p className="font-mono text-lg leading-5 text-ink-3">
            Opcional. Se alguém já escolheu o mesmo jogo, fica a imagem que já
            estava
          </p>
        </div>
        {state.error && (
          <p role="alert" className="font-mono text-xl leading-6 text-alert">
            {state.error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryButton}>
            {pending ? "Salvando" : "Salvar meu jogo"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={secondaryButton}
            >
              Cancelar
            </button>
          )}
        </div>
      </fieldset>
      <div
        className="relative hidden aspect-[2/3] w-40 overflow-hidden bg-surface sm:block"
        aria-hidden="true"
      >
        {preview && (
          <Image
            src={preview}
            alt=""
            fill
            unoptimized
            className="pixelated object-cover"
          />
        )}
      </div>
    </form>
  );
}
