import { resilient } from "./cascade";
import { ADVICE_MS } from "./rollout";
self.onmessage = ({ data }) =>
  postMessage({ id: data.id, result: resilient(data.s, ADVICE_MS) });
