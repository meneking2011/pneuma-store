import cv2, numpy as np, sys, subprocess, os
from scipy import ndimage as ndi
src, slug = sys.argv[1], sys.argv[2]
PEEL = len(sys.argv) > 3 and sys.argv[3] == 'peel'
OUT = "/home/claude/pneuma-store/public/media/products/"
DBG = "/tmp/claude-0/-home-claude/586fdf2d-ca77-5635-a43a-71055969fe35/scratchpad/work/"
cap = cv2.VideoCapture(src); frames = []
while True:
    ok, f = cap.read()
    if not ok: break
    frames.append(f)
H, W = frames[0].shape[:2]
yy, xx = np.mgrid[0:H, 0:W]; xn = xx / W * 2 - 1; yn = yy / H * 2 - 1
feat = np.stack([np.ones_like(xn), xn, yn, xn * xn, xn * yn, yn * yn], -1).reshape(-1, 6)
ring = np.zeros((H, W), bool); b = int(min(H, W) * 0.05)
ring[:b] = ring[-b:] = True; ring[:, :b] = ring[:, -b:] = True
def rough(img):
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    S = np.zeros_like(lab)
    A = feat[ring.reshape(-1)]
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, lab[..., c].reshape(-1)[ring.reshape(-1)], rcond=None)
        S[..., c] = (feat @ coef).reshape(H, W)
    return np.linalg.norm(lab - S, axis=2)
def largest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
    if n <= 1: return m
    k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); return lab == k
def peel(full, img):
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.int32)
    bright = full & (lab[..., 0] > 165) & ((np.abs(lab[..., 1] - 128) + np.abs(lab[..., 2] - 128)) < 22)
    outside = cv2.dilate((~full).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    n, comp = cv2.connectedComponents(bright.astype(np.uint8), connectivity=8)
    touching = np.unique(comp[bright & outside])
    rm = np.isin(comp, touching[touching > 0])
    out = full & ~rm
    out = cv2.morphologyEx(out.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(bool)
    return largest(out)
masks = []
for i, img in enumerate(frames):
    d = rough(cv2.GaussianBlur(img, (0, 0), 1.2))
    r = d > 9
    r = cv2.morphologyEx(r.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(bool)
    r = largest(r)
    ys, xs = np.where(r)
    if len(xs) == 0:
        masks.append(np.zeros((H, W), bool)); continue
    pad = 28
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(W, xs.max() + pad), max(0, ys.min() - pad), min(H, ys.max() + pad)
    gc = np.full((H, W), cv2.GC_BGD, np.uint8)
    roi = (slice(y0, y1), slice(x0, x1))
    gc[roi] = cv2.GC_PR_BGD
    gc[roi][r[roi]] = cv2.GC_PR_FGD
    gc[(d > 30) & r] = cv2.GC_FGD
    bg_, fg_ = np.zeros((1, 65)), np.zeros((1, 65))
    sub = img[y0:y1, x0:x1].copy(); sm = gc[y0:y1, x0:x1].copy()
    cv2.grabCut(sub, sm, None, bg_, fg_, 6, cv2.GC_INIT_WITH_MASK)
    full = np.zeros((H, W), bool); full[y0:y1, x0:x1] = (sm == cv2.GC_FGD) | (sm == cv2.GC_PR_FGD)
    full = largest(full)
    if PEEL: full = peel(full, img)
    inv = ~full
    holes = cv2.connectedComponentsWithStats(inv.astype(np.uint8), 4)
    n, lab, st, _ = holes
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < 500 and st[k, cv2.CC_STAT_LEFT] > 0 and st[k, cv2.CC_STAT_TOP] > 0:
            full[lab == k] = True
    masks.append(full)
# temporal median on masks
M = np.stack(masks).astype(np.float32); n = len(masks)
sm = np.stack([np.median(M[[max(0, i - 1), i, min(n - 1, i + 1)]], 0) for i in range(n)]) > 0.5
allm = sm.any(0); ys, xs = np.where(allm)
pad = 6
x0, x1, y0, y1 = max(0, xs.min() - pad), min(W, xs.max() + pad), max(0, ys.min() - pad), min(H, ys.max() + pad)
w, h = (x1 - x0) // 2 * 2, (y1 - y0) // 2 * 2
x1, y1 = x0 + w, y0 + h
sheet = []; out_frames = []
for i, img in enumerate(frames):
    m = sm[i].astype(np.uint8)
    m = cv2.erode(m, np.ones((3, 3), np.uint8))
    inner = cv2.erode(m, np.ones((5, 5), np.uint8)).astype(bool)
    idx = ndi.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    col = img[idx[0], idx[1]]
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.1)
    a = np.clip((a - 0.15) / 0.7, 0, 1)
    prem = (col.astype(np.float32) * a[..., None])
    color = prem[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    matte = (a[y0:y1, x0:x1] * 255).astype(np.uint8)
    out_frames.append((color, matte))
    if i % 24 == 0:
        bgc = np.zeros((h, w, 3), np.float32); bgc[:] = (90, 40, 30)
        comp = color.astype(np.float32) + bgc * (1 - matte[..., None] / 255.0)
        sheet.append(comp.clip(0, 255).astype(np.uint8))
cv2.imwrite(DBG + slug + "-check.png", np.hstack(sheet))
cv2.imwrite(OUT + slug + "-poster.png", np.dstack([out_frames[0][0], out_frames[0][1]]))
def enc(args, path):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{2*w}x{h}", "-r", "24", "-i", "-"] + args + [path], stdin=subprocess.PIPE)
    for c, mt in out_frames:
        side = np.hstack([c, cv2.cvtColor(mt, cv2.COLOR_GRAY2BGR)])
        p.stdin.write(side.tobytes())
    p.stdin.close(); p.wait()
enc(["-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart"], OUT + slug + ".mp4")
enc(["-an", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-pix_fmt", "yuv420p", "-row-mt", "1"], OUT + slug + ".webm")
print(slug, "crop", w, h, "frames", n, "aspect %.4f" % (w / h))
