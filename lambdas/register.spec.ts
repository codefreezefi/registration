import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { APIGatewayProxyEventV2 } from "aws-lambda"

process.env.EMAILS_TABLE_NAME = "emails-table"
process.env.REGISTRATIONS_TABLE_NAME = "registrations-table"

const { handler } = await import("./register.ts")

const statusCode = async (body: string): Promise<number> => {
  const result = await handler({
    body,
    headers: { origin: "https://codefreeze.fi" },
  } as unknown as APIGatewayProxyEventV2)
  return (result as { statusCode: number }).statusCode
}

describe("register handler validation", () => {
  it("rejects a body that is null", async () => {
    assert.equal(await statusCode("null"), 400)
  })

  it("rejects a body that is an array", async () => {
    assert.equal(await statusCode("[]"), 400)
  })

  it("rejects a body that is a primitive", async () => {
    assert.equal(await statusCode("42"), 400)
  })

  it("rejects a body where the email is not a string", async () => {
    assert.equal(
      await statusCode(JSON.stringify({ email: 123, code: "x" })),
      400,
    )
  })

  it("rejects a body where the code is not a string", async () => {
    assert.equal(
      await statusCode(JSON.stringify({ email: "alex@example.com", code: 123 })),
      400,
    )
  })
})
