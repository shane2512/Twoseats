"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Events() {
  const [id, setId] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  return <main><h1>Find your event</h1>
    <p>Enter the event ID shared by your organizer. Event listings are being set up.</p>
    <form onSubmit={event => {
      event.preventDefault();
      const value = id.trim().toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(value)) { setError("Enter a 64-character event ID."); return; }
      router.push("/events/" + value);
    }}>
      <label htmlFor="event-id">Event ID</label>
      <input id="event-id" autoComplete="off" value={id} onChange={event => setId(event.target.value)} aria-describedby={error ? "id-error" : undefined} />
      {error && <p id="id-error" role="alert">{error}</p>}
      <button type="submit">Open event</button>
    </form>
  </main>;
}
