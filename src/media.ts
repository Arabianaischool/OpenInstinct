export type MediaKind = "image" | "video" | "unknown";
export type MediaAsset = { url?: string; data?: string; mimeType?: string; kind: MediaKind };
export type MediaJob = { id: string; status?: string; error?: string };
export type InspectedMcpResult = { assets: MediaAsset[]; jobs: MediaJob[]; text: string[]; failed: boolean };

export function aiToolKey(serverId: string, name: string): string {
  return `tool_${serverId.replace(/-/g, "")}_${name}`;
}

function safeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.hash &&
      !/^(localhost|.*\.localhost|.*\.internal)$/i.test(url.hostname) &&
      !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) && !url.hostname.includes(":");
  } catch { return false; }
}

function kindFrom(value: unknown): MediaKind {
  const text = String(value ?? "").toLowerCase();
  if (/image|photo|png|jpeg|jpg|webp/.test(text)) return "image";
  if (/video|mp4|mov|webm/.test(text)) return "video";
  return "unknown";
}

export function inspectMcpResult(input: unknown, expectedKind: MediaKind = "unknown"): InspectedMcpResult {
  const result: InspectedMcpResult = { assets: [], jobs: [], text: [], failed: false };
  const seen = new Set<object>();
  const urls = new Set<string>();
  const jobIds = new Set<string>();
  function visit(value: unknown, depth: number, inheritedKind: MediaKind): void {
    if (depth > 8 || value == null) return;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if ((trimmed.startsWith("{") || trimmed.startsWith("[")) && trimmed.length < 100_000) {
        try { visit(JSON.parse(trimmed), depth + 1, inheritedKind); return; } catch { /* plain text */ }
      }
      if (trimmed && result.text.length < 8) result.text.push(trimmed.slice(0, 1200));
      return;
    }
    if (typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) { for (const item of value.slice(0, 30)) visit(item, depth + 1, inheritedKind); return; }
    const obj = value as Record<string, unknown>;
    const localKind = kindFrom(obj.type ?? obj.kind ?? obj.mimeType ?? obj.mime_type) || inheritedKind;
    const kind = localKind === "unknown" ? inheritedKind : localKind;
    if (obj.isError === true || obj.is_error === true) result.failed = true;
    const jobId = obj.job_id ?? obj.jobId;
    if (typeof jobId === "string" && jobId.length < 200 && !jobIds.has(jobId)) {
      jobIds.add(jobId);
      result.jobs.push({ id: jobId, status: typeof obj.status === "string" ? obj.status : undefined, error: typeof obj.error === "string" ? obj.error : undefined });
    }
    if (obj.type === "image" && typeof obj.data === "string" && obj.data.length < 12_000_000) {
      result.assets.push({ data: obj.data, mimeType: String(obj.mimeType ?? obj.mime_type ?? "image/png"), kind: "image" });
    }
    for (const [key, item] of Object.entries(obj)) {
      if (typeof item === "string" && /^(result_url|image_url|video_url|download_url|media_url|asset_url|url)$/.test(key) && safeUrl(item)) {
        const itemKind = kindFrom(key + " " + item);
        const finalKind = itemKind === "unknown" ? kind : itemKind;
        if (finalKind !== "unknown" && !urls.has(item)) { urls.add(item); result.assets.push({ url: item, kind: finalKind }); }
      } else if (key !== "data" && key !== "text") visit(item, depth + 1, kind);
      else if (key === "text" && typeof item === "string") visit(item, depth + 1, kind);
    }
  }
  visit(input, 0, expectedKind);
  return result;
}
