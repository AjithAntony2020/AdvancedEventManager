export interface RootLoaderData {
  currentUser: {
    id: string
    name: string
    email: string
  }
}

export const rootLoader = async (): Promise<RootLoaderData> => ({
  currentUser: {
    id: 'user1',
    name: 'John Doe',
    email: 'john@example.com',
  },
})
