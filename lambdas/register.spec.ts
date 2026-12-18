import type { PutItemCommandOutput } from "@aws-sdk/client-dynamodb"
import type { SendEmailCommand, SendEmailCommandOutput } from "@aws-sdk/client-ses"
import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"
import type { APIGatewayProxyEventV2 } from "aws-lambda"
import type { RegisterDependencies } from "./register.ts"

process.env.EMAILS_TABLE_NAME = "emails-table"
process.env.REGISTRATIONS_TABLE_NAME = "registrations-table"

const { registerHandler } = await import("./register.ts")

const sentEmails: SendEmailCommand[] = []

const byToken = mock.fn(async ({ email }: { email: string }) => ({
  email,
  name: "Alex Doe",
}))

const dbSend = mock.fn(async (): Promise<PutItemCommandOutput> => ({}) as PutItemCommandOutput)

const sesSend = mock.fn(
  async (command: SendEmailCommand): Promise<SendEmailCommandOutput> => {
    sentEmails.push(command)
    return {} as SendEmailCommandOutput
  },
)

const handler = registerHandler({
  registrationsTableName: "registrations-table",
  byToken: byToken as unknown as RegisterDependencies["byToken"],
  db: { send: dbSend } as unknown as RegisterDependencies["db"],
  ses: { send: sesSend } as unknown as RegisterDependencies["ses"],
})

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

describe("register handler confirmation email", () => {
  it("sends the registration details and returns a 201 response", async () => {
    const result = await handler({
      body: JSON.stringify({
        email: "alex@example.com",
        code: "123456",
        name: "Alex Doe",
        pronouns: "they/them",
      }),
      headers: { origin: "https://codefreeze.fi" },
    } as unknown as APIGatewayProxyEventV2)

    assert.equal((result as { statusCode: number }).statusCode, 201)

    const [email] = sentEmails
    assert.ok(email !== undefined, "expected a confirmation email to be sent")
    const text = email.input.Message?.Body?.Text?.Data ?? ""
    assert.ok(text.includes("Email: alex@example.com"), text)
    assert.ok(text.includes("Name: Alex Doe"), text)
    assert.ok(text.includes("Pronouns: they/them"), text)
  })
})
