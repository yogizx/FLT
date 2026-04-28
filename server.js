import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import admin from 'firebase-admin';
import dotenv from 'dotenv';
import {
  createEmptyMonthlyFormData,
  normalizeMonthlyFormData,
  getMonthKey,
  getMonthLabelFromKey,
  getMonthKeyFromDateString,
  createMonthlyArchiveRecord,
  sortMonthlyReports,
  hasMonthlyContent
} from './src/utils/monthlyData.js';

// Load environment variables
dotenv.config();

// Initialize Firebase Admin
// Service account loaded from environment
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

let firebaseReady = false;
let firestore = null;
try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  firestore = admin.firestore();
  firebaseReady = true;
} catch (error) {
  console.error('Firebase Admin initialization failed. Check your service account key.', error);
}

const app = express();
app.use(cors());
app.use(express.json());

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'yogesh@faithandlifetech.com',
    pass: 'pyeadekzjokzlxym'
  }
});

app.post('/api/send-verification', async (req, res) => {
  if (!firebaseReady) {
    return res.status(503).json({ success: false, message: 'Firebase Admin is not configured correctly.' });
  }

  const { email, fullName } = req.body;

  try {
    // Generate the official Firebase verification link
    const actionCodeSettings = {
      url: 'http://localhost:5173/login', // Redirect after verification
    };
    const verificationLink = await admin.auth().generateEmailVerificationLink(email, actionCodeSettings);

    const mailOptions = {
      from: '"FaithAndLifeTech" <yogesh@faithandlifetech.com>',
      to: email,
      subject: 'Verify your account - FaithAndLifeTech',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            .container { font-family: 'Inter', system-ui, sans-serif; max-width: 600px; margin: auto; padding: 40px 20px; color: #1e293b; background-color: #f8faff; border-radius: 32px; }
            .content { background: white; padding: 40px; border-radius: 24px; box-shadow: 0 10px 40px -10px rgba(79, 70, 229, 0.1); border: 1px solid rgba(79, 70, 229, 0.05); }
            .logo { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.1em; font-size: 14px; margin-bottom: 32px; }
            h1 { font-size: 28px; font-weight: 800; color: #1a237e; margin-bottom: 16px; letter-spacing: -0.02em; }
            p { font-size: 16px; line-height: 1.6; color: #64748b; margin-bottom: 24px; }
            .btn { display: inline-block; background-color: #1a237e; color: white !important; font-weight: 700; padding: 16px 36px; border-radius: 16px; text-decoration: none; font-size: 15px; margin: 8px 0; transition: transform 0.2s; box-shadow: 0 8px 30px rgba(26, 35, 126, 0.25); }
            .footer { text-align: center; margin-top: 32px; color: #94a3b8; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
            .badge { display: inline-block; background: #f0fdf4; color: #16a34a; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 16px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="content">
              <div class="logo">FaithAndLifeTech</div>
              <div class="badge">Security Verification</div>
              <h1>Welcome to Your Sanctuary, ${fullName}</h1>
              <p>To finalize your account and access your dashboard, please verify your email address by clicking the button below.</p>
              <div style="text-align: center; margin: 32px 0;">
                <a href="${verificationLink}" class="btn">Verify Account</a>
              </div>
              <p style="font-size: 13px; color: #94a3b8;">If the button doesn't work, you can copy this link: <br> <span style="word-break: break-all;">${verificationLink}</span></p>
            </div>
            <div class="footer">
              &copy; 2024 FaithAndLifeTech | Powering intentional growth
            </div>
          </div>
        </body>
        </html>
      `
    };

    await transporter.sendMail(mailOptions);
    res.status(200).json({ success: true, message: 'Verification email sent!' });
  } catch (error) {
    console.error('Error sending verification email:', error);
    res.status(500).json({ success: false, message: 'Failed to send verification email' });
  }
});

const normalizeReportsCollection = (reports) => {
  const source = Array.isArray(reports) ? reports : [];
  return sortMonthlyReports(source.filter((report) => report && typeof report === 'object' && report.monthKey));
};

const syncMonthlyReportsForUser = async (uid, referenceDate = new Date()) => {
  const now = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(now.getTime())) {
    throw new Error('Invalid sync date.');
  }

  const currentMonthKey = getMonthKey(now);
  const currentMonthLabel = getMonthLabelFromKey(currentMonthKey);
  const userDataRef = firestore.collection('userData').doc(uid);
  const emptyData = createEmptyMonthlyFormData();

  await firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userDataRef);

    if (!snapshot.exists) {
      transaction.set(userDataRef, {
        ...emptyData,
        activeMonthKey: currentMonthKey,
        activeMonthLabel: currentMonthLabel,
        monthlyReports: [],
        lastUpdated: now.toISOString(),
        isSubmitted: false
      }, { merge: true });
      return;
    }

    const data = snapshot.data() || {};
    const savedMonthKey = data.activeMonthKey || getMonthKeyFromDateString(data.lastUpdated) || currentMonthKey;
    const existingReports = normalizeReportsCollection(data.monthlyReports);

    if (savedMonthKey !== currentMonthKey) {
      const normalizedCurrentData = normalizeMonthlyFormData(data);
      const reportsWithoutCurrent = existingReports.filter((report) => report.monthKey !== savedMonthKey);
      const shouldArchive = hasMonthlyContent(normalizedCurrentData);
      const archivedRecord = createMonthlyArchiveRecord(normalizedCurrentData, savedMonthKey);
      const nextMonthlyReports = shouldArchive
        ? sortMonthlyReports([archivedRecord, ...reportsWithoutCurrent])
        : sortMonthlyReports(reportsWithoutCurrent);

      transaction.set(userDataRef, {
        ...emptyData,
        activeMonthKey: currentMonthKey,
        activeMonthLabel: currentMonthLabel,
        monthlyReports: nextMonthlyReports,
        lastUpdated: now.toISOString(),
        isSubmitted: false
      }, { merge: true });
      return;
    }

    transaction.set(userDataRef, {
      activeMonthKey: currentMonthKey,
      activeMonthLabel: currentMonthLabel,
      monthlyReports: existingReports
    }, { merge: true });
  });

  const finalDoc = await userDataRef.get();
  const finalData = finalDoc.exists ? finalDoc.data() : {};
  return {
    activeMonthKey: finalData.activeMonthKey || currentMonthKey,
    activeMonthLabel: finalData.activeMonthLabel || currentMonthLabel,
    currentData: normalizeMonthlyFormData(finalData),
    monthlyReports: normalizeReportsCollection(finalData.monthlyReports),
    lastUpdated: finalData.lastUpdated || now.toISOString()
  };
};

app.post('/api/monthly-reports/sync', async (req, res) => {
  if (!firebaseReady) {
    return res.status(503).json({ success: false, message: 'Monthly report backend is unavailable until Firebase Admin is configured.' });
  }

  const { uid } = req.body || {};
  if (!uid || typeof uid !== 'string') {
    return res.status(400).json({ success: false, message: 'A valid uid is required.' });
  }

  try {
    const result = await syncMonthlyReportsForUser(uid);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Monthly sync failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to sync monthly reports.' });
  }
});

app.get('/api/monthly-reports/:uid', async (req, res) => {
  if (!firebaseReady) {
    return res.status(503).json({ success: false, message: 'Monthly report backend is unavailable until Firebase Admin is configured.' });
  }

  const { uid } = req.params;
  if (!uid || typeof uid !== 'string') {
    return res.status(400).json({ success: false, message: 'A valid uid is required.' });
  }

  try {
    const result = await syncMonthlyReportsForUser(uid);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Monthly archive fetch failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch monthly reports.' });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Verification Server running on http://localhost:${PORT}`);
});
