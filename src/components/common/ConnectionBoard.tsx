import { ArrowUpRight, Check, ContactRound, MousePointer2, QrCode, Sparkles } from 'lucide-react';

/** An illustrative product board; deliberately distinct from live workspace data. */
export function ConnectionBoard() {
  return (
    <div className="connection-board" aria-label="Illustration of a digital card connecting your team, events, and contacts">
      <div className="board-toolbar"><span className="brand-mark w-7 h-7">H</span><span>Your next connection starts here</span><span className="board-preview">Illustration</span></div>
      <div className="board-content">
        <div className="board-note board-note-yellow"><Sparkles size={22} /><p>Big ideas.<br />Real connections.</p><span>Made to be shared ↗</span></div>
        <div className="board-profile">
          <div className="board-profile-cover"><span>HELLO, WORLD</span><ArrowUpRight size={22} /></div>
          <div className="board-profile-body"><div className="board-avatar"><ContactRound size={30} /></div><h3>Your name. Your story.</h3><p>One link to everything you do.</p><div className="board-profile-bottom"><span>Let’s connect <ArrowUpRight size={13} /></span><QrCode size={36} aria-hidden="true" /></div></div>
        </div>
        <div className="board-note board-note-teal"><span className="board-note-label">FROM HELLO TO WHAT’S NEXT</span><p>A tap.<br />A new possibility.</p><span className="board-check"><Check size={16} /> Contact saved</span></div>
        <div className="board-cursor"><MousePointer2 size={24} fill="currentColor" /><span>Your team</span></div>
      </div>
    </div>
  );
}
