import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, doc, onSnapshot, onAuthStateChanged } from '../firebase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      // Clean up previous snapshot if it exists
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (authUser) {
        // Keep protected routes in loading state until profile snapshot resolves.
        setLoading(true);

        // Start listening to real-time changes in the user's Firestore document
        unsubscribeSnapshot = onSnapshot(doc(db, 'users', authUser.uid), (docSnap) => {
          const userData = docSnap.exists() ? docSnap.data() : {};
          
          setUser({
            uid: authUser.uid,
            email: authUser.email,
            displayName: authUser.displayName,
            photoURL: authUser.photoURL,
            ...userData
          });
          
          setLoading(false);
        }, (error) => {
          console.error("AuthContext Snapshot error:", error);
          setUser({
            uid: authUser.uid,
            email: authUser.email,
          });
          setLoading(false);
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
