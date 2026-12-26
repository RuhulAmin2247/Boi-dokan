import { supabase } from "@/lib/supabase";

async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 400 / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail()), "image/jpeg", 0.8));
}

export async function uploadCover(file: File) {
  const path = `${Date.now()}-${Math.floor(Math.random() * 1000000)}.jpg`;
  const { error } = await supabase.storage.from("covers").upload(path, await shrink(file), { contentType: "image/jpeg" });
  if (error) throw error;
  return supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
}