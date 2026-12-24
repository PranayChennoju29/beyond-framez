"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { MessageCircleMore } from "lucide-react";
import s from "./chat.module.css";
import { useCampaign } from "./saveLead";
import { directChat } from "./whatsapp";

const ProjectChat = dynamic(() => import("./ProjectChat"), {
  loading: () => <a className={s.direct} href={directChat} target="_blank" rel="noopener noreferrer">Chat directly on WhatsApp</a>,
});

export default function ChatLauncher() {
  useCampaign();
  const dialog = useRef<HTMLDialogElement>(null);
  const [started, setStarted] = useState(false);
  const [open, setOpen] = useState(false);

  // Keep the composer inside the visible viewport when a phone keyboard opens.
  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = dialog.current;
    if (!viewport || !panel || !open) return;
    function resize() {
      if (!viewport || !panel) return;
      const bottom = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      panel.style.setProperty("--visible", viewport.height + "px");
      panel.style.setProperty("--keyboard", bottom + "px");
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [open]);
  return (
    <>
      <button type="button" className={s.launch} aria-label="Open WhatsApp project chat"
        aria-haspopup="dialog" aria-expanded={open}
        onClick={() => { setStarted(true); setOpen(true); dialog.current?.showModal(); }}>
        <span>Chat with us</span>
        <MessageCircleMore size={28} strokeWidth={1.9} />
      </button>
      <dialog ref={dialog} aria-label="Beyond Framez project chat" className={s.dialog}
        onClose={() => setOpen(false)}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        {started && <ProjectChat close={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}
