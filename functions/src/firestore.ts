import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as serviceAccount from './serviceAccountKey.json';
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
  databaseURL: "https://api0-ece5f.firebaseio.com"
});

const db = admin.firestore();

export const addDocument = functions.https.onRequest(async (req, res) => {
    try {
        const data = {
            name: req.body.name,
            age: req.body.age,
            city: req.body.city
        };
        const docRef = await db.collection('users').add(data);
        res.status(200).send(`Document added with ID: ${docRef.id}`);
    } catch (error) {
        console.error("Error adding document: ", error);
        res.status(500).send("Error adding document.");
    }
});