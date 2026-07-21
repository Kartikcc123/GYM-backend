const { S3Client } = require('@aws-sdk/client-s3');
const { getAwsS3Config } = require('./awsS3Config');
const S3StorageService = require('./S3StorageService');

const createStorageService = (environment = process.env) => {
    const config = getAwsS3Config(environment);
    const client = new S3Client({
        region: config.region,
        ...(config.endpoint ? { endpoint: config.endpoint } : {}),
        ...(config.credentials ? { credentials: config.credentials } : {}),
        forcePathStyle: config.forcePathStyle
    });

    return new S3StorageService({
        client,
        bucketName: config.bucketName,
        uploadUrlExpiresIn: config.uploadUrlExpiresIn,
        downloadUrlExpiresIn: config.downloadUrlExpiresIn
    });
};

module.exports = { createStorageService };
