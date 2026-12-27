import { expect, test } from "bun:test";
import { said, unconfirmed } from "./wolu";

test("what Wolu says lands where it can be fixed", () => {
  expect(said({ status: 0, message: "" }).action).toBe("retry");
  expect(said({ status: 429, message: "Too many requests" }).action).toBeUndefined();
  expect(said({ status: 500, message: "password_hash column missing" })).toEqual({ message: "Wolu can't reach its server. Try again shortly.", action: "retry" });
  expect(said({ status: 400, message: "Invalid login credentials" }).field).toBe("password");
  expect(said({ status: 400, message: "User already registered" })).toMatchObject({ field: "email", action: "signin" });
  expect(said({ status: 422, message: '{\n  "property": "/password",\n  "message": "Expected string length…"' })).toEqual({ field: "password", message: "Use at least 6 characters." });
  expect(said({ status: 422, message: '{ "property": "/first_name" }' }).message).toBe("Something went wrong. Try again.");
  expect(said({ status: 400, message: "" }).message).toBe("Something went wrong. Try again.");
  expect(unconfirmed({ status: 403, message: "Please confirm your email address before signing in." })).toBe(true);
  expect(unconfirmed({ status: 400, message: "Invalid login credentials" })).toBe(false);
});
