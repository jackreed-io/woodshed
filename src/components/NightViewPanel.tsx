import { ReactNode } from 'react';
import { HighwayView, ROAD_LOOKS, TILTS } from './highway';
import { FOCUS_PRESETS } from './highway';
import { More, PicName, Tile, Tiles } from './Pics';

interface Props {
  view: HighwayView;
  onView: (v: HighwayView) => void;
  onClose: () => void;
  /** 'notes' leaves out the keyboard-road options (road look, camera, zoom, beams, dimming). */
  parts?: 'all' | 'notes';
  children?: ReactNode;
  /** Just the controls, for a menu tab (no box, title or close button). */
  bare?: boolean;
}

/** The "View" panel shared by the night views: how the road and its notes look. */
export function NightViewPanel({ view, onView, onClose, parts = 'all', children, bare = false }: Props) {
  const full = parts === 'all';
  const Box = bare ? BareBox : PanelBox;
  const same = (specs: string[] | null) => (specs === null ? !view.focus : !!view.focus && specs.length === view.focus.length && specs.every((x) => (view.focus as string[]).includes(x)));
  const colours: Tile[] = [
    { id: 'chord', label: 'By chord', pic: 'c-chord', on: view.colour === 'chord', onClick: () => onView({ ...view, colour: 'chord', focus: null }), title: 'Every chord has its own colour' },
    ...FOCUS_PRESETS.map((f) => ({ id: f.id, label: f.id === 'all' ? 'By note' : f.label, pic: (f.id === 'chord' ? 'c-chordtones' : `c-${f.id}`) as PicName, on: view.colour === 'job' && same(f.specs), onClick: () => onView({ ...view, colour: 'job', focus: f.specs }), title: f.hint })),
  ];
  const names = view.marks === 'names' || view.marks === 'both';
  const degrees = view.marks === 'degrees' || view.marks === 'both';
  const setMarks = (n: boolean, d: boolean) => onView({ ...view, marks: n && d ? 'both' : n ? 'names' : d ? 'degrees' : 'none' });
  const check = (key: 'zoom' | 'beams' | 'dim', text: string) => (
    <label className="nv-check">
      <input type="checkbox" checked={!!view[key]} onChange={() => onView({ ...view, [key]: !view[key] })} /> {text}
    </label>
  );
  return (
    <Box onClose={onClose}>
      <span className="nv-label">Colours</span>
      <Tiles label="Colours" cols={4} items={colours} />
      <span className="nv-label">On each note</span>
      <Tiles
        label="On each note"
        cols={4}
        items={[
          { id: 'names', label: 'Name', pic: 'k-names', on: names, onClick: () => setMarks(!names, degrees), title: 'Can be on together with the number' },
          { id: 'degrees', label: 'Number', pic: 'k-degrees', on: degrees, onClick: () => setMarks(names, !degrees), title: 'Its place in the chord: 1, 3, 5, 7. Can be on together with the name' },
          { id: 'shapes', label: 'Shape', pic: 'k-shapes', on: view.marks === 'shapes', onClick: () => onView({ ...view, marks: 'shapes' }) },
          { id: 'none', label: 'Nothing', pic: 'k-none', on: view.marks === 'none', onClick: () => onView({ ...view, marks: 'none' }) },
        ]}
      />
      <More>
        {full && (
          <>
            <span className="nv-label">Road</span>
            <Tiles label="Road" items={ROAD_LOOKS.map((l) => ({ id: l.id, label: l.label, pic: `r-${l.id}` as PicName, on: view.look === l.id, onClick: () => onView({ ...view, look: l.id }), title: l.hint }))} />
            <span className="nv-label">Camera</span>
            <Tiles label="Camera" items={TILTS.map((t) => ({ id: t.id, label: t.label, pic: `t-${t.id}` as PicName, on: view.tilt === t.id, onClick: () => onView({ ...view, tilt: t.id }), title: t.hint }))} />
          </>
        )}
        <span className="nv-label">Chord names</span>
        <Tiles
          label="Chord names"
          items={(['road', 'side', 'off'] as const).map((m) => ({ id: m, label: m === 'road' ? 'Above' : m === 'side' ? 'Beside' : 'Hidden', pic: `cn-${m}` as PicName, on: view.chordNames === m, onClick: () => onView({ ...view, chordNames: m }) }))}
        />
        <span className="nv-label">Call the high colours</span>
        <div className="nv-row">
          <button className={!view.steps ? 'on' : ''} onClick={() => onView({ ...view, steps: false })} title="Named as extensions over the chord">
            9 · 11 · 13
          </button>
          <button className={view.steps ? 'on' : ''} onClick={() => onView({ ...view, steps: true })} title="Named as plain scale steps">
            2 · 4 · 6
          </button>
        </div>
        {full && (
          <>
            {check('zoom', 'Zoom to the keys this tune uses')}
            {check('beams', 'Landing beams to the next chord')}
            {check('dim', "Dim the keys you don't need")}
          </>
        )}
      </More>
      {children}
    </Box>
  );
}

function PanelBox({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div className="night-view" role="dialog" aria-label="View options">
      <div className="nv-head">
        <b>View</b>
        <button onClick={() => onClose()} aria-label="Close view options">
          ✕
        </button>
      </div>
      {children}
    </div>
  );
}

function BareBox({ children }: { onClose: () => void; children: ReactNode }) {
  return <div className="nm-look">{children}</div>;
}
