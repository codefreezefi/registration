import type { AttributeValue } from "@aws-sdk/client-dynamodb"
import {
  ConditionalCheckFailedException,
  DynamoDBClient,
  QueryCommand,
  UpdateItemCommand,
} from "@aws-sdk/client-dynamodb"
import { unmarshall } from "@aws-sdk/util-dynamodb"
import { fromEnv } from "@nordicsemiconductor/from-env"
import type { DynamoDBStreamEvent } from "aws-lambda"
import { Codefreeze } from "../src/codefreeze.ts"

const { RegistrationsTableName, participantsByCodefreezeIndexName } = fromEnv({
  RegistrationsTableName: "REGISTRATIONS_TABLE_NAME",
  participantsByCodefreezeIndexName: "PARTICIPANTS_BY_CODEFREEZE_INDEX_NAME",
})(process.env)

const db = new DynamoDBClient({})

// Registrations have been stored in this system since the 2024 edition.
const firstEdition = 2024

export const handler = async (event: DynamoDBStreamEvent): Promise<void> => {
  console.log(JSON.stringify(event, null, 2))

  for (const Record of event.Records) {
    // Event filter rules ensure these are INSERT events of registrations with
    // an email address but no Codefreeze edition yet (see cdk/AutoApprove.ts).
    const NewRegistration = unmarshall(Record.dynamodb?.NewImage as Record<string, AttributeValue>)
    const { id, email } = NewRegistration
    if (typeof id !== "string" || typeof email !== "string") continue

    try {
      const currentEdition = Codefreeze.start.getFullYear()

      // Skip if this email address is already a participant of the current
      // edition, this also makes repeated stream deliveries a no-op.
      if (await isParticipant({ edition: currentEdition, email })) {
        console.log(
          `${email} is already a participant of ${currentEdition}, not auto-approving registration ${id}.`,
        )
        continue
      }

      for (let edition = currentEdition - 1; edition >= firstEdition; edition--) {
        const participated = await isParticipant({ edition, email })
        if (!participated) continue

        console.log(
          `${email} was a participant of ${edition}, auto-approving registration ${id} by assigning it to ${currentEdition}.`,
        )
        try {
          await db.send(
            new UpdateItemCommand({
              TableName: RegistrationsTableName,
              Key: {
                id: { S: id },
              },
              UpdateExpression: "SET #codefreeze = :codefreeze",
              ConditionExpression: "attribute_not_exists(#codefreeze)",
              ExpressionAttributeNames: {
                "#codefreeze": "codefreeze",
              },
              ExpressionAttributeValues: {
                ":codefreeze": { N: currentEdition.toString() },
              },
            }),
          )
        } catch (error) {
          if (error instanceof ConditionalCheckFailedException) {
            // The registration was approved in the meantime, this is fine.
            console.log(`Registration ${id} already had a Codefreeze edition assigned.`)
          } else {
            throw error
          }
        }
        break
      }
    } catch (error) {
      console.error(`Failed to auto-approve registration ${id}.`)
      console.error(error)
    }
  }
}

const isParticipant = async ({
  edition,
  email,
}: {
  edition: number
  email: string
}): Promise<boolean> => {
  const { Items } = await db.send(
    new QueryCommand({
      TableName: RegistrationsTableName,
      IndexName: participantsByCodefreezeIndexName,
      KeyConditionExpression: "#codefreeze = :codefreeze",
      ExpressionAttributeNames: {
        "#codefreeze": "codefreeze",
      },
      ExpressionAttributeValues: {
        ":codefreeze": { N: edition.toString() },
      },
    }),
  )

  // Email addresses are not normalized on registration, so they are compared
  // case-insensitively here.
  const e = email.toLowerCase()
  return (Items ?? []).some((Item) => {
    const { email: emailOfParticipant } = unmarshall(Item)
    return typeof emailOfParticipant === "string" && emailOfParticipant.toLowerCase() === e
  })
}
