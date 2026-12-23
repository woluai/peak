// Peak — what you can do with a finished workout: the same menu on its card and on its page.

import { usePeak } from "../store";
import { routineFrom } from "../engine/workoutDraft";
import { EllipsisMenu, type MenuAction } from "./Menu";

export function SessionMenu({ id, title }: { id: string; title: string }) {
  const s = usePeak();
  const session = s.data.sessions.find((x) => x.id === id);
  if (!session) return null;
  const lifts = session.entries.length > 0;
  const actions: MenuAction[] = [
    ...(lifts ? [
      ...(s.activeSession ? [] : [{ label: "Do it again", onClick: () => { s.set({ sessionDetailId: null }); s.startSession({ from: session }); } }]),
      { label: "Save as a routine", onClick: () => { s.set({ sessionDetailId: null }); s.openRoutineEditor(null, { name: session.title, exercises: routineFrom(session.entries, s.restFor) }); } },
    ] : []),
    { label: "Edit", onClick: () => s.set({ sessionEditId: id }) },
    { label: "Delete", danger: true, onClick: () => s.removeSession(id) },
  ];
  return <EllipsisMenu label={`Options for ${title}`} actions={actions} />;
}
