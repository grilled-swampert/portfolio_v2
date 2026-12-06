import { useState } from "react";
import emailjs from "@emailjs/browser";
import LetterIcon from "~icons/solar/letter-linear";
import { person } from "../content";
import SplitText from "./SplitText";

const SERVICE = import.meta.env.VITE_EMAIL_SERVICE_ID;
const TEMPLATE = import.meta.env.VITE_EMAIL_TEMPLATE_ID;
const PUBLIC_KEY = import.meta.env.VITE_EMAIL_USER_ID;
const formReady = Boolean(SERVICE && TEMPLATE && PUBLIC_KEY);

const field =
  "mt-2 w-full rounded-2xl border border-stem/25 bg-white/60 px-4 py-3 text-stem placeholder:text-stem/45 focus:border-leaf focus:outline-none";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setStatus("sending");
    try {
      await emailjs.send(
        SERVICE,
        TEMPLATE,
        { from_name: form.name, reply_to: form.email, message: form.message },
        { publicKey: PUBLIC_KEY }
      );
      setForm({ name: "", email: "", message: "" });
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="bg-rib/40">
      <div className="wrap grid gap-12 py-20 sm:py-28 md:grid-cols-2">
        <div>
          <SplitText id="contact-title" className="text-5xl font-semibold sm:text-6xl" text="Say hello" />
          <p className="mt-5 max-w-measure text-lg">
            I&rsquo;m open to full-time roles and interesting projects. Email
            is fastest.
          </p>
          <a
            href={`mailto:${person.email}`}
            className="mt-6 inline-flex items-center gap-2 break-all font-display text-xl font-semibold text-leaf underline underline-offset-4 hover:text-stem sm:text-2xl"
          >
            <LetterIcon aria-hidden="true" className="h-6 w-6 shrink-0" />
            {person.email}
          </a>
        </div>

        {formReady ? (
          <form onSubmit={submit} className="space-y-5" noValidate={false}>
            <label className="block">
              Your name
              <input name="name" required autoComplete="name" value={form.name} onChange={update} className={field} />
            </label>
            <label className="block">
              Your email
              <input name="email" type="email" required autoComplete="email" value={form.email} onChange={update} className={field} />
            </label>
            <label className="block">
              Message
              <textarea name="message" required rows={5} value={form.message} onChange={update} className={`${field} resize-y`} />
            </label>
            <button
              type="submit"
              disabled={status === "sending"}
              className="btn bg-stem text-heart hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
            >
              {status === "sending" ? "Sending…" : "Send message"}
            </button>
            <p role="status" className="min-h-[1.5em]">
              {status === "sent" && "Message sent. I'll reply by email."}
              {status === "error" &&
                `The message didn't send. Try again, or email ${person.email} directly.`}
            </p>
          </form>
        ) : (
          <p className="self-center text-stem/75">
            The contact form isn&rsquo;t connected on this build. Email me at the
            address on the left.
          </p>
        )}
      </div>
    </section>
  );
}
