import { Cover } from "@/components/cover";
import { personalAsNominee } from "@/lib/personal";
import { formatNames } from "@/lib/stats";
import type { PersonalGameWithVoters } from "@/lib/types";

export function PersonalGamesGrid({ games }: { games: PersonalGameWithVoters[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
      {games.map((game) => (
        <li key={game.id} className="flex flex-col gap-2">
          <div className="aspect-[2/3] bg-surface">
            <Cover nominee={personalAsNominee(game)} />
          </div>
          <div className="flex flex-col gap-1">
            <p className="leading-5 font-medium">{game.title}</p>
            {game.developer && <p className="font-mono text-lg leading-4 text-ink-3">{game.developer}</p>}
            <p className="font-mono text-lg leading-5 text-ink-2">
              {game.voters.length > 1 ? `${game.voters.length} escolhas: ` : "Escolha de "}
              {formatNames(game.voters)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
