import { hasAdminAccess, hasVoterAccess } from "@/lib/auth";
import { isUuid } from "@/lib/ids";
import { getPersonalGameImage } from "@/lib/personal-store";

export async function GET(_request: Request, context: RouteContext<"/api/meu-jogo/[id]">) {
  const { id } = await context.params;
  if (!(await hasVoterAccess()) && !(await hasAdminAccess())) return new Response(null, { status: 401 });
  if (!isUuid(id)) return new Response(null, { status: 404 });

  const image = await getPersonalGameImage(id);
  if (!image) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
