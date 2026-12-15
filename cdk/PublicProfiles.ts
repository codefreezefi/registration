import type { BaseLayerVersion } from "@bifravst/aws-cdk-lambda-helpers/cdk"
import { PackedLambdaFn } from "@bifravst/aws-cdk-lambda-helpers/cdk"
import {
  Duration,
  aws_dynamodb as DynamoDB,
  aws_lambda_event_sources as EventSources,
  aws_iam as IAM,
  aws_lambda as Lambda,
  RemovalPolicy,
  aws_s3 as S3,
} from "aws-cdk-lib"
import { Construct } from "constructs"
import type { BackendLambdas } from "./lambdas/packBackendLambdas.ts"
import type { Registrations } from "./Registrations.ts"

export class PublicProfiles extends Construct {
  public readonly listPublicProfilesURL: Lambda.IFunctionUrl
  constructor(
    parent: Construct,
    {
      lambdas,
      registrations,
      imageMagickLayer,
      layer,
    }: {
      lambdas: BackendLambdas
      registrations: Registrations
      layer: BaseLayerVersion
      imageMagickLayer: Lambda.ILayerVersion
    },
  ) {
    super(parent, "publicProfiles")

    // This bucket stores the profile images
    const imagesBucket = new S3.Bucket(this, "imagesBucket", {
      publicReadAccess: true,
      removalPolicy: RemovalPolicy.DESTROY,
      blockPublicAccess: {
        blockPublicAcls: false,
        ignorePublicAcls: false,
        restrictPublicBuckets: false,
        blockPublicPolicy: false,
      },
      objectOwnership: S3.ObjectOwnership.OBJECT_WRITER,
    })

    const generateThumbnail = new PackedLambdaFn(
      this,
      "generateThumbnailFn",
      lambdas.generateThumbnail,
      {
        timeout: Duration.seconds(10),
        environment: {
          REGISTRATIONS_TABLE_NAME: registrations.registrationsTable.tableName,
          IMAGES_BUCKET_NAME: imagesBucket.bucketName,
        },
        layers: [layer.layerVersion, imageMagickLayer],
      },
    )

    registrations.registrationsTable.grantWriteData(generateThumbnail.fn)
    imagesBucket.grantWrite(generateThumbnail.fn)

    generateThumbnail.fn.addEventSource(
      new EventSources.DynamoEventSource(registrations.registrationsTable, {
        startingPosition: Lambda.StartingPosition.LATEST,
      }),
    )

    // List public profiles
    const publicProfilesByCodefreezeIndexName = "publicProfilesByCodefreeze"
    registrations.registrationsTable.addGlobalSecondaryIndex({
      indexName: publicProfilesByCodefreezeIndexName,
      partitionKey: {
        name: "codefreeze",
        type: DynamoDB.AttributeType.NUMBER,
      },
      sortKey: {
        name: "id",
        type: DynamoDB.AttributeType.STRING,
      },
      projectionType: DynamoDB.ProjectionType.INCLUDE,
      nonKeyAttributes: [
        "github",
        "homepage",
        "linkedin",
        "mastodon",
        "matrix",
        "name",
        "photoThumbnail",
        "pronouns",
        "publicProfile",
      ],
    })

    const listPublicProfilesFn = new PackedLambdaFn(
      this,
      "listPublicProfilesFn",
      lambdas.listPublicProfiles,
      {
        environment: {
          REGISTRATIONS_TABLE_NAME: registrations.registrationsTable.tableName,
          PUBLIC_PROFILES_BY_CODEFREEZE_INDEX_NAME: publicProfilesByCodefreezeIndexName,
        },
        layers: [layer.layerVersion],
      },
    )

    this.listPublicProfilesURL = listPublicProfilesFn.fn.addFunctionUrl({
      authType: Lambda.FunctionUrlAuthType.NONE,
    })

    registrations.registrationsTable.grantReadData(listPublicProfilesFn.fn)

    // Send notification when profile is published
    const onPublish = new PackedLambdaFn(this, "onPublishFn", lambdas.onPublish, {
      environment: {
        REGISTRATIONS_TABLE_NAME: registrations.registrationsTable.tableName,
        IMAGES_BUCKET_NAME: imagesBucket.bucketName,
      },
      layers: [layer.layerVersion],
      initialPolicy: [
        new IAM.PolicyStatement({
          actions: ["ses:SendEmail"],
          resources: ["*"],
        }),
      ],
    })

    // Only modified registrations that have a Codefreeze edition assigned
    // and whose public profile is not disabled (publicProfile is either true or not set).
    const onPublishFilter = (publicProfile: Record<string, unknown>) =>
      Lambda.FilterCriteria.filter({
        eventName: Lambda.FilterRule.isEqual("MODIFY"),
        dynamodb: {
          NewImage: {
            codefreeze: { N: Lambda.FilterRule.exists() },
            publicProfile,
          },
        },
      })
    onPublish.fn.addEventSource(
      new EventSources.DynamoEventSource(registrations.registrationsTable, {
        startingPosition: Lambda.StartingPosition.LATEST,
        filters: [
          onPublishFilter({ BOOL: Lambda.FilterRule.isEqual(true) }),
          onPublishFilter({ BOOL: Lambda.FilterRule.notExists() }),
        ],
      }),
    )
  }
}
