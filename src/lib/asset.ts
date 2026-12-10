/** Public-folder URL that works under any base path (dev, prod, and the hash-routed preview build). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
