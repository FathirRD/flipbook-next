export type StorageObject = {
  path: string
  url: string
}

export type StorageClient = {
  putObject: (path: string, body: Blob | Buffer) => Promise<StorageObject>
  putJSON: (path: string, value: unknown) => Promise<StorageObject>
  getPublicUrl: (path: string) => string
}

// Static-first placeholder client for the starter. In production this would wrap
// S3/R2/MinIO with public, immutable URLs.
export const staticStorageClient: StorageClient = {
  async putObject(path) {
    return { path, url: path }
  },
  async putJSON(path) {
    return { path, url: path }
  },
  getPublicUrl(path) {
    return path
  },
}
