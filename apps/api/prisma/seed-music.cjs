const { PrismaClient, MusicProvider } = require("@prisma/client");
const { copyFile, mkdir, access } = require("node:fs/promises");
const { basename, dirname, extname, resolve, join } = require("node:path");
const { randomUUID } = require("node:crypto");

const prisma = new PrismaClient();
const mimeByExtension = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".m4a": "audio/mp4",
};

async function main() {
  const manifestPath = process.env.MUSIC_CATALOG_SEED_FILE;
  if (!manifestPath) throw new Error("Set MUSIC_CATALOG_SEED_FILE to a JSON catalog manifest.");
  const absoluteManifest = resolve(manifestPath);
  const manifest = require(absoluteManifest);
  if (!Array.isArray(manifest)) throw new Error("Catalog manifest must be a JSON array.");

  const storageRoot = resolve(process.env.MUSIC_STORAGE_DIR || ".data/music");
  await mkdir(storageRoot, { recursive: true });

  for (const item of manifest) {
    if (!item.id || !item.title || !Number.isInteger(item.durationMs) || item.durationMs <= 0 ||
        !item.licenseName || !item.licenseUrl || !item.attribution || !item.sourceFile) {
      throw new Error("Each catalog entry needs id, title, durationMs, sourceFile, licenseName, licenseUrl and attribution.");
    }
    const existing = await prisma.musicTrack.findUnique({
      where: { provider_providerTrackId: { provider: MusicProvider.ROYALTY_FREE, providerTrackId: String(item.id) } },
    });
    if (existing) continue;

    const source = resolve(dirname(absoluteManifest), item.sourceFile);
    await access(source);
    const extension = extname(source).toLowerCase();
    const mimeType = mimeByExtension[extension];
    if (!mimeType) throw new Error("Unsupported catalog file type: " + basename(source));
    const storageKey = randomUUID() + extension;
    await copyFile(source, join(storageRoot, storageKey));

    try {
      await prisma.musicTrack.create({
        data: {
          provider: MusicProvider.ROYALTY_FREE,
          providerTrackId: String(item.id),
          title: String(item.title).slice(0, 200),
          artist: item.artist ? String(item.artist).slice(0, 200) : null,
          album: item.album ? String(item.album).slice(0, 200) : null,
          durationMs: item.durationMs,
          artworkUrl: item.artworkUrl || null,
          storageKey,
          mimeType,
          fileSizeBytes: (await require("node:fs/promises").stat(source)).size,
          licenseName: String(item.licenseName).slice(0, 200),
          licenseUrl: String(item.licenseUrl),
          attribution: String(item.attribution).slice(0, 1000),
          isAvailable: true,
        },
      });
      process.stdout.write("Imported licensed track: " + item.title + "\n");
    } catch (error) {
      const { rm } = require("node:fs/promises");
      await rm(join(storageRoot, storageKey), { force: true });
      throw error;
    }
  }
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
