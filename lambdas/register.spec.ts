import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { PutItemCommand } from "@aws-sdk/client-dynamodb"
import { SendEmailCommand } from "@aws-sdk/client-ses"
import type { APIGatewayProxyEventV2 } from "aws-lambda"
import type { RegisterDependencies } from "./register.ts"

process.env["EMAILS_TABLE_NAME"] = "emails"
process.env["REGISTRATIONS_TABLE_NAME"] = "registrations"

const { handler, registerHandler } = await import("./register.ts")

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

  it("returns 400 for a code of invalid format", async () => {
    const response = await handler(
      eventWithBody(JSON.stringify({ email: "alex@example.com", code: "bad-code" })),
    )

    assert.equal(response.statusCode, 400)
  })
})

describe("register handler", () => {
  it("stores the registration and sends the confirmation email including the registration details", async () => {
    const putItems: PutItemCommand[] = []
    const sentEmails: SendEmailCommand[] = []

    const register = registerHandler({
      db: {
        send: async (command: PutItemCommand) => {
          putItems.push(command)
        },
      },
      ses: {
        send: async (command: SendEmailCommand) => {
          sentEmails.push(command)
        },
      },
      byToken: async () => ({ name: "Alex Doe" }),
    } as unknown as RegisterDependencies)

    const response = await register(
      eventWithBody(
        JSON.stringify({
          email: "alex@example.com",
          code: "ABC123",
          name: "Alex Doe",
        }),
      ),
    )

    assert.equal(response.statusCode, 201)
    assert.equal(putItems.length, 1)
    assert.equal(sentEmails.length, 1)
    const emailBody = sentEmails[0]?.input.Message?.Body?.Text?.Data
    assert.ok(
      emailBody?.includes("Name: Alex Doe"),
      `confirmation email does not include the registration details: ${emailBody}`,
    )
  })

  it("returns 400 and stores nothing when email verification fails", async () => {
    const putItems: PutItemCommand[] = []
    const sentEmails: SendEmailCommand[] = []

    const register = registerHandler({
      db: {
        send: async (command: PutItemCommand) => {
          putItems.push(command)
        },
      },
      ses: {
        send: async (command: SendEmailCommand) => {
          sentEmails.push(command)
        },
      },
      byToken: async () => ({ error: "invalid token" }),
    } as unknown as RegisterDependencies)

    const response = await register(
      eventWithBody(JSON.stringify({ email: "alex@example.com", code: "ABC123" })),
    )

    assert.equal(response.statusCode, 400)
    assert.equal(putItems.length, 0)
    assert.equal(sentEmails.length, 0)
  })
})
