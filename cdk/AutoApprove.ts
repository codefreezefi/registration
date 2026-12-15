import { PackedLambdaFn } from "@bifravst/aws-cdk-lambda-helpers/cdk"
import {
  Duration,
  aws_lambda_event_sources as EventSources,
  aws_lambda as Lambda,
} from "aws-cdk-lib"
import type { BaseLayerVersion } from "@bifravst/aws-cdk-lambda-helpers/cdk"
import { Construct } from "constructs"
import type { BackendLambdas } from "./lambdas/packBackendLambdas.ts"
import { participantsByCodefreezeIndexName } from "./ParticipantsList.ts"
import type { Registrations } from "./Registrations.ts"

/**
 * Runs as a post-registration hook: when a new registration is stored, it is
 * checked whether the email address was a participant of a previous Codefreeze
 * conference. If so, the registration is approved by assigning the current
 * Codefreeze edition to it.
 */
export class AutoApprove extends Construct {
  constructor(
    parent: Construct,
    {
      lambdas,
      registrations,
      layer,
    }: {
      lambdas: BackendLambdas
      registrations: Registrations
      layer: BaseLayerVersion
    },
  ) {
    super(parent, "autoApprove")

    const autoApproveFn = new PackedLambdaFn(this, "autoApproveFn", lambdas.autoApprove, {
      timeout: Duration.seconds(30),
      environment: {
        REGISTRATIONS_TABLE_NAME: registrations.registrationsTable.tableName,
        PARTICIPANTS_BY_CODEFREEZE_INDEX_NAME: participantsByCodefreezeIndexName,
      },
      layers: [layer.layerVersion],
    })

    autoApproveFn.fn.addEventSource(
      new EventSources.DynamoEventSource(registrations.registrationsTable, {
        startingPosition: Lambda.StartingPosition.LATEST,
        batchSize: 10,
        filters: [
          Lambda.FilterCriteria.filter({
            eventName: Lambda.FilterRule.isEqual("INSERT"),
            dynamodb: {
              NewImage: {
                email: { S: Lambda.FilterRule.exists() },
                codefreeze: { N: Lambda.FilterRule.notExists() },
              },
            },
          }),
        ],
      }),
    )

    registrations.registrationsTable.grantReadData(autoApproveFn.fn)
    registrations.registrationsTable.grantWriteData(autoApproveFn.fn)
  }
}
