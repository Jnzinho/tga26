import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { downloadImage, ImageError, toPsxCover } from "./game-image";

describe("downloadImage", () => {
  it.each([
    "http://127.0.0.1/image.png",
    "http://localhost:3000/image.png",
    "http://169.254.169.254/latest/meta-data",
    "http://10.0.0.5/image.png",
    "http://[::1]/image.png",
    "http://[::ffff:127.0.0.1]/image.png",
  ])("refuses internal address %s", async (url) => {
    await expect(downloadImage(url)).rejects.toThrow("Esse link não é aceito");
  });

  it("refuses links that are not http or https", async () => {
    await expect(downloadImage("file:///etc/passwd")).rejects.toThrow(ImageError);
    await expect(downloadImage("ftp://example.com/a.png")).rejects.toThrow(ImageError);
  });

  it("refuses text that is not a link", async () => {
    await expect(downloadImage("not a url")).rejects.toThrow("Esse link não é válido");
  });
});

describe("toPsxCover", () => {
  it("turns any picture into a small 2:3 webp cover", async () => {
    const photo = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#f4c430" } })
      .png()
      .toBuffer();
    const cover = await toPsxCover(photo);
    const metadata = await sharp(cover).metadata();
    expect(metadata.format).toBe("webp");
    expect([metadata.width, metadata.height]).toEqual([120, 180]);
  });

  it("refuses svg and non-image files", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    await expect(toPsxCover(svg)).rejects.toThrow(ImageError);
    await expect(toPsxCover(Buffer.from("hello"))).rejects.toThrow(ImageError);
  });
});
