import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { APIGatewayProxyEventV2 } from "aws-lambda"

process.env["EMAILS_TABLE_NAME"] = "emails"
process.env["REGISTRATIONS_TABLE_NAME"] = "registrations"

const { handler } = await import("./register.ts")

const eventWithBody = (body: string): APIGatewayProxyEventV2 =>
  ({
    body,
    headers: {
      origin: "https://registration.codefreeze.fi",
    },
  }) as APIGatewayProxyEventV2

describe("register handler request validation", () => {
  it("returns 400 for a JSON array body", async () => {
    const response = await handler(eventWithBody(JSON.stringify([{ email: "alex@example.com" }])))

    assert.equal(response.statusCode, 400)
  })

  it("returns 400 for a JSON null body", async () => {
    const response = await handler(eventWithBody(JSON.stringify(null)))

    assert.equal(response.statusCode, 400)
  })

  it("returns 400 for a primitive JSON body", async () => {
    const response = await handler(eventWithBody(JSON.stringify(42)))

    assert.equal(response.statusCode, 400)
  })

  it("returns 400 for a non-string email", async () => {
    const response = await handler(eventWithBody(JSON.stringify({ email: 42, code: "ABC123" })))

    assert.equal(response.statusCode, 400)
  })

  it("returns 400 for a non-string code", async () => {
    const response = await handler(
      eventWithBody(JSON.stringify({ email: "alex@example.com", code: 42 })),
    )

    assert.equal(response.statusCode, 400)
  })

  it("returns 400 for an email of invalid format", async () => {
    const response = await handler(
      eventWithBody(JSON.stringify({ email: "not-an-email", code: "ABC123" })),
    )

    assert.equal(response.statusCode, 400)
  })
})
