const {
    DeleteObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    PutObjectCommand
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const StorageService = require('../../core/services/StorageService');

const MAX_PRESIGNED_URL_LIFETIME_SECONDS = 604800;

class S3StorageService extends StorageService {
    constructor({ client, bucketName, uploadUrlExpiresIn = 900, downloadUrlExpiresIn = 900 }) {
        super();

        if (!client) throw new Error('An S3 client is required');
        if (!bucketName || !bucketName.trim()) throw new Error('An S3 bucket name is required');

        this.client = client;
        this.bucketName = bucketName.trim();
        this.uploadUrlExpiresIn = this.#validateExpiresIn(uploadUrlExpiresIn);
        this.downloadUrlExpiresIn = this.#validateExpiresIn(downloadUrlExpiresIn);
    }

    async createPresignedUploadUrl({ key, contentType, contentLength, metadata, expiresIn, preventOverwrite = true } = {}) {
        const objectKey = this.#validateKey(key);
        const mimeType = this.#validateContentType(contentType);
        const lifetime = this.#validateExpiresIn(expiresIn ?? this.uploadUrlExpiresIn);
        const normalizedMetadata = this.#normalizeMetadata(metadata);
        const normalizedLength = this.#validateContentLength(contentLength);

        const command = new PutObjectCommand({
            Bucket: this.bucketName,
            Key: objectKey,
            ContentType: mimeType,
            ...(preventOverwrite ? { IfNoneMatch: '*' } : {}),
            ...(normalizedLength ? { ContentLength: normalizedLength } : {}),
            ...(normalizedMetadata ? { Metadata: normalizedMetadata } : {})
        });

        return {
            key: objectKey,
            url: await getSignedUrl(this.client, command, { expiresIn: lifetime }),
            expiresIn: lifetime,
            method: 'PUT',
            headers: {
                'Content-Type': mimeType,
                ...(preventOverwrite ? { 'If-None-Match': '*' } : {}),
                ...(normalizedLength ? { 'Content-Length': normalizedLength.toString() } : {})
            }
        };
    }

    async createPresignedDownloadUrl({ key, expiresIn, downloadFileName } = {}) {
        const objectKey = this.#validateKey(key);
        const lifetime = this.#validateExpiresIn(expiresIn ?? this.downloadUrlExpiresIn);

        const command = new GetObjectCommand({
            Bucket: this.bucketName,
            Key: objectKey,
            ...(downloadFileName
                ? { ResponseContentDisposition: this.#contentDisposition(downloadFileName) }
                : {})
        });

        return {
            key: objectKey,
            url: await getSignedUrl(this.client, command, { expiresIn: lifetime }),
            expiresIn: lifetime,
            method: 'GET'
        };
    }

    async deleteObject({ key } = {}) {
        const objectKey = this.#validateKey(key);
        await this.client.send(new DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: objectKey
        }));

        return { key: objectKey, deleted: true };
    }

    async getObjectMetadata({ key } = {}) {
        const objectKey = this.#validateKey(key);
        const result = await this.client.send(new HeadObjectCommand({
            Bucket: this.bucketName,
            Key: objectKey
        }));

        return {
            key: objectKey,
            contentType: result.ContentType,
            contentLength: result.ContentLength,
            etag: result.ETag,
            lastModified: result.LastModified,
            metadata: result.Metadata || {}
        };
    }

    #validateKey(key) {
        if (typeof key !== 'string' || !key.trim()) {
            throw new Error('A non-empty storage object key is required');
        }

        const normalized = key.trim().replace(/\\/g, '/');
        if (normalized.startsWith('/') || normalized.includes('../') || normalized.includes('/..')) {
            throw new Error('Invalid storage object key');
        }
        return normalized;
    }

    #validateContentType(contentType) {
        if (typeof contentType !== 'string' || !contentType.trim()) {
            throw new Error('A content type is required');
        }
        return contentType.trim().toLowerCase();
    }

    #validateExpiresIn(expiresIn) {
        const value = Number(expiresIn);
        if (!Number.isInteger(value) || value < 1 || value > MAX_PRESIGNED_URL_LIFETIME_SECONDS) {
            throw new Error(`Presigned URL lifetime must be between 1 and ${MAX_PRESIGNED_URL_LIFETIME_SECONDS} seconds`);
        }
        return value;
    }

    #validateContentLength(contentLength) {
        if (contentLength === undefined) return undefined;
        const value = Number(contentLength);
        if (!Number.isInteger(value) || value < 1) {
            throw new Error('Content length must be a positive integer');
        }
        return value;
    }

    #normalizeMetadata(metadata) {
        if (metadata === undefined) return undefined;
        if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
            throw new Error('Storage metadata must be an object');
        }

        return Object.fromEntries(
            Object.entries(metadata).map(([name, value]) => [
                name.toLowerCase(),
                String(value)
            ])
        );
    }

    #contentDisposition(fileName) {
        const safeName = String(fileName).replace(/[\r\n"\\]/g, '_');
        return `attachment; filename="${safeName}"`;
    }
}

module.exports = S3StorageService;
