// Prepares one 4K surface beside the page: reads the picture, and for a moon puts its heights into the fourth value of every point.
const pic = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); };
onmessage = async e => {
  const { no, name, base } = e.data;
  try {
    const rock = name.startsWith("moon"), [im, hi] = await Promise.all([pic(base + name + "-4k.webp"), rock ? pic(base + name + "-h-4k.webp") : null]), w = im.width, h = im.height, x = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
    let H = null; if (hi) { x.drawImage(hi, 0, 0, w, h); H = x.getImageData(0, 0, w, h).data; hi.close(); } x.drawImage(im, 0, 0); im.close(); const d = x.getImageData(0, 0, w, h).data; if (H) for (let i = 0; i < d.length; i += 4) d[i + 3] = H[i];
    postMessage({ no, w, h, d: d.buffer }, [d.buffer]);
  } catch (err) { postMessage({ no, err: String(err && err.message || err) }); }
};
