const readPositiveInteger = (value, fallback, name) => {
    if (value === undefined || value === '') return fallback;

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 900) {
        throw new Error(`${name} must be an integer between 1 and 900 seconds`);
    }
    return parsed;
};

const getAwsS3Config = (environment = process.env) => {
    const region = environment.AWS_REGION?.trim();
    // Support the bucket key already present in backend/.env as well as the
    // canonical deployment variable.
    const bucketName = environment.AWS_S3_BUCKET_NAME?.trim() || environment.AWS_BUCKET_NAME?.trim();
    const missing = [];
    if (!region) missing.push('AWS_REGION');
    if (!bucketName) missing.push('AWS_S3_BUCKET_NAME');

    if (missing.length > 0) {
        throw new Error(`Missing AWS S3 environment variables: ${missing.join(', ')}`);
    }

    const accessKeyId = environment.AWS_ACCESS_KEY_ID?.trim();
    const secretAccessKey = environment.AWS_SECRET_ACCESS_KEY?.trim();

    if ((accessKeyId && !secretAccessKey) || (!accessKeyId && secretAccessKey)) {
        throw new Error('AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY must be provided together');
    }

    return Object.freeze({
        region,
        bucketName,
        endpoint: environment.AWS_S3_ENDPOINT?.trim() || undefined,
        forcePathStyle: environment.AWS_S3_FORCE_PATH_STYLE === 'true',
        uploadUrlExpiresIn: readPositiveInteger(
            environment.AWS_S3_UPLOAD_URL_EXPIRES_IN,
            300,
            'AWS_S3_UPLOAD_URL_EXPIRES_IN'
        ),
        downloadUrlExpiresIn: readPositiveInteger(
            environment.AWS_S3_DOWNLOAD_URL_EXPIRES_IN,
            300,
            'AWS_S3_DOWNLOAD_URL_EXPIRES_IN'
        ),
        credentials: accessKeyId
            ? {
                accessKeyId,
                secretAccessKey,
                ...(environment.AWS_SESSION_TOKEN?.trim()
                    ? { sessionToken: environment.AWS_SESSION_TOKEN.trim() }
                    : {})
            }
            : undefined
    });
};

module.exports = { getAwsS3Config };
