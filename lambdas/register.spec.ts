import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { APIGatewayProxyEventV2 } from "aws-lambda"

process.env.EMAILS_TABLE_NAME ??= "emails"
process.env.REGISTRATIONS_TABLE_NAME ??= "registrations"

const { handler } = await import("./register.ts")

const invoke = (body: string | undefined) =>
  handler({
    headers: { origin: "https://example.com" },
    body,
  } as unknown as APIGatewayProxyEventV2)

describe("register handler request body validation", () => {
  it("rejects a JSON array body", async () => {
    const res = await invoke("[]")
    assert.equal(res.statusCode, 400)
  })

  it("rejects a null body", async () => {
    const res = await invoke("null")
    assert.equal(res.statusCode, 400)
  })

  it("rejects a JSON string body", async () => {
    const res = await invoke(JSON.stringify("hello"))
    assert.equal(res.statusCode, 400)
  })

  it("rejects a numeric email", async () => {
    const res = await invoke(JSON.stringify({ email: 123, code: "123456" }))
    assert.equal(res.statusCode, 400)
  })

  it("rejects a numeric code", async () => {
    const res = await invoke(JSON.stringify({ email: "alex@example.com", code: 123456 }))
    assert.equal(res.statusCode, 400)
  })

  it("rejects an invalid email address", async () => {
    const res = await invoke(JSON.stringify({ email: "not-an-email", code: "123456" }))
    assert.equal(res.statusCode, 400)
  })

  it("rejects an invalid code", async () => {
    const res = await invoke(JSON.stringify({ email: "alex@example.com", code: "not-a-code" }))
    assert.equal(res.statusCode, 400)
  })
})
