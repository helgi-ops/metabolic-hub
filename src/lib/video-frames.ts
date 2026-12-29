// Vafri: tekur jafndreifða ramma úr stuttu myndbandi og skilar þeim sem JPEG
// base64 (án „data:“-forskeytis). Myndbandið sjálft fer aldrei á þjóninn.

export async function videoToJpegFrames(
  file: File,
  frames = 6,
  maxPx = 1280,
  quality = 0.72,
): Promise<string[]> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("video error"));
    });
    // iOS teiknar stundum ekki ramma fyrr en spilun hefur byrjað.
    await video.play().catch(() => undefined);
    video.pause();

    const duration = Math.min(Number.isFinite(video.duration) ? video.duration : 0, 30);
    const scale = Math.min(1, maxPx / Math.max(video.videoWidth || 1, video.videoHeight || 1));
    const w = Math.round((video.videoWidth || maxPx) * scale);
    const h = Math.round((video.videoHeight || maxPx) * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas error");

    const out: string[] = [];
    const n = duration > 0 ? frames : 1;
    for (let i = 0; i < n; i++) {
      const t = duration > 0 ? (duration * (i + 0.5)) / n : 0;
      if (Math.abs(video.currentTime - t) > 0.05) {
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve();
          video.currentTime = t;
        });
      }
      ctx.drawImage(video, 0, 0, w, h);
      out.push(canvas.toDataURL("image/jpeg", quality).split(",")[1] ?? "");
    }
    return out.filter(Boolean);
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
