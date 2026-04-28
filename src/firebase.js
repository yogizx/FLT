import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut, sendEmailVerification, sendPasswordResetEmail, updateProfile, updatePassword } from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, updateDoc, onSnapshot, collection, query, orderBy, limit, runTransaction } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBbsvdBQQfvH-mX4U2iIfPjtNrco9A7KRs",
  authDomain: "fltt-f7db8.firebaseapp.com",
  projectId: "fltt-f7db8",
  storageBucket: "fltt-f7db8.appspot.com",
  messagingSenderId: "880145148085",
  appId: "1:880145148085:web:3d4425d3c9d277cdb0b6fc",
  measurementId: "G-59SSDYVVLS"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app, "gs://fltt-f7db8.appspot.com");
const googleProvider = new GoogleAuthProvider();

export { 
  auth, 
  db, 
  storage,
  analytics,
  googleProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  collection,
  query,
  orderBy,
  limit,
  runTransaction,
  doc,
  ref,
  uploadBytes,
  getDownloadURL
};
