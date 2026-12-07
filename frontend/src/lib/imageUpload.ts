const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

export interface ImageReadResult {
  dataUrl?: string;
  error?: string;
}

/** Reads a profile photo, enforcing type and size before anything is stored. */
export function readProfileImage(file: File): Promise<ImageReadResult> {
  if (!ACCEPTED.includes(file.type)) {
    return Promise.resolve({ error: "Use a JPG, PNG or WEBP image." });
  }
  if (file.size > MAX_BYTES) {
    return Promise.resolve({ error: "That image is larger than 2 MB. Choose a smaller file." });
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result ? { dataUrl: result } : { error: "That file could not be read." });
    };
    reader.onerror = () => resolve({ error: "That file could not be read." });
    reader.readAsDataURL(file);
  });
}
