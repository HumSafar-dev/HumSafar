// Shrinks a photo in the browser to a JPEG data URL, aiming for about 250 KB
// (max 1100 px on the long side, quality lowered until it fits). Re-drawing it
// also drops the photo's hidden data such as GPS position. The server accepts
// at most 600 KB.
export const TARGET_BYTES = 250 * 1024;

export function shrinkImage(file, maxSide = 1100) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff"; // PNGs with see-through parts would turn black otherwise
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let dataUrl = "";
      for (const quality of [0.8, 0.7, 0.6, 0.5, 0.4]) {
        dataUrl = canvas.toDataURL("image/jpeg", quality);
        if ((dataUrl.length * 3) / 4 <= TARGET_BYTES) break;
      }
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that photo. Try a JPG or PNG."));
    };
    img.src = url;
  });
}
