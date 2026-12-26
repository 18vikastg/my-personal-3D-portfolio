import { useRef, useState } from "react";
import { me } from "../story";
import { cleanCompany } from "./useRide";

const env = import.meta.env;
const ready = Boolean(env.VITE_APP_EMAILJS_SERVICE_ID && env.VITE_APP_EMAILJS_TEMPLATE_ID && env.VITE_APP_EMAILJS_PUBLIC_KEY);

/** The last stop. What the visitor types goes on the road sign and the bus. */
export default function Next({ company, setCompany }) {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle");
  const [writing, setWriting] = useState(false);
  const focused = useRef(false);
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const from = company ? `${form.name} (${company})` : form.name;
    if (!ready) {
      const subject = encodeURIComponent(company ? `Next stop: ${company}` : `Hello from ${form.name}`);
      location.href = `mailto:${me.email}?subject=${subject}&body=${encodeURIComponent(`${form.message}\n\n${from}\n${form.email}`)}`;
      return;
    }
    setStatus("sending");
    try {
      const { default: emailjs } = await import("@emailjs/browser");
      await emailjs.send(
        env.VITE_APP_EMAILJS_SERVICE_ID,
        env.VITE_APP_EMAILJS_TEMPLATE_ID,
        { from_name: from, from_email: form.email.trim(), message: form.message.trim() },
        { publicKey: env.VITE_APP_EMAILJS_PUBLIC_KEY }
      );
      setForm({ name: "", email: "", message: "" });
      setWriting(false);
      focused.current = false;
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="next">
      <label className="company">
        Your company
        <input name="company" value={company} onChange={(e) => setCompany(cleanCompany(e.target.value))} maxLength={22} autoComplete="organization" placeholder="Type it here" />
      </label>
      {!writing ? (
        <div className="row">
          <button className="btn" onClick={() => setWriting(true)}>Write to me</button>
          <a className="btn ghost" href={me.resume}>Résumé</a>
        </div>
      ) : (
        <form onSubmit={submit} className="form">
          <label>
            Your name
            <input name="name" value={form.name} onChange={set} required autoComplete="name" ref={(el) => { if (el && !focused.current) { focused.current = true; el.focus({ preventScroll: true }); } }} />
          </label>
          <label>
            Your email
            <input name="email" type="email" value={form.email} onChange={set} required autoComplete="email" />
          </label>
          <label className="wide">
            Message
            <textarea name="message" value={form.message} onChange={set} required rows={2} />
          </label>
          <div className="wide row">
            <button className="btn" disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send message"}</button>
            <a className="btn ghost" href={me.resume}>Résumé</a>
          </div>
        </form>
      )}
      <p role="status" className="note">
        {status === "sent" && "Message sent. I’ll write back to your email."}
        {status === "error" && `That didn’t go through. Please write to ${me.email} instead.`}
      </p>
      {!writing && (
        <ul className="links">
          <li><a href={`mailto:${me.email}`}>{me.email}</a></li>
          {[...me.links, ...(me.code ? [["Site code", me.code]] : [])].map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}
        </ul>
      )}
    </div>
  );
}
