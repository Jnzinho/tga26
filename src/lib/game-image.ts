import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import sharp from "sharp";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8000;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif", "heif"]);

export class ImageError extends Error {}

const privateRanges = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  privateRanges.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  privateRanges.addSubnet(network, prefix, "ipv6");
}

function isPrivateAddress(address: string) {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return privateRanges.check(mapped[1], "ipv4");
  return privateRanges.check(address, isIP(address) === 6 ? "ipv6" : "ipv4");
}

async function assertPublicUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ImageError("Esse link não é válido");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ImageError("Use um link que comece com http ou https");
  if (url.username || url.password) throw new ImageError("Esse link não é aceito");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (addresses.length === 0) throw new ImageError("Não achei o site desse link");
  if (addresses.some(({ address }) => isPrivateAddress(address))) throw new ImageError("Esse link não é aceito");
  return url;
}

async function readLimited(response: Response) {
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) throw new ImageError("A imagem é grande demais, use uma de até 8 MB");
  const reader = response.body?.getReader();
  if (!reader) throw new ImageError("Não deu pra baixar essa imagem");
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new ImageError("A imagem é grande demais, use uma de até 8 MB");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function downloadImage(raw: string) {
  let url = await assertPublicUrl(raw.trim());
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "BolaoVacaAmarela/1.0", Accept: "image/*" },
    }).catch(() => {
      throw new ImageError("Não deu pra baixar essa imagem");
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      url = await assertPublicUrl(new URL(location, url).toString());
      continue;
    }
    if (!response.ok) throw new ImageError("Não deu pra baixar essa imagem");
    return readLimited(response);
  }
  throw new ImageError("Esse link redireciona demais");
}

export async function toPsxCover(input: Buffer) {
  const image = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" });
  const metadata = await image.metadata().catch(() => null);
  if (!metadata?.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new ImageError("Esse arquivo não é uma imagem que dê pra usar");
  }
  const quantized = await image
    .rotate()
    .resize(120, 180, { fit: "cover", position: "attention" })
    .png({ palette: true, colours: 40, dither: 0.9 })
    .toBuffer();
  return sharp(quantized).webp({ lossless: true }).toBuffer();
}

export function uploadedBytes(file: File) {
  if (file.size > MAX_BYTES) throw new ImageError("A imagem é grande demais, use uma de até 8 MB");
  return file.arrayBuffer().then((buffer) => Buffer.from(buffer));
}
