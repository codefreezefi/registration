import type { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import { ConditionalCheckFailedException, UpdateItemCommand } from "@aws-sdk/client-dynamodb"
import { ConflictError } from "./ConflictError.ts"
import { InternalError } from "./InternalError.ts"

export const registerEmailToken =
  ({ db, TableName }: { db: DynamoDBClient; TableName: string }) =>
  async ({
    email,
    name,
    code,
  }: {
    email: string
    name: string
    code: string
  }): Promise<{ error: Error } | { success: true }> => {
    try {
      // Expires in 5 Minutes
      const expires = new Date(Date.now() + 5 * 60 * 1000)
      // Rerequest after 1 Minute
      const rerequestAfter = new Date(Date.now() + 1 * 60 * 1000)
      await db.send(
        new UpdateItemCommand({
          TableName,
          Key: {
            email: {
              S: email.toLowerCase(),
            },
          },
          UpdateExpression:
            "SET #code = :code, #ttl = :ttl, #rerequestAfter = :rerequestAfter, #name = :name",
          ConditionExpression:
            "attribute_not_exists(email) OR #ttl < :now OR #rerequestAfter < :now",
          ExpressionAttributeNames: {
            "#code": "code",
            "#ttl": "ttl",
            "#rerequestAfter": "rerequestAfter",
            "#name": "name",
          },
          ExpressionAttributeValues: {
            ":code": {
              S: code,
            },
            ":name": {
              S: name,
            },
            ":ttl": {
              N: `${Math.floor(expires.getTime() / 1000)}`,
            },
            ":rerequestAfter": {
              N: `${Math.floor(rerequestAfter.getTime() / 1000)}`,
            },
            ":now": {
              N: `${Math.floor(Date.now() / 1000)}`,
            },
          },
        }),
      )

      return { success: true }
    } catch (error) {
      if ((error as Error).name === ConditionalCheckFailedException.name)
        return {
          error: new ConflictError(`Login requests for '${email}' already exists.`),
        }
      console.error(error)
      return { error: new InternalError() }
    }
  }
