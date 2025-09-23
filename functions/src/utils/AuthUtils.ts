import admin from 'firebase-admin'
import { auth, firestore, UserIdentifier } from '../firebaseConstant'
import { UserAccountInfo } from '../shared-camecon/types/userAccountInfo'
import { UserRepository } from '../useCase/user/UserRepository'
import { UserRecord } from 'firebase-functions/lib/providers/auth'
import BusinessUserRepository from '../repository/businessUserRepository'

// admin.initializeApp()

export async function fetchAllUsers(
  accumulator: admin.auth.UserRecord[],
  pageToken?: string
): Promise<admin.auth.UserRecord[]> {
  const listUserResult = await auth.listUsers(1000, pageToken)
  const allUsers = [...accumulator, ...listUserResult.users]

  if (listUserResult.pageToken) {
    const moreUsers = await fetchAllUsers(allUsers, listUserResult.pageToken)
    return moreUsers
  }

  return allUsers
}

async function transformFoundUser(
  user: UserRecord,
  userRepo: UserRepository,
  bizRepo: BusinessUserRepository
): Promise<UserAccountInfo> {
  const cameconUser = await userRepo.getUserByAuthId(user.uid)
  const bizUser = await bizRepo.getBusinessUserByAuthId(user.uid)
  const bizUsers = await bizRepo.getBusinessIdsByAccessibleAuthId(user.uid)
  const claims = user.customClaims || {} // claimsが存在しない場合に備え、空のオブジェクトをデフォルト値に
  let adminBusinessName = ''
  if (bizUser) {
    adminBusinessName = `※${bizUser?.userId}(${bizUser?.username})`
    if (!claims.stripeRole) {
      adminBusinessName = adminBusinessName + '(No business role)'
    }
  }
  const adminBusiness = (bizUsers || []).map((user) => user.parentBusinessId)

  return {
    email: user.email || '',
    auth_id: user.uid,
    camecon_id: cameconUser?.userId || bizUser?.userId || 'not found', // デフォルト値を設定
    provider: JSON.stringify(user.providerData.map((p) => p.providerId)),
    isAdmin: !!claims.isAdmin,
    business_info: String(adminBusinessName),
    business_ids: adminBusiness
  }
}

function createNotFoundUser(identifier: UserIdentifier): UserAccountInfo {
  if ('email' in identifier) {
    return {
      email: identifier.email,
      auth_id: 'not found',
      camecon_id: '-',
      provider: '-',
      isAdmin: false,
      business_info: '-',
      business_ids: []
    }
  }
  return {
    email: '-',
    auth_id: 'Not found:' + Object.values(identifier)[0],
    camecon_id: '-',
    provider: '-',
    isAdmin: false,
    business_info: '-',
    business_ids: []
  }
}

export async function fetchUsers(
  identifiers: UserIdentifier[]
): Promise<UserAccountInfo[]> {
  // emailが空の場合は、APIを叩かずに空配列を返す
  let listUserResult = await auth.getUsers(identifiers)

  const userRepo = new UserRepository(firestore)

  const bizRepo = new BusinessUserRepository(firestore)

  const foundUsers: UserAccountInfo[] = []
  const notFoundUsers: UserAccountInfo[] = []
  for (const user of listUserResult.users) {
    foundUsers.push(await transformFoundUser(user, userRepo, bizRepo))
  }

  for (const id of listUserResult.notFound) {
    if ('uid' in id) {
      const usr = await bizRepo.getBusinessUserByUserId(id.uid)
      if (usr) {
        const usrRes2 = await auth.getUsers([{ uid: usr.authId }])
        for (const user of usrRes2.users) {
          foundUsers.push(await transformFoundUser(user, userRepo, bizRepo))
        }
        for (const id of usrRes2.notFound) {
          notFoundUsers.push(createNotFoundUser(id))
        }
        continue
      }
    }
    notFoundUsers.push(createNotFoundUser(id))
  }

  return [...foundUsers, ...notFoundUsers]
}

export async function toggleUserAdminStatus(authId: string): Promise<boolean> {
  var user = await auth.getUser(authId)
  const currentStatus = user.customClaims?.isAdmin === true
  await auth.setCustomUserClaims(authId, { isAdmin: !currentStatus })
  user = await auth.getUser(authId)
  return user.customClaims?.isAdmin
}
