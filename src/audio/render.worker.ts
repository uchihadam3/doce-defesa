/**
 * Render worker: synthesises instrument zones and SFX off the main thread. Bundled inline
 * (Vite `?worker&inline`) so it also works in the single-file offline build.
 */
import { runTask, type Task } from './tasks';

interface Req {
  id: number;
  task: Task;
}

const post = (msg: unknown, transfer: Transferable[]): void => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(msg, transfer);

self.onmessage = (e: MessageEvent<Req>): void => {
  const { id, task } = e.data;
  try {
    const res = runTask(task);
    const tr: Transferable[] = [];
    for (const r of res) {
      tr.push(r.data.buffer);
      if (r.right) tr.push(r.right.buffer);
    }
    post({ id, ok: true, res }, tr);
  } catch (err) {
    post({ id, ok: false, error: String(err) }, []);
  }
};
