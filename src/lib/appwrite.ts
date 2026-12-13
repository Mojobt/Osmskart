import { Account, Client, Databases, Storage } from 'appwrite';

export const appwriteConfig = {
  endpoint: (import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1').trim(),
  projectId: (import.meta.env.VITE_APPWRITE_PROJECT_ID || '6b1eb88600045413394f').trim(),
  siteUrl: (import.meta.env.VITE_APPWRITE_SITE_URL || 'https://osmskart.appwrite.network/').trim(),
};

export const appwriteClient = new Client()
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId);

export const appwriteAccount = new Account(appwriteClient);
export const appwriteDatabases = new Databases(appwriteClient);
export const appwriteStorage = new Storage(appwriteClient);

export async function pingAppwrite(): Promise<{ ok: boolean; message: string }> {
  try {
    await appwriteClient.ping();
    return {
      ok: true,
      message: `Connected to Appwrite (${appwriteConfig.projectId}) at ${appwriteConfig.endpoint}`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : 'Unable to reach Appwrite endpoint. Verify Web Platform hostname in Appwrite Console.',
    };
  }
}
