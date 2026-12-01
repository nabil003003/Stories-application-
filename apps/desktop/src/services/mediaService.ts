/**
 * StoryForge Studio — Pure Dynamic Motion Video Engine (No Static Images)
 * 120+ Curated Royalty-Free Motion Video Loops & Offline Batch Downloader
 */

import { resolveBackendConnection } from "./api";

export interface MediaItem {
  id: string;
  title: string;
  type: "video" | "image";
  url: string;
  thumbnailUrl: string;
  theme: string;
  tags: string[];
  duration: number;
  source: string;
  aspectRatio: string;
  isLocal?: boolean;
  localUrl?: string;
  prompt?: string;
  createdAt?: number;
}

export interface MatchedSceneVisual {
  sceneId: string;
  mediaId: string;
  title: string;
  type: "video";
  url: string;
  thumbnailUrl: string;
  theme: string;
  keywords: string[];
  motionEffect: "video-loop";
}

export interface VideoDownloadStatus {
  isDownloading: boolean;
  completed: number;
  total: number;
  currentId: string | null;
  currentTitle: string | null;
  percentage: number;
  localCachedCount: number;
  cachedIds: string[];
  errors: string[];
}

import curatedCatalog from "./curatedCatalog.json";

export const FALLBACK_CURATED_MEDIA: MediaItem[] = curatedCatalog as MediaItem[];

/**
 * Fetch curated 120+ video catalogue from backend with local cache status
 */
export async function fetchCuratedMedia(): Promise<MediaItem[]> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/curated`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as MediaItem[];
      return data.map((item) => {
        if (item.isLocal && item.localUrl) {
          return { ...item, url: `${baseUrl}${item.localUrl}` };
        }
        return item;
      });
    }
  } catch (err) {
    console.warn("Backend media fetch fallback:", err);
  }
  return FALLBACK_CURATED_MEDIA;
}

/**
 * Search media via backend search endpoint
 */
export async function searchMedia(
  query: string = "",
  theme: string = ""
): Promise<MediaItem[]> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const params = new URLSearchParams();
    if (query) params.append("query", query);
    if (theme) params.append("theme", theme);

    const res = await fetch(`${baseUrl}/api/media/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as MediaItem[];
      return data.map((item) => {
        if (item.isLocal && item.localUrl) {
          return { ...item, url: `${baseUrl}${item.localUrl}` };
        }
        return item;
      });
    }
  } catch (err) {
    console.warn("Backend media search fallback:", err);
  }

  const q = query.toLowerCase().trim();
  return FALLBACK_CURATED_MEDIA.filter((m) => {
    if (theme && m.theme !== theme) return false;
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.theme.toLowerCase().includes(q) ||
      m.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

/**
 * Query batch video caching status
 */
export async function fetchVideoDownloadStatus(): Promise<VideoDownloadStatus | null> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/download-status`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      return (await res.json()) as VideoDownloadStatus;
    }
  } catch (err) {
    console.warn("Fetch video download status error:", err);
  }
  return null;
}

/**
 * Trigger batch video download of all 100+ free videos
 */
export async function triggerDownloadAllVideos(): Promise<boolean> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/download-all-videos`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.ok;
  } catch (err) {
    console.warn("Trigger download all videos error:", err);
    return false;
  }
}

import { authFetch } from "./projectService";

/**
 * Intelligently analyze story scenes and auto-match pure dynamic video loops
 * using multi-lingual semantic keyword scoring across all 12 thematic subjects.
 */
export async function autoMatchStoryVisuals(
  storyTitle: string,
  scenes: { id: string; text: string; speaker?: string }[]
): Promise<MatchedSceneVisual[]> {
  const res = await authFetch("/api/media/auto-match-story", {
    method: "POST", body: JSON.stringify({ storyTitle, scenes }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || "Could not match local footage. Import relevant video clips.");
  }
  return await res.json() as MatchedSceneVisual[];
}

/**
 * Fetch all locally generated AI scenes
 */
export async function fetchAiScenes(): Promise<MediaItem[]> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/scenes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as MediaItem[];
      return data.map((item) => {
        const fullUrl = item.url.startsWith("http") ? item.url : `${baseUrl}${item.url}`;
        const fullThumb = item.thumbnailUrl.startsWith("http") ? item.thumbnailUrl : `${baseUrl}${item.thumbnailUrl}`;
        return {
          ...item,
          url: fullUrl,
          thumbnailUrl: fullThumb,
          type: "image" as const,
        };
      });
    }
  } catch (err) {
    console.warn("Failed to fetch AI scenes:", err);
  }
  return [];
}

/**
 * Delete a locally generated AI scene
 */
export async function deleteAiScene(sceneId: string): Promise<boolean> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/scene/${sceneId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch (err) {
    console.warn("Failed to delete AI scene:", err);
    return false;
  }
}

/**
 * Upload custom video (MP4/WebM/MOV) or image from local computer
 */
export async function uploadCustomMedia(file: File): Promise<MediaItem> {
  const { baseUrl, token } = await resolveBackendConnection();
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${baseUrl}/api/media/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Upload failed." }));
    throw new Error(err.detail || `Upload failed (HTTP ${res.status})`);
  }

  const item = (await res.json()) as MediaItem;
  const fullUrl = item.url.startsWith("http") ? item.url : `${baseUrl}${item.url}`;
  const fullThumb = item.thumbnailUrl.startsWith("http")
    ? item.thumbnailUrl
    : `${baseUrl}${item.thumbnailUrl}`;
  return {
    ...item,
    url: fullUrl,
    thumbnailUrl: fullThumb,
  };
}

/**
 * Fetch all custom uploaded media
 */
export async function fetchUploadedMedia(): Promise<MediaItem[]> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/uploaded`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as MediaItem[];
      return data.map((item) => {
        const fullUrl = item.url.startsWith("http") ? item.url : `${baseUrl}${item.url}`;
        const fullThumb = item.thumbnailUrl.startsWith("http")
          ? item.thumbnailUrl
          : `${baseUrl}${item.thumbnailUrl}`;
        return {
          ...item,
          url: fullUrl,
          thumbnailUrl: fullThumb,
        };
      });
    }
  } catch (err) {
    console.warn("Failed to fetch uploaded media:", err);
  }
  return [];
}

/**
 * Delete custom uploaded media
 */
export async function deleteUploadedMedia(mediaId: string): Promise<boolean> {
  try {
    const { baseUrl, token } = await resolveBackendConnection();
    const res = await fetch(`${baseUrl}/api/media/uploaded/${mediaId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch (err) {
    console.warn("Failed to delete uploaded media:", err);
    return false;
  }
}
