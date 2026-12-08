import { ReactNode } from "react";
import { HighwayView, ROAD_LOOKS, TILTS } from "./highway";

interface Props {
  view: HighwayView;
  onView: (v: HighwayView) => void;
  onClose: () => void;
  /** 'notes' leaves out the keyboard-road options (road look, camera, zoom, beams, dimming). */
  parts?: "all" | "notes";
  children?: ReactNode;
}

/** The "View" panel shared by the night views: how the road and its notes look. */
export function NightViewPanel({
  view,
  onView,
  onClose,
  parts = "all",
  children,
}: Props) {
  const full = parts === "all";
  return (
    <div className="night-view" role="dialog" aria-label="View options">
      <div className="nv-head">
        <b>View</b>
        <button onClick={() => onClose()} aria-label="Close view options">
          ✕
        </button>
      </div>
      {full && (
        <>
          <span className="nv-label">Road</span>
          <div className="nv-row">
            {ROAD_LOOKS.map((l) => (
              <button
                key={l.id}
                className={view.look === l.id ? "on" : ""}
                onClick={() => onView({ ...view, look: l.id })}
                title={l.hint}
              >
                {l.label}
              </button>
            ))}
          </div>
          <span className="nv-label">Camera</span>
          <div className="nv-row">
            {TILTS.map((t) => (
              <button
                key={t.id}
                className={view.tilt === t.id ? "on" : ""}
                onClick={() => onView({ ...view, tilt: t.id })}
                title={t.hint}
              >
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}
      <span className="nv-label">Colour</span>
      <div className="nv-row">
        <button
          className={view.colour === "chord" ? "on" : ""}
          onClick={() => onView({ ...view, colour: "chord" })}
          title="Every chord has its own colour"
        >
          By chord
        </button>
        <button
          className={view.colour === "job" ? "on" : ""}
          onClick={() => onView({ ...view, colour: "job" })}
          title="Root, 3rd and 7th, 5th and each extension always keep the same colour"
        >
          By note job
        </button>
      </div>
      <span className="nv-label">Chord names</span>
      <div className="nv-row">
        {(["road", "side", "off"] as const).map((m) => (
          <button
            key={m}
            className={view.chordNames === m ? "on" : ""}
            onClick={() => onView({ ...view, chordNames: m })}
          >
            {m === "road"
              ? "On the road"
              : m === "side"
                ? "Beside the notes"
                : "Hidden"}
          </button>
        ))}
      </div>
      <span className="nv-label">On each note</span>
      <div className="nv-row">
        {/* Note names and degrees can both be on; shapes or nothing replace them. */}
        {(["names", "degrees", "shapes", "none"] as const).map((m) => {
          const cur = view.marks;
          const names = cur === "names" || cur === "both";
          const degrees = cur === "degrees" || cur === "both";
          const on =
            m === "names" ? names : m === "degrees" ? degrees : cur === m;
          const pick = () => {
            if (m === "shapes" || m === "none")
              return onView({ ...view, marks: m });
            const n = m === "names" ? !names : names;
            const d = m === "degrees" ? !degrees : degrees;
            onView({
              ...view,
              marks: n && d ? "both" : n ? "names" : d ? "degrees" : "none",
            });
          };
          return (
            <button
              key={m}
              className={on ? "on" : ""}
              aria-pressed={on}
              onClick={pick}
            >
              {m === "names"
                ? "Note names"
                : m === "degrees"
                  ? "1 · 3 · 7"
                  : m === "shapes"
                    ? "Shapes"
                    : "Nothing"}
            </button>
          );
        })}
      </div>
      {full && (
        <>
          <label className="nv-check">
            <input
              type="checkbox"
              checked={view.zoom}
              onChange={() => onView({ ...view, zoom: !view.zoom })}
            />{" "}
            Zoom to the keys this tune uses
          </label>
          <label className="nv-check">
            <input
              type="checkbox"
              checked={view.beams}
              onChange={() => onView({ ...view, beams: !view.beams })}
            />{" "}
            Landing beams to the next chord
          </label>
          <label className="nv-check">
            <input
              type="checkbox"
              checked={view.dim}
              onChange={() => onView({ ...view, dim: !view.dim })}
            />{" "}
            Dim the keys you don't need
          </label>
        </>
      )}
      {children}
    </div>
  );
}
