import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import prompts from "../docs/evidence/supervised-6ce1c6e/prompts.json";

test("published Groq scorecard matches the frozen browser and provider artifacts", () => {
  const read = (file: string) =>
    JSON.parse(
      readFileSync(
        "docs/evidence/supervised-6ce1c6e/" + file + ".json",
        "utf8",
      ),
    );
  let tokens = 0;
  const reasons = prompts.cases.map(({ id, user }, index) => {
    const provider = read(id + "-provider");
    const review = read(id);
    assert.equal(provider.idx, index + 1);
    assert.equal(provider.status, 200);
    assert.equal(review.id, id);
    assert.equal(review.unchanged, true);
    assert.deepEqual(review.before, review.after);
    assert.deepEqual(review.quota, { used: index + 1, active: false });
    assert.ok(provider.observations.length);
    for (const observation of provider.observations)
      assert.ok(user.sources.note.includes(observation.excerpt));
    tokens += provider.tokens.total;
    return review.reason;
  });
  assert.deepEqual(reasons, [
    "validated",
    "validated",
    "validated",
    "partial",
    "validated",
    "evidence",
  ]);
  assert.equal(tokens, 8585);
  assert.deepEqual(read("organizer-provider").diagnostic, ["direction"]);
  assert.deepEqual(read("organizer").analysis.candidates, []);
});
