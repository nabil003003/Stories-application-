import { useEffect, useState, type FormEvent } from "react";
import { Laptop, Link2, WifiOff } from "lucide-react";

type ConnectionStatus = "checking" | "connected" | "unpaired" | "offline";

export function PhoneConnection() {
  const [status, setStatus] = useState<ConnectionStatus>("checking");
  const [isPairing, setIsPairing] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function checkConnection() {
      try {
        const response = await fetch("/phone/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setStatus(response.ok ? "connected" : response.status === 401 ? "unpaired" : "offline");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("offline");
      }
    }
    void checkConnection();
    const timer = window.setInterval(checkConnection, 20_000);
    window.addEventListener("online", checkConnection);
    window.addEventListener("offline", checkConnection);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", checkConnection);
      window.removeEventListener("offline", checkConnection);
    };
  }, []);

  async function pair(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/phone/pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      if (!response.ok) {
        setError(response.status === 401 ? "Check the pairing code shown on your PC." : "Could not pair. Check the address and try again.");
        return;
      }
      window.location.reload();
    } catch {
      setError("Could not reach your PC. Check that the phone server is running.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="phone-connection" aria-label="PC connection">
      <div className="phone-connection-row">
        {status === "offline" ? <WifiOff size={16} aria-hidden="true" /> : <Laptop size={16} aria-hidden="true" />}
        <span role="status">
          {status === "connected" && "Connected to PC"}
          {status === "offline" && "PC unavailable · Draft stays on this phone"}
          {status === "unpaired" && "Pair with your PC for voices and export"}
          {status === "checking" && "Checking PC connection…"}
        </span>
        {status === "unpaired" && (
          <button type="button" aria-expanded={isPairing} aria-controls="phone-pairing" onClick={() => setIsPairing(!isPairing)}>
            <Link2 size={16} aria-hidden="true" />
            {isPairing ? "Close" : "Pair"}
          </button>
        )}
      </div>
      {status === "unpaired" && isPairing && (
        <form id="phone-pairing" className="phone-pairing" onSubmit={pair}>
          <label htmlFor="phone-pairing-code">Pairing code from your PC</label>
          <input
            id="phone-pairing-code"
            type="password"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={code}
            maxLength={128}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          <button type="submit" disabled={busy || !code.trim()}>{busy ? "Pairing…" : "Connect"}</button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}
