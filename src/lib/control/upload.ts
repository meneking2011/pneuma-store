import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { storage } from "../firebase/client";

/** Uploads a file to Firebase Storage and returns its public download URL. */
export function uploadFile(path: string, file: File, onProgress?: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!storage) {
      reject(new Error("Firebase Storage is not connected."));
      return;
    }
    const task = uploadBytesResumable(ref(storage, path), file, { contentType: file.type || undefined });
    task.on(
      "state_changed",
      (snap) => onProgress?.(Math.round((snap.bytesTransferred / Math.max(1, snap.totalBytes)) * 100)),
      reject,
      () => getDownloadURL(task.snapshot.ref).then(resolve, reject),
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
