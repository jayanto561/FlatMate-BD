import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanMessage,
  conversationIdFor,
  canRequestSeat,
  seatRequestIdFor,
  otherParticipant,
  MAX_MESSAGE_CHARS,
} from "../shared/src/messaging/messaging-core.ts";

test("conversation ids are deterministic per listing and requester", () => {
  assert.equal(conversationIdFor("room1", "bob"), "room1__bob");
  assert.equal(
    conversationIdFor("room1", "bob"),
    conversationIdFor("room1", "bob"),
  );
});

test("seat request ids stay unique across repeats", () => {
  assert.notEqual(
    seatRequestIdFor("room1", "bob", 1),
    seatRequestIdFor("room1", "bob", 2),
  );
});

test("messages are trimmed, non-empty and capped at 1000 characters", () => {
  assert.equal(cleanMessage("  hi there \n"), "hi there");
  assert.equal(cleanMessage("a\u0000b"), "ab");
  assert.throws(() => cleanMessage("   "), /Write a message/);
  assert.throws(() => cleanMessage(42), /Write a message/);
  assert.throws(
    () => cleanMessage("x".repeat(MAX_MESSAGE_CHARS + 1)),
    /under 1000/,
  );
  assert.equal(
    cleanMessage("x".repeat(MAX_MESSAGE_CHARS)).length,
    MAX_MESSAGE_CHARS,
  );
});

test("finds the other participant", () => {
  assert.equal(otherParticipant(["alice", "bob"], "bob"), "alice");
  assert.equal(otherParticipant(["alice"], "alice"), undefined);
});

test("seat requests need an approved listing, another user, and 1 to 5 free seats", () => {
  const base = {
    listingStatus: "approved",
    authorUid: "alice",
    requesterUid: "bob",
    seats: 1,
    available: 2,
  };
  assert.doesNotThrow(() => canRequestSeat(base));
  assert.throws(
    () => canRequestSeat({ ...base, listingStatus: "pending" }),
    /not open/,
  );
  assert.throws(
    () => canRequestSeat({ ...base, requesterUid: "alice" }),
    /your own/,
  );
  assert.throws(() => canRequestSeat({ ...base, seats: 0 }), /between 1 and 5/);
  assert.throws(() => canRequestSeat({ ...base, seats: 6 }), /between 1 and 5/);
  assert.throws(
    () => canRequestSeat({ ...base, seats: 3, available: 2 }),
    /Not enough/,
  );
});
