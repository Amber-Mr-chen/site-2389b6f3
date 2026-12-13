// New uploads only. Canvas applies EXIF orientation and emits pixels without EXIF/GPS.
// The caller retains the source File until the upload is acknowledged.
export async function preparePhoto(source: File): Promise<{ display: File; thumbnail: Blob }> {
  const image = await createImageBitmap(source, { imageOrientation: "from-image" });
  try {
    const encode = async (max: number): Promise<Blob> => {
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Photo processing unavailable. Your original is kept for retry.");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return new Promise((resolve, reject) => canvas.toBlob(
        blob => blob ? resolve(blob) : reject(new Error("Photo processing failed. Your original is kept for retry.")),
        "image/jpeg", 0.92,
      ));
    };
    const [display, thumbnail] = await Promise.all([encode(2560), encode(320)]);
    return { display: new File([display], source.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }), thumbnail };
  } finally {
    image.close();
  }
}
