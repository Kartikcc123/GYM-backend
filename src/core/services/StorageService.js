/**
 * Storage port used by the application layer.
 *
 * Infrastructure adapters must implement this contract without exposing an
 * AWS-specific client to business logic.
 */
class StorageService {
    async createPresignedUploadUrl(_options) {
        throw new Error('createPresignedUploadUrl must be implemented');
    }

    async createPresignedDownloadUrl(_options) {
        throw new Error('createPresignedDownloadUrl must be implemented');
    }

    async deleteObject(_options) {
        throw new Error('deleteObject must be implemented');
    }

    async getObjectMetadata(_options) {
        throw new Error('getObjectMetadata must be implemented');
    }

}

module.exports = StorageService;
