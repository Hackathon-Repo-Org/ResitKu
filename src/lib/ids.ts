// Client-generated UUIDs are how retries stay safe (REQ-029, §19 note 3):
// generate once per form, reuse on every retry, regenerate only after success.
// crypto.randomUUID needs HTTPS or localhost (§15).

export function newId(): string {
  return crypto.randomUUID();
}
