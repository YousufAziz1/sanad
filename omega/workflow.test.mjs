import assert from "node:assert/strict";
import { test } from "node:test";
import { app, workflow } from "./workflow.mjs";

const REEL = "Ek aadmi ne sau qatl kiye the. Phir bhi Allah ne use maaf kar diya. Pehle usne ek rahib se poochha, kya meri tauba qubool ho sakti hai? Rahib ne kaha, nahi. Gusse me usne rahib ko bhi maar diya, ye sauwa qatl tha. Phir ek aalim ne kaha, tauba ka darwaza band nahi hai. Apni buri basti chhodo, nek logo ki basti ki taraf chalo. Wo nikal pada. Magar aadhe raaste me maut aa gayi. Rehmat ke farishte aur azaab ke farishte behes karne lage. Allah ne hukm diya, zameen naapo. Wo nek basti se sirf ek baalisht zyada qareeb nikla, aur use maaf kar diya gaya.";

test("omega workflow confirms sau-qatl with source, no false confirm", async () => {
  const run = await app().runWorkflow(workflow, { text: REEL });
  assert.equal(run.status, "succeeded");
  const check = run.steps.find(s => s.nodeId === "check").output.content;
  assert.equal(check.decision, "PUBLISH");
  assert.equal(check.abstained, 0);
  assert.ok(check.confirmed >= 12);
  assert.match(check.story, /Sahih/);
});

test("omega workflow abstains on unsourced claim (HOLD)", async () => {
  const run = await app().runWorkflow(workflow,
    { text: "Rajab ke pehle Jummah ki namaz se saare gunah maaf ho jate hain." });
  const check = run.steps.find(s => s.nodeId === "check").output.content;
  assert.equal(check.decision, "HOLD");
  assert.equal(check.confirmed, 0);
});
