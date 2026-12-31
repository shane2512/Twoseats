"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EventLookup() {
  const [id, setId] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  return <section className="panel stack"><h2>Join by code</h2>
    <p>Enter the event ID shared by your organizer.</p>
    <form className="fields" onSubmit={event => {
      event.preventDefault();
      const value = id.trim().toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(value)) { setError("Enter a 64-character event ID."); return; }
      router.push("/events/" + value);
    }}>
      <label htmlFor="event-id">Event ID</label>
      <input id="event-id" placeholder="Paste the 64-character ID" required autoComplete="off" value={id} onChange={event => {setId(event.target.value); setError("");}} aria-describedby={error ? "id-error" : undefined} />
      {error && <p id="id-error" role="alert">{error}</p>}
      <button type="submit">Open event</button>
    </form>
  </section>;
}
