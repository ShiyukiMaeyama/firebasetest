import admin from 'firebase-admin'
import { auth } from '../firebaseConstant'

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
