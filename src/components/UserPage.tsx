import React, { useState, useEffect } from 'react';
import {
  User,
  ConfirmationResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { OpdBooking, UserProfile } from '../types/hospital';
import { KHARAGPUR_AREAS } from '../data/kharagpurAreas';

interface UserPageProps {
  user: User | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  bookmarksCount: number;
  bookings: OpdBooking[];
  onNotify: (msg: string) => void;
  onGoToHospital: () => void;
}

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export const UserPage: React.FC<UserPageProps> = ({
  user,
  authReady,
  userProfile,
  bookmarksCount,
  bookings,
  onNotify,
  onGoToHospital,
}) => {
  const [phoneInput, setPhoneInput] = useState('+91');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsPhoneConsoleEnable, setNeedsPhoneConsoleEnable] = useState(false);

  // Profile editor fields
  const [displayName, setDisplayName] = useState('');
  const [profilePhone, setProfilePhone] = useState('+91');
  const [locality, setLocality] = useState(KHARAGPUR_AREAS[0].name);
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [liveProfile, setLiveProfile] = useState<UserProfile | null>(userProfile);

  useEffect(() => {
    setLiveProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    if (!authReady || !user) {
      setLiveProfile(null);
      return;
    }

    const userDocRef = doc(db, 'users', user.uid);
    const unsub = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setLiveProfile(data);
          setDisplayName(data.displayName || '');
          setProfilePhone(data.phoneNumber || user.phoneNumber || '+91');
          setLocality(data.locality || KHARAGPUR_AREAS[0].name);
          setBloodGroup(data.bloodGroup || 'O+');
          setEmergencyContact(data.emergencyContact || '');
        } else {
          setDisplayName(user.displayName || '');
          setProfilePhone(user.phoneNumber || '+91');
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    );

    return () => unsub();
  }, [authReady, user]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.replace(/\s+/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(cleaned)) {
      setAuthError('Enter a valid phone number with country code, e.g. +919876543210.');
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    setNeedsPhoneConsoleEnable(false);

    try {
      const w = window as unknown as { recaptchaVerifier?: RecaptchaVerifier };
      if (w.recaptchaVerifier) {
        try {
          w.recaptchaVerifier.clear();
        } catch {}
      }
      const verifier = new RecaptchaVerifier(auth, 'kgp-phone-recaptcha', {
        size: 'invisible',
      });
      w.recaptchaVerifier = verifier;

      const result = await signInWithPhoneNumber(auth, cleaned, verifier);
      setConfirmationResult(result);
      onNotify(`OTP sent to ${cleaned}`);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        setNeedsPhoneConsoleEnable(true);
        setAuthError(
          'Phone OTP provider is not enabled in Firebase Console yet. Enable Phone sign-in in Firebase Console, or sign in with Google below and save your mobile number to your profile.'
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many OTP attempts. Please wait a bit or use Google Sign-In below.');
      } else {
        setAuthError(err?.message || 'Unable to send OTP to this phone number.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult || otpCode.trim().length < 6) {
      setAuthError('Enter the 6-digit verification code sent to your phone.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await confirmationResult.confirm(otpCode.trim());
      const signedPhone = cred.user.phoneNumber || phoneInput.trim();
      const docRef = doc(db, 'users', cred.user.uid);
      const existingSnap = await getDoc(docRef);
      if (!existingSnap.exists()) {
        await setDoc(docRef, {
          uid: cred.user.uid,
          displayName: 'KGP User',
          phoneNumber: signedPhone,
          locality: KHARAGPUR_AREAS[0].name,
          bloodGroup: 'O+',
          emergencyContact: '',
          authMethod: 'phone',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setConfirmationResult(null);
      setOtpCode('');
      onNotify(`Signed in with ${signedPhone}`);
    } catch (err: any) {
      setAuthError(err?.message || 'Invalid OTP code. Please double-check and try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedPhone =
        /^\+?[0-9\s\-]{7,18}$/.test(phoneInput.trim()) && phoneInput.trim().length >= 7
          ? phoneInput.trim()
          : '+91 0000000000';
      const docRef = doc(db, 'users', cred.user.uid);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        try {
          await setDoc(docRef, {
            uid: cred.user.uid,
            displayName: (cred.user.displayName || 'KGP User').slice(0, 100),
            phoneNumber: signedPhone,
            locality: KHARAGPUR_AREAS[0].name,
            bloodGroup: 'O+',
            emergencyContact: '',
            authMethod: 'google',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.CREATE, `users/${cred.user.uid}`);
        }
      }
      onNotify('Signed in to your KGP CareFinder account');
    } catch (err: any) {
      setAuthError(err?.message || 'Google sign-in was cancelled or blocked.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = displayName.trim().slice(0, 100);
    const cleanPhone = profilePhone.trim().slice(0, 20);
    if (!cleanName) {
      setProfileError('Please enter your full name.');
      return;
    }
    if (!/^\+?[0-9\s\-]{7,18}$/.test(cleanPhone)) {
      setProfileError('Please enter a valid mobile number (7–18 digits, optional +91).');
      return;
    }

    setSavingProfile(true);
    setProfileError(null);
    const path = `users/${user.uid}`;
    const docRef = doc(db, 'users', user.uid);

    try {
      const existingSnap = await getDoc(docRef);
      const authMethod: 'phone' | 'google' = user.phoneNumber ? 'phone' : 'google';
      const payload = {
        displayName: cleanName,
        phoneNumber: cleanPhone,
        locality: locality.slice(0, 80),
        bloodGroup: bloodGroup.slice(0, 10),
        emergencyContact: emergencyContact.trim().slice(0, 20),
        authMethod,
        updatedAt: serverTimestamp(),
      };

      if (existingSnap.exists()) {
        await updateDoc(docRef, payload);
      } else {
        await setDoc(docRef, {
          uid: user.uid,
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      onNotify('Profile & phone number saved');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setConfirmationResult(null);
    setOtpCode('');
    onNotify('Signed out');
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#dfe3e6]">
            {user ? 'My Patient Account & Emergency Card' : 'Sign In with Mobile Phone'}
          </h1>
          <p className="mt-1 text-xs text-[#bfc8cc]">
            Save your mobile phone number, blood group, Kharagpur locality, and ICE emergency contact securely
          </p>
        </div>
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#262b2d] px-4 py-2 text-xs font-semibold text-[#ffb4ab] hover:bg-[#353a3c] whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            <span>Sign Out</span>
          </button>
        )}
      </div>

      {!authReady ? (
        <div className="h-44 animate-pulse rounded-xl bg-[#171c1e]" />
      ) : !user ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Phone Number OTP Login Form */}
          <div className="md:col-span-7 flex flex-col gap-4 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#005f73] text-[#91d7ee]">
                <span className="material-symbols-outlined text-[22px]">phone_iphone</span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
                  Mobile Number OTP Login
                </h2>
                <p className="text-xs text-[#bfc8cc]">
                  Enter your 10-digit Indian mobile number with +91 prefix
                </p>
              </div>
            </div>

            {!confirmationResult ? (
              <form onSubmit={handleSendOtp} className="flex flex-col gap-3">
                <div>
                  <label
                    htmlFor="login-phone-input"
                    className="mb-1.5 block text-xs font-semibold text-[#bfc8cc]"
                  >
                    Phone Number
                  </label>
                  <input
                    id="login-phone-input"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+91 9876543210"
                    className="h-12 w-full rounded-lg bg-[#0f1416] px-3.5 font-mono text-base text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="h-12 w-full rounded-lg bg-[#8bd1e8] text-sm font-bold text-[#003642] hover:bg-[#b2ebff] disabled:opacity-60 transition-colors"
                >
                  {authBusy ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
                <div>
                  <label
                    htmlFor="login-otp-input"
                    className="mb-1.5 block text-xs font-semibold text-[#bfc8cc]"
                  >
                    6-Digit OTP sent to {phoneInput}
                  </label>
                  <input
                    id="login-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="h-12 w-full rounded-lg bg-[#0f1416] px-3.5 font-mono text-lg tracking-widest text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="flex-1 h-12 rounded-lg bg-[#28a0a3] text-sm font-bold text-[#002f30] hover:opacity-95 disabled:opacity-60"
                  >
                    {authBusy ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmationResult(null);
                      setOtpCode('');
                    }}
                    className="h-12 rounded-lg bg-[#262b2d] px-4 text-xs font-semibold text-[#bfc8cc]"
                  >
                    Change No.
                  </button>
                </div>
              </form>
            )}

            <div id="kgp-phone-recaptcha" />

            {authError && (
              <div className="rounded-lg bg-[#93000a]/30 border border-[#ffb4ab]/30 p-3 text-xs text-[#ffdad6] leading-relaxed">
                <p>{authError}</p>
                {needsPhoneConsoleEnable && (
                  <a
                    href="https://console.firebase.google.com/project/emergent-parser-64cnq/authentication/providers"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block font-bold underline text-[#8bd1e8]"
                  >
                    Open Firebase Console → Sign-in Providers
                  </a>
                )}
              </div>
            )}

            <div className="border-t border-[#3f484c]/40 pt-3">
              <p className="text-xs text-[#bfc8cc] mb-2.5">
                Or sign in instantly with Google (stores your mobile phone number on your profile):
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1b2022] border border-[#3f484c]/60 text-xs font-bold text-[#dfe3e6] hover:bg-[#262b2d] transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-[#8bd1e8]">
                  account_circle
                </span>
                <span>Continue with Google &amp; Link Phone Number</span>
              </button>
            </div>
          </div>

          {/* Emergency Note Box */}
          <div className="md:col-span-5 flex flex-col gap-3 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
            <h3 className="font-display text-base font-bold text-[#dfe3e6]">
              Why Create a CareFinder Profile?
            </h3>
            <ul className="flex flex-col gap-2.5 text-xs text-[#bfc8cc] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-[#95d3be] mt-0.5">
                  check_circle
                </span>
                <span>Keep your Blood Group and Emergency Family Contact ready for triage desks.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-[#95d3be] mt-0.5">
                  check_circle
                </span>
                <span>Auto-select your nearest Kharagpur locality (IIT KGP, Prembazar, Malancha, Inda, Golbazar).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-[#95d3be] mt-0.5">
                  check_circle
                </span>
                <span>Instant access to 108 Ambulance, 139 Railway Medical, and B.C. Roy Trauma Desk without signing in.</span>
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Edit Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="md:col-span-7 flex flex-col gap-3.5 rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#dfe3e6]">
                Patient Details &amp; Mobile Number
              </h2>
              <span className="text-xs font-semibold text-[#95d3be]">
                {user.phoneNumber ? 'Phone Verified' : 'Google Verified'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name"
                  className="h-11 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
                  Mobile Phone Number
                </label>
                <input
                  type="tel"
                  required
                  maxLength={20}
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="h-11 w-full rounded-lg bg-[#0f1416] px-3 font-mono text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
                  Primary Kharagpur Locality
                </label>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="h-11 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
                >
                  {KHARAGPUR_AREAS.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                  <option value="Railway Settlement / Chota Tengra">
                    Railway Settlement / Chota Tengra
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
                  Blood Group
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="h-11 w-full rounded-lg bg-[#0f1416] px-3 text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#bfc8cc]">
                Emergency Family Contact (ICE Number)
              </label>
              <input
                type="tel"
                maxLength={20}
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="+91 98XXXXXXXX (Family / Guardian)"
                className="h-11 w-full rounded-lg bg-[#0f1416] px-3 font-mono text-sm text-[#dfe3e6] border border-[#3f484c]/60 focus:border-[#8bd1e8] focus:outline-none"
              />
            </div>

            {profileError && (
              <p className="rounded-lg bg-[#93000a]/30 p-2.5 text-xs text-[#ffdad6]">
                {profileError}
              </p>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="h-11 w-full rounded-lg bg-[#8bd1e8] text-sm font-bold text-[#003642] hover:bg-[#b2ebff] disabled:opacity-60"
            >
              {savingProfile ? 'Saving to Cloud Profile...' : 'Save Phone & Medical Profile'}
            </button>
          </form>

          {/* Summary ICE Card & Activity */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="rounded-xl bg-[#171c1e] p-5 border border-[#3f484c]/40">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6bd7da]">
                Emergency Medical ID Card
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#dfe3e6]">
                {liveProfile?.displayName || user.displayName || 'KGP Patient'}
              </h3>
              <p className="mt-0.5 font-mono text-xs text-[#95d3be]">
                Phone: {liveProfile?.phoneNumber || user.phoneNumber || profilePhone}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-[#1b2022] p-2.5">
                  <span className="block text-[11px] text-[#899296]">Blood Group</span>
                  <span className="font-display text-base font-bold text-[#ffb4ab]">
                    {liveProfile?.bloodGroup || bloodGroup}
                  </span>
                </div>
                <div className="rounded-lg bg-[#1b2022] p-2.5">
                  <span className="block text-[11px] text-[#899296]">Saved Hospitals</span>
                  <span className="font-display text-base font-bold text-[#8bd1e8] tabular-nums">
                    {bookmarksCount}
                  </span>
                </div>
              </div>
              {(liveProfile?.emergencyContact || emergencyContact) && (
                <a
                  href={`tel:${liveProfile?.emergencyContact || emergencyContact}`}
                  className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#93000a] text-xs font-bold text-[#ffdad6] hover:bg-[#a6000c]"
                >
                  <span className="material-symbols-outlined text-[17px]">call</span>
                  <span>Call ICE: {liveProfile?.emergencyContact || emergencyContact}</span>
                </a>
              )}
            </div>

            <div className="rounded-xl bg-[#171c1e] p-4 border border-[#3f484c]/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#dfe3e6]">
                  OPD Tokens ({bookings.length})
                </span>
                <button
                  type="button"
                  onClick={onGoToHospital}
                  className="text-xs font-semibold text-[#8bd1e8] hover:underline"
                >
                  Book OPD →
                </button>
              </div>
              {bookings.length === 0 ? (
                <p className="mt-2 text-xs text-[#bfc8cc]">
                  No active OPD tokens booked on this device yet.
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5 text-xs text-[#bfc8cc]">
                  {bookings.slice(0, 3).map((b) => (
                    <li key={b.id} className="flex justify-between gap-2 rounded bg-[#1b2022] p-2">
                      <span className="truncate font-semibold text-[#dfe3e6]">
                        {b.departmentName}
                      </span>
                      <span className="font-mono text-[#6bd7da] shrink-0">{b.tokenNumber}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
