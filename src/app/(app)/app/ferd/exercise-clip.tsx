"use client";

// Ferðaæfing: myndband sem spilar í lykkju, hljóðlaust og án stjórntakka,
// svo æfingin sjáist á meðan hún er gerð (eins og í Point & Train).
// Eigin klippur (mp4) spila beint; Vimeo og YouTube í iframe.

/** Slóð sem spilar sjálfkrafa, hljóðlaust og í lykkju. */
export function loopUrl(url: string): string {
  const yt = url.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
  if (yt) {
    const id = yt[1];
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&modestbranding=1&cc_load_policy=0&iv_load_policy=3`;
  }
  if (url.includes("player.vimeo.com")) {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}autoplay=1&muted=1&loop=1&background=1&autopause=0&playsinline=1`;
  }
  return url;
}

export function ExerciseClip({ url, label }: { url: string; label: string }) {
  const mp4 = /\.mp4($|\?)/.test(url);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
      {mp4 ? (
        <video
          key={url}
          src={url}
          autoPlay
          loop
          muted
          playsInline
          aria-label={label}
          className="h-full w-full object-contain"
        />
      ) : (
        <iframe
          key={url}
          src={loopUrl(url)}
          title={label}
          allow="autoplay; fullscreen; picture-in-picture"
          className="pointer-events-none h-full w-full"
        />
      )}
    </div>
  );
}
