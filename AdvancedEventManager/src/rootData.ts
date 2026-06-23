import { jsonRequest } from './lib/apiClient'

export interface RootLoaderData {
  currentUser: {
    id: string
    name: string
    email: string
  }
}

export const rootLoader = async (): Promise<RootLoaderData> => {
  const currentUser = await jsonRequest<RootLoaderData['currentUser']>(
    '/users/user1',
  ).catch(() => ({
    id: 'user1',
    name: 'John Doe',
    email: 'john@example.com',
  }))

  return { currentUser }
}
