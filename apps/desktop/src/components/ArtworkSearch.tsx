import { useState, type FormEvent } from "react";
import { uploadCustomMedia, type MediaItem } from "../services/mediaService";

interface Artwork {
  id: number;
  title: string;
  image_id: string;
  artist_title: string | null;
  is_public_domain: boolean;
}

function imageUrl(work: Artwork, width: number) {
  return `https://www.artic.edu/iiif/2/${encodeURIComponent(work.image_id)}/full/${width},/0/default.jpg`;
}

export function ArtworkSearch({ onImport }: { onImport: (item: MediaItem) => void }) {
  const [query, setQuery] = useState("");
  const [works, setWorks] = useState<Artwork[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function search(event: FormEvent) {
    event.preventDefault();
    if (busy || !query.trim()) return;
    setBusy(true);
    setWorks([]);
    setMessage("Searching the collection…");
    try {
      const params = new URLSearchParams({ q: query.trim(), "query[term][is_public_domain]": "true", limit: "12", fields: "id,title,image_id,artist_title,is_public_domain" });
      const response = await fetch(`https://api.artic.edu/api/v1/artworks/search?${params}`, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error();
      const results: Artwork[] = (await response.json()).data;
      const images = results.filter((work) => work.is_public_domain && work.image_id);
      setWorks(images);
      setMessage(images.length ? "" : "No public-domain images found. Try another subject.");
    } catch {
      setMessage("The museum search is unavailable. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function importArtwork(work: Artwork) {
    setBusy(true);
    setMessage("Adding image to your library…");
    try {
      const response = await fetch(imageUrl(work, 843), { signal: AbortSignal.timeout(25000) });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/jpeg")) throw new Error();
      const file = new File([await response.blob()], `AIC_${work.id}_${work.title}.jpg`, { type: "image/jpeg" });
      onImport(await uploadCustomMedia(file));
      setMessage("Image added to your local library.");
    } catch {
      setMessage("Could not import the image. Check the museum and studio connections and retry.");
    } finally {
      setBusy(false);
    }
  }
  return <details className="art-search">
    <summary>Discover artwork</summary>
    <form onSubmit={search}>
      <label htmlFor="art-query">Search the Art Institute of Chicago</label>
      <div><input id="art-query" value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. Harbor at night" maxLength={150} />
      <button disabled={busy || !query.trim()}>Search</button></div>
    </form>
    <p role="status">{message}</p>
    <ul>{works.map(work => <li key={work.id}>
      <img loading="lazy" src={imageUrl(work, 200)} alt="" />
      <div><a href={`https://www.artic.edu/artworks/${work.id}`} target="_blank" rel="noreferrer">{work.title}</a><small>{work.artist_title || "Artist unknown"} · Public domain</small>
      <button disabled={busy} onClick={() => void importArtwork(work)}>Add to library</button></div>
    </li>)}</ul>
  </details>;
}
