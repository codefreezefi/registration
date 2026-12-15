import { QueryCommand, type DynamoDBClient } from "@aws-sdk/client-dynamodb"
import { type NativeAttributeValue, unmarshall } from "@aws-sdk/util-dynamodb"

export const listProfilesForYear =
  ({
    db,
    RegistrationsTableName,
    IndexName,
  }: {
    db: DynamoDBClient
    RegistrationsTableName: string
    IndexName: string
  }): ((year: number) => Promise<Record<string, NativeAttributeValue>[]>) =>
  async (year: number): Promise<Record<string, NativeAttributeValue>[]> => {
    const { Items } = await db.send(
      new QueryCommand({
        TableName: RegistrationsTableName,
        IndexName,
        KeyConditionExpression: "#codefreeze = :codefreeze",
        ExpressionAttributeNames: {
          "#codefreeze": "codefreeze",
        },
        ExpressionAttributeValues: {
          ":codefreeze": {
            N: year.toString(),
          },
        },
      }),
    )

    return Items?.map((Item) => unmarshall(Item)) ?? []
  }
