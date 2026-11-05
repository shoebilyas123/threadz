import { randomUUID } from 'node:crypto';
import {
  BlobSASPermissions,
  BlobServiceClient,
  type ContainerClient,
  StorageSharedKeyCredential,
  generateBlobSASQueryParameters,
} from '@azure/storage-blob';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { SAS_TTL_SECONDS } from '@brainstormer/shared';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';

@Injectable()
export class BlobService implements OnModuleInit {
  private readonly client: BlobServiceClient;
  private readonly container: ContainerClient;
  private readonly publicUrl: string | undefined;

  constructor(@Inject(ENV) env: Env) {
    this.client = BlobServiceClient.fromConnectionString(env.AZURE_STORAGE_CONNECTION_STRING);
    this.container = this.client.getContainerClient(env.AZURE_STORAGE_CONTAINER);
    this.publicUrl = env.AZURE_BLOB_PUBLIC_URL?.replace(/\/$/, '');
  }

  private reachableFromBrowser(url: string): string {
    if (!this.publicUrl) return url;
    const serviceUrl = this.client.url.replace(/\/$/, '');
    return url.startsWith(serviceUrl) ? this.publicUrl + url.slice(serviceUrl.length) : url;
  }

  async onModuleInit(): Promise<void> {
    await this.container.createIfNotExists();
  }

  /**
   * Uploads bytes under a fresh, unguessable name.
   * @param userId Owner of the file, used to partition the container.
   * @param body The file contents.
   * @param contentType The verified media type.
   * @returns The blob name to store alongside the File record.
   */
  async upload(userId: string, body: Buffer, contentType: string): Promise<string> {
    const blobName = `${userId}/${randomUUID()}`;
    await this.container
      .getBlockBlobClient(blobName)
      .uploadData(body, { blobHTTPHeaders: { blobContentType: contentType } });
    return blobName;
  }

  /**
   * Builds a short-lived read URL for a blob.
   * @param blobName The stored blob name.
   * @returns A URL that expires after SAS_TTL_SECONDS.
   */
  signedUrl(blobName: string): string {
    const blob = this.container.getBlockBlobClient(blobName);
    const credential = this.client.credential;

    if (!(credential instanceof StorageSharedKeyCredential)) {
      throw new Error('Blob storage needs a shared key credential to sign URLs');
    }

    const now = Date.now();
    const sas = generateBlobSASQueryParameters(
      {
        containerName: this.container.containerName,
        blobName,
        permissions: BlobSASPermissions.parse('r'),
        startsOn: new Date(now - 60_000),
        expiresOn: new Date(now + SAS_TTL_SECONDS * 1000),
      },
      credential,
    );

    return `${this.reachableFromBrowser(blob.url)}?${sas.toString()}`;
  }

  /**
   * Deletes a blob, ignoring one that is already gone.
   * @param blobName The stored blob name.
   */
  async remove(blobName: string): Promise<void> {
    await this.container.getBlockBlobClient(blobName).deleteIfExists();
  }
}
