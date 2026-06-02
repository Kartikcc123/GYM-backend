const admin = require('firebase-admin');

// Initialize Firebase Admin (Requires serviceAccountKey.json to be placed in config)
// const serviceAccount = require('../config/serviceAccountKey.json');
// admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount)
// });

/**
 * Send Push Notification using Firebase Cloud Messaging
 * @param {String} fcmToken - The device FCM token
 * @param {String} title - Notification Title
 * @param {String} body - Notification Body
 * @param {Object} data - Optional custom data payload
 */
exports.sendNotification = async (fcmToken, title, body, data = {}) => {
    try {
        const message = {
            notification: {
                title,
                body
            },
            data,
            token: fcmToken
        };

        // const response = await admin.messaging().send(message);
        // console.log('Successfully sent message:', response);
        console.log(`[Mock FCM] Sent to ${fcmToken}: ${title} - ${body}`);
        return true;
    } catch (error) {
        console.error('Error sending message:', error);
        return false;
    }
};
