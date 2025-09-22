import admin from 'firebase-admin'
import service from 'clarifai-nodejs-grpc/proto/clarifai/api/service_pb'
import resources from 'clarifai-nodejs-grpc/proto/clarifai/api/resources_pb'
import { StatusCode } from 'clarifai-nodejs-grpc/proto/clarifai/api/status/status_code_pb'
import { V2Client } from 'clarifai-nodejs-grpc/proto/clarifai/api/service_grpc_pb'
import { grpc } from 'clarifai-nodejs-grpc'
import { UserAppIDSet } from 'clarifai-nodejs-grpc/proto/clarifai/api/resources_pb'
import { isTest, remoteConfig } from '../firebaseConstant'
import { ClarifaiTag } from '../shared-camecon/types/clarifaiTag'
import { ModerationTags } from '../shared-camecon/types/moderationTags'

export interface IClarifaiRepository {
  fetchPhotoGeneralTags(photoUrl: string): Promise<ClarifaiTag[]>
  fetchPhotoModerationTags(photoUrl: string): Promise<ModerationTags>
}
/**
 * ClarifaiのAPIを叩くためのRepository
 * 参考：https://github.com/Clarifai/clarifai-nodejs-grpc
 */
export default class ClarifaiRepository implements IClarifaiRepository {
  private generalModelId = 'aaa03c23b3724a16a56b629203edc62c'
  private moderationModelId = 'd16f390eb32cad478c7ae150069bd2c6'
  private clarifai: V2Client
  private metadata: any
  private userAppIdSet: UserAppIDSet

  constructor() {
    this.clarifai = new V2Client(
      'api.clarifai.com',
      grpc.ChannelCredentials.createSsl()
    )
    this.metadata = new grpc.Metadata()
    this.metadata.set('Authorization', `Key ${process.env.CLARIFAI_TOKEN}`)
    this.userAppIdSet = new UserAppIDSet()
    this.userAppIdSet.setUserId(process.env.CLARIFAI_USER_ID as string)
    this.userAppIdSet.setAppId(process.env.CLARIFAI_APP_ID as string)
  }

  async fetchPhotoGeneralTags(photoUrl: string): Promise<ClarifaiTag[]> {
    if (isTest) {
      return []
    }
    const photoTags = await this.fetchModelOutputs({
      photoUrl: photoUrl,
      modelId: this.generalModelId
    })
    return await this.getTagsWithoutNgWords(photoTags)
  }

  // 注意：このモデルは英語でしか動かないので language: en を設定する必要がある
  async fetchPhotoModerationTags(photoUrl: string): Promise<ModerationTags> {
    if (isTest) {
      return {
        safe: 0,
        suggestive: 0,
        explicit: 0,
        gore: 0,
        drug: 0
      }
    }
    const photoTags = await this.fetchModelOutputs({
      photoUrl: photoUrl,
      modelId: this.moderationModelId,
      language: 'en'
    })
    return {
      safe: photoTags.find((tag) => tag.name === 'safe')?.score || 0,
      suggestive:
        photoTags.find((tag) => tag.name === 'suggestive')?.score || 0,
      explicit: photoTags.find((tag) => tag.name === 'explicit')?.score || 0,
      gore: photoTags.find((tag) => tag.name === 'gore')?.score || 0,
      drug: photoTags.find((tag) => tag.name === 'drug')?.score || 0
    }
  }

  private async fetchModelOutputs(payload: {
    photoUrl: string
    modelId: string
    language?: string
  }): Promise<ClarifaiTag[]> {
    const request = new service.PostModelOutputsRequest()
    request.setModelId(payload.modelId)
    request.setUserAppId(this.userAppIdSet)
    request.addInputs(
      new resources.Input().setData(
        new resources.Data().setImage(
          new resources.Image().setUrl(payload.photoUrl)
        )
      )
    )
    if (!!payload.language) {
      request.setModel(
        new resources.Model().setOutputInfo(
          new resources.OutputInfo().setOutputConfig(
            new resources.OutputConfig().setLanguage(payload.language)
          )
        )
      )
    }
    return await new Promise<ClarifaiTag[]>((resolve, reject) => {
      this.clarifai.postModelOutputs(
        request,
        this.metadata,
        (error, response) => {
          if (error) {
            reject(new Error(error.message))
            return
          }

          if (response.getStatus()?.getCode() !== StatusCode.SUCCESS) {
            reject(new Error(`Error: ${response.getStatus()}`))
            return
          }

          const concepts = response
            .getOutputsList()[0]
            .getData()
            ?.getConceptsList()

          if (!concepts) {
            resolve([])
            return
          }

          resolve(
            concepts.map((concept) => {
              return {
                name: concept.getName(),
                score: concept.getValue()
              }
            })
          )
        }
      )
    }).catch((error) => {
      throw error
    })
  }

  private async getTagsWithoutNgWords(
    tags: ClarifaiTag[]
  ): Promise<ClarifaiTag[]> {
    const remoteConfigTemplate = await remoteConfig.getTemplate()
    const ngTagsParameterValue = remoteConfigTemplate.parameters['ngTags']
      .defaultValue as admin.remoteConfig.ExplicitParameterValue
    const ngTags = JSON.parse(ngTagsParameterValue.value) as {
      [key: string]: string
    }
    const sanitizedTags = tags
      .map((tag) =>
        ngTags.hasOwnProperty(tag.name)
          ? {
              name: ngTags[tag.name],
              score: tag.score
            }
          : tag
      )
      .filter((tag) => !!tag.name)
    // 同じタグが複数回入らないようにreduceする、
    return sanitizedTags.reduce(
      (result: ClarifaiTag[], currentTag: ClarifaiTag) => {
        return result.some((tag) => tag.name === currentTag.name)
          ? result
          : [...result, currentTag]
      },
      []
    )
  }
}
