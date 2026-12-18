import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"
import type { APIGatewayProxyEventV2 } from "aws-lambda"

process.env.EMAILS_TABLE_NAME ??= "emails"
process.env.REGISTRATIONS_TABLE_NAME ??= "registrations"

const dynamoCommands: unknown[] = []
const sesCommands: unknown[] = []

mock.module("@aws-sdk/client-dynamodb", {
  namedExports: {
    DynamoDBClient: class {
      async send(command: unknown): Promise<unknown> {
        dynamoCommands.push(command)
        return {}
      }
    },
    PutItemCommand: class {
      input: unknown
      constructor(input: unknown) {
        this.input = input
      }
    },
  },
})

mock.module("@aws-sdk/client-ses", {
  namedExports: {
    SESClient: class {
      async send(command: unknown): Promise<unknown> {
        sesCommands.push(command)
        return {}
      }
    },
    SendEmailCommand: class {
      input: unknown
      constructor(input: unknown) {
        this.input = input
      }
    },
  },
})

mock.module("./getEmailByToken.ts", {
  namedExports: {
    getEmailByToken:
      () =>
      async (): Promise<{ name: string }> => ({
        name: "Alex Doe",
      }),
  },
})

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

describe("register handler", () => {
  it("stores the registration and sends a confirmation email for a valid email and code", async () => {
    dynamoCommands.length = 0
    sesCommands.length = 0

    const res = await invoke(
      JSON.stringify({
        email: "alex@example.com",
        code: "123456",
        name: "Alex Doe",
        pronouns: "they/them",
      }),
    )

    assert.equal(res.statusCode, 201)
    assert.equal(dynamoCommands.length, 1)
    assert.equal(sesCommands.length, 1)

    const { body } = res as { body?: string }
    const { id } = JSON.parse(body ?? "{}") as { id?: string }
    assert.equal(typeof id, "string")

    const email = sesCommands[0] as {
      input: { Message: { Body: { Text: { Data: string } } } }
    }
    assert.match(email.input.Message.Body.Text.Data, /Name: Alex Doe/)
    assert.match(email.input.Message.Body.Text.Data, /Pronouns: they\/them/)
  })
})
