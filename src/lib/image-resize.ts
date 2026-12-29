// Vafri: minnkar mynd og skilar JPEG sem base64 (án „data:“-forskeytis).
// Notað af matardagbókinni (1024 px) og Ferðaæfingu (1568 px, svo tölur á
// lóðum sjáist). Myndin fer aldrei annað en í greiningarbeiðnina.

export function fileToJpegBase64(file: File, maxPx = 1024, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read error"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("image error"));
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas error"));
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl.split(",")[1] ?? "");
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
