import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { storage } from "../firebase/controlClient";

/**
 * Uploads a product image or video and returns its public URL.
 *
 * Free route (recommended, no card needed): Cloudinary "unsigned" upload. Needs two public settings in Vercel:
 *   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME   your cloud name
 *   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET   an UNSIGNED upload preset (Cloudinary → Settings → Upload → Add upload preset)
 * Fallback: Firebase Storage. Google now only enables Storage on the paid Blaze plan, so on a free project it fails.
 * Either way, the owner can always paste a public image/video URL instead.
 */
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export const uploadsConfigured = () => Boolean((CLOUD && PRESET) || storage);

function friendly(code: string, kind: "cloudinary" | "firebase"): string {
  if (kind === "cloudinary") return "The upload service rejected the file. Check the Cloudinary cloud name and that the upload preset is set to Unsigned, or paste a link instead.";
  if (code.includes("unknown") || code.includes("unauthorized") || code.includes("retry-limit") || code.includes("bucket"))
    return "Firebase Storage is not available on the free plan, so uploads cannot work yet. Use the free Cloudinary option (see WIRING.md) or paste an image/video link below.";
  return "The upload failed. Try again, or paste an image/video link instead.";
}

function cloudinaryUpload(file: File, folder: string, onProgress?: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error(friendly("", "cloudinary")));
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText) as { secure_url?: string };
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) resolve(data.secure_url);
        else reject(new Error(friendly("", "cloudinary")));
      } catch {
        reject(new Error(friendly("", "cloudinary")));
      }
    };
    const form = new FormData();
    form.append("file", file);
    form.append("upload_preset", PRESET as string);
    form.append("folder", folder);
    xhr.send(form);
  });
}

export function uploadFile(path: string, file: File, onProgress?: (pct: number) => void): Promise<string> {
  if (CLOUD && PRESET) return cloudinaryUpload(file, `pneuma/${path.split("/").slice(0, -1).join("/")}`, onProgress);
  return new Promise((resolve, reject) => {
    if (!storage) {
      reject(new Error("Uploads are not set up yet. Paste an image/video link below, or set up the free Cloudinary option (see WIRING.md)."));
      return;
    }
    const task = uploadBytesResumable(ref(storage, path), file, { contentType: file.type || undefined });
    task.on(
      "state_changed",
      (snap) => onProgress?.(Math.round((snap.bytesTransferred / Math.max(1, snap.totalBytes)) * 100)),
      (e) => reject(new Error(friendly(String((e as { code?: string }).code ?? e?.message ?? ""), "firebase"))),
      () => getDownloadURL(task.snapshot.ref).then(resolve, (e) => reject(new Error(friendly(String(e?.code ?? ""), "firebase")))),
    );
  });
}

/** Reads a video file's real shape so the storefront can size it. Returns width / height. */
export function readVideoAspect(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      const a = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 1;
      URL.revokeObjectURL(url);
      resolve(a);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(1);
    };
    v.src = url;
  });
}
