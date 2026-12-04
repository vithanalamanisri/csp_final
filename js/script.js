// ============================================
// SAFEHER+ - COMPLETE JAVASCRIPT
// All functionality for all pages
// ============================================

// ============================================
// FIREBASE CONFIGURATION
// ============================================
const firebaseConfig = {
    apiKey: "AIzaSyA_ipIK6attux-E9ZfSYRWQKHV73ik9Hhg",
    authDomain: "womens-6129e.firebaseapp.com",
    projectId: "womens-6129e",
    storageBucket: "womens-6129e.firebasestorage.app",
    messagingSenderId: "310983427664",
    appId: "1:310983427664:web:ae47cebf3fcaca0f89b355"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

// ============================================
// GLOBAL VARIABLES
// ============================================
let currentUser = null;
let currentLanguage = 'en';
let allPosts = [];
let currentFilter = 'all';
let currentQuiz = 0;
let quizScore = 0;
let quizAnswered = false;

// ============================================
// LANGUAGE FUNCTIONS
// ============================================

function setLanguage(lang) {
    currentLanguage = lang;
    document.querySelectorAll('.lang-toggle button').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.toLowerCase().includes(lang));
    });
    
    document.querySelectorAll('[data-en][data-te]').forEach(el => {
        el.textContent = el.getAttribute(`data-${lang}`) || el.textContent;
    });
    
    localStorage.setItem('preferredLanguage', lang);
}

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

// Login user
function loginUser(email, password) {
    showLoading(true);
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            return db.collection('users').doc(user.uid).set({
                lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                email: user.email,
                displayName: user.displayName || email.split('@')[0]
            }, { merge: true });
        })
        .then(() => {
            showLoading(false);
            showNotification(getTranslation('login_success'), 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        })
        .catch((error) => {
            showLoading(false);
            let errorMessage = error.message;
            if (error.code === 'auth/user-not-found') {
                errorMessage = getTranslation('user_not_found');
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = getTranslation('wrong_password');
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = getTranslation('invalid_email');
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = getTranslation('too_many_attempts');
            }
            showError(errorMessage);
        });
}

// Register user
function registerUser(name, email, password, confirmPassword, phone, emergencyContact) {
    if (password !== confirmPassword) {
        showError(getTranslation('password_mismatch'));
        return;
    }
    if (password.length < 6) {
        showError(getTranslation('password_length'));
        return;
    }
    if (name.length < 2) {
        showError(getTranslation('name_required'));
        return;
    }

    showLoading(true);
    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            return user.updateProfile({ displayName: name })
                .then(() => user.sendEmailVerification())
                .then(() => {
                    return db.collection('users').doc(user.uid).set({
                        displayName: name,
                        email: email,
                        phone: phone || '',
                        emergencyContact: emergencyContact || '',
                        role: 'user',
                        isVerified: false,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                        safetyScore: 0,
                        achievements: [],
                        learningProgress: {
                            lessonsCompleted: 0,
                            quizzesPassed: 0,
                            totalPoints: 0
                        }
                    });
                })
                .then(() => {
                    return db.collection('userProfiles').doc(user.uid).set({
                        name: name,
                        email: email,
                        phone: phone || '',
                        emergencyContact: emergencyContact || '',
                        bio: '',
                        location: '',
                        profileImage: '',
                        preferences: {
                            notifications: true,
                            darkMode: false,
                            language: 'en'
                        },
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                });
        })
        .then(() => {
            showLoading(false);
            showSuccess(getTranslation('register_success'));
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 3000);
        })
        .catch((error) => {
            showLoading(false);
            let errorMessage = error.message;
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = getTranslation('email_exists');
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = getTranslation('invalid_email');
            } else if (error.code === 'auth/weak-password') {
                errorMessage = getTranslation('weak_password');
            }
            showError(errorMessage);
        });
}

// Google Login
function googleLogin() {
    const provider = new firebase.auth.GoogleAuthProvider();
    showLoading(true);
    auth.signInWithPopup(provider)
        .then((result) => {
            const user = result.user;
            return db.collection('users').doc(user.uid).set({
                displayName: user.displayName,
                email: user.email,
                photoURL: user.photoURL,
                lastLogin: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        })
        .then(() => {
            showLoading(false);
            showNotification(getTranslation('google_success'), 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        })
        .catch((error) => {
            showLoading(false);
            showError(error.message);
        });
}

// Google Registration
function googleRegister() {
    const provider = new firebase.auth.GoogleAuthProvider();
    showLoading(true);
    auth.signInWithPopup(provider)
        .then((result) => {
            const user = result.user;
            return db.collection('users').doc(user.uid).get().then((doc) => {
                if (!doc.exists) {
                    return db.collection('users').doc(user.uid).set({
                        displayName: user.displayName || 'User',
                        email: user.email,
                        phone: '',
                        emergencyContact: '',
                        role: 'user',
                        isVerified: true,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                        safetyScore: 0,
                        achievements: [],
                        learningProgress: {
                            lessonsCompleted: 0,
                            quizzesPassed: 0,
                            totalPoints: 0
                        }
                    }).then(() => {
                        return db.collection('userProfiles').doc(user.uid).set({
                            name: user.displayName || 'User',
                            email: user.email,
                            phone: '',
                            emergencyContact: '',
                            bio: '',
                            location: '',
                            profileImage: user.photoURL || '',
                            preferences: {
                                notifications: true,
                                darkMode: false,
                                language: 'en'
                            },
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    });
                }
                return Promise.resolve();
            });
        })
        .then(() => {
            showLoading(false);
            showNotification(getTranslation('google_reg_success'), 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        })
        .catch((error) => {
            showLoading(false);
            showError(error.message);
        });
}

// Reset Password
function resetPassword(email) {
    if (!email) {
        showError(getTranslation('email_required'));
        return;
    }
    auth.sendPasswordResetEmail(email)
        .then(() => {
            showSuccess(getTranslation('reset_email_sent'));
        })
        .catch((error) => {
            showError(error.message);
        });
}

// Change Password
function changePassword(currentPassword, newPassword) {
    const credential = firebase.auth.EmailAuthProvider.credential(currentUser.email, currentPassword);
    currentUser.reauthenticateWithCredential(credential)
        .then(() => {
            return currentUser.updatePassword(newPassword);
        })
        .then(() => {
            showNotification(getTranslation('password_updated'), 'success');
            document.getElementById('passwordForm').reset();
        })
        .catch((error) => {
            if (error.code === 'auth/wrong-password') {
                showNotification(getTranslation('wrong_current_password'), 'error');
            } else {
                showNotification(error.message, 'error');
            }
        });
}

// Send Verification Email
function sendVerificationEmail() {
    currentUser.sendEmailVerification()
        .then(() => {
            showNotification(getTranslation('verification_sent'), 'success');
        })
        .catch((error) => {
            showNotification(error.message, 'error');
        });
}

// Delete Account
function deleteAccount() {
    if (!confirm(getTranslation('delete_confirm'))) return;
    if (!confirm(getTranslation('delete_final_confirm'))) return;

    db.collection('users').doc(currentUser.uid).delete()
        .then(() => db.collection('userProfiles').doc(currentUser.uid).delete())
        .then(() => {
            return db.collection('forumPosts').where('userId', '==', currentUser.uid).get();
        })
        .then((snapshot) => {
            const batch = db.batch();
            snapshot.forEach((doc) => {
                batch.delete(doc.ref);
            });
            return batch.commit();
        })
        .then(() => {
            return db.collection('forumReplies').where('userId', '==', currentUser.uid).get();
        })
        .then((snapshot) => {
            const batch = db.batch();
            snapshot.forEach((doc) => {
                batch.delete(doc.ref);
            });
            return batch.commit();
        })
        .then(() => {
            return currentUser.delete();
        })
        .then(() => {
            showNotification(getTranslation('account_deleted'), 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        })
        .catch((error) => {
            if (error.code === 'auth/requires-recent-login') {
                showNotification(getTranslation('reauthenticate_required'), 'error');
            } else {
                showNotification(error.message, 'error');
            }
        });
}

// Logout
function logoutUser() {
    auth.signOut().then(() => {
        window.location.href = 'index.html';
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

// ============================================
// DASHBOARD FUNCTIONS
// ============================================

function loadDashboard() {
    const user = auth.currentUser;
    if (!user) return;

    const userName = user.displayName || user.email.split('@')[0];
    document.getElementById('userNameDisplay').textContent = userName;
    document.getElementById('userBadgeName').textContent = userName;

    db.collection('incidents').where('userId', '==', user.uid).get()
        .then((snapshot) => {
            document.getElementById('totalIncidents').textContent = snapshot.size;
        });

    db.collection('learningProgress').doc(user.uid).get()
        .then((doc) => {
            if (doc.exists) {
                const data = doc.data();
                document.getElementById('lessonsCompleted').textContent = data.lessonsCompleted || 0;
            }
        });

    db.collection('achievements').where('userId', '==', user.uid).get()
        .then((snapshot) => {
            document.getElementById('achievements').textContent = snapshot.size;
        });

    db.collection('safetyScores').doc(user.uid).get()
        .then((doc) => {
            if (doc.exists) {
                const score = doc.data().score || 86;
                document.getElementById('safetyScore').textContent = score + '%';
                document.getElementById('scoreNumber').textContent = score;
                const circle = document.getElementById('scoreCircle');
                if (circle) {
                    circle.style.background = `conic-gradient(#E91E63 0% ${score}%, #F8BBD0 ${score}% 100%)`;
                }
            }
        });
}

// ============================================
// SAFETY FUNCTIONS
// ============================================

// Trigger SOS
function triggerSOS() {
    if (!currentUser) {
        showNotification(getTranslation('login_first'), 'error');
        return;
    }
    if (confirm(getTranslation('sos_confirm'))) {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };
                    db.collection('sosAlerts').add({
                        userId: currentUser.uid,
                        userEmail: currentUser.email,
                        displayName: currentUser.displayName || 'User',
                        location: location,
                        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                        status: 'active'
                    }).then(() => {
                        showNotification(getTranslation('sos_sent'), 'success');
                        if (confirm(getTranslation('call_emergency'))) {
                            window.location.href = 'tel:100';
                        }
                    });
                },
                () => {
                    showNotification(getTranslation('location_error'), 'error');
                    db.collection('sosAlerts').add({
                        userId: currentUser.uid,
                        userEmail: currentUser.email,
                        displayName: currentUser.displayName || 'User',
                        location: null,
                        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                        status: 'active'
                    });
                }
            );
        } else {
            showNotification(getTranslation('geolocation_error'), 'warning');
        }
    }
}

// Call number
function callNumber(number) {
    if (number && number.length > 0) {
        window.location.href = `tel:${number}`;
    } else {
        showNotification(getTranslation('invalid_number'), 'error');
    }
}

// Report incident
function reportIncident(data) {
    db.collection('incidents').add({
        ...data,
        userId: currentUser.uid,
        userEmail: currentUser.email,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        status: 'Pending'
    }).then(() => {
        showNotification(getTranslation('incident_reported'), 'success');
        document.getElementById('incidentForm').reset();
        loadMyIncidents();
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

// Load my incidents
function loadMyIncidents() {
    db.collection('incidents')
        .where('userId', '==', currentUser.uid)
        .orderBy('timestamp', 'desc')
        .get()
        .then((snapshot) => {
            const container = document.getElementById('myIncidents');
            if (snapshot.empty) {
                container.innerHTML = `
                    <div style="text-align:center; padding:40px; color: var(--text-muted);">
                        <i class="fas fa-inbox" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                        <p>${getTranslation('no_incidents')}</p>
                    </div>
                `;
                return;
            }
            container.innerHTML = '';
            snapshot.forEach((doc) => {
                const incident = doc.data();
                const item = document.createElement('div');
                item.className = 'incident-item';
                item.innerHTML = `
                    <div class="info">
                        <h4>${incident.type || 'Incident'}</h4>
                        <p><i class="fas fa-map-marker-alt"></i> ${incident.location || 'Unknown'}</p>
                        <p><i class="fas fa-calendar"></i> ${incident.date || 'N/A'}</p>
                        <p><i class="fas fa-tag"></i> ${getTranslation('severity')}: ${incident.severity || 'N/A'}</p>
                    </div>
                    <span class="status ${incident.status.toLowerCase()}">${incident.status || 'Pending'}</span>
                `;
                container.appendChild(item);
            });
        });
}

// Add safety review
function addSafetyReview(data) {
    db.collection('safetyReviews').add({
        ...data,
        userId: currentUser.uid,
        userEmail: currentUser.email,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        showNotification(getTranslation('review_added'), 'success');
        document.getElementById('reviewForm').reset();
        loadSafetyReviews();
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

// Load safety reviews
function loadSafetyReviews() {
    db.collection('safetyReviews')
        .orderBy('timestamp', 'desc')
        .get()
        .then((snapshot) => {
            const container = document.getElementById('safetyReviews');
            if (snapshot.empty) {
                container.innerHTML = `
                    <div style="text-align:center; padding:40px; color: var(--text-muted); grid-column: 1/-1;">
                        <i class="fas fa-comments" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                        <p>${getTranslation('no_reviews')}</p>
                    </div>
                `;
                return;
            }
            container.innerHTML = '';
            snapshot.forEach((doc) => {
                const review = doc.data();
                const stars = '⭐'.repeat(review.rating || 3);
                const badgeClass = review.rating >= 4 ? 'badge-safe' : review.rating >= 3 ? 'badge-moderate' : 'badge-unsafe';
                const badgeText = review.rating >= 4 ? getTranslation('safe') : review.rating >= 3 ? getTranslation('moderate') : getTranslation('unsafe');
                container.innerHTML += `
                    <div class="review-card">
                        <div class="place">📍 ${review.place || 'Unknown'}</div>
                        <div class="stars">${stars}</div>
                        <div class="meta">
                            <span class="${badgeClass}">${badgeText}</span>
                            <span>by ${review.displayName || 'Anonymous'}</span>
                        </div>
                        <div class="comment">${review.comment || ''}</div>
                    </div>
                `;
            });
        });
}

// Add emergency contact
function addEmergencyContact(data) {
    db.collection('emergencyContacts').add({
        ...data,
        userId: currentUser.uid,
        userEmail: currentUser.email,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        showNotification(getTranslation('contact_added'), 'success');
        document.getElementById('contactForm').reset();
        loadEmergencyContacts();
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

// Load emergency contacts
function loadEmergencyContacts() {
    db.collection('emergencyContacts')
        .where('userId', '==', currentUser.uid)
        .get()
        .then((snapshot) => {
            const container = document.getElementById('myContacts');
            let contactsHtml = '';
            snapshot.forEach((doc) => {
                const contact = doc.data();
                contactsHtml += `
                    <div class="emergency-card">
                        <div class="icon"><i class="fas fa-user-circle"></i></div>
                        <h4>${contact.name || 'Contact'}</h4>
                        <p>${contact.relation || 'Emergency'}</p>
                        <div class="phone">${contact.phone || 'N/A'}</div>
                        <button class="call-btn" onclick="callNumber('${contact.phone}')">
                            <i class="fas fa-phone"></i> ${getTranslation('call')}
                        </button>
                    </div>
                `;
            });
            container.innerHTML = contactsHtml || `
                <div style="text-align:center; padding:40px; color: var(--text-muted); grid-column: 1/-1;">
                    <i class="fas fa-address-book" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p>${getTranslation('no_contacts')}</p>
                </div>
            `;
        });
}

// ============================================
// LEARNING FUNCTIONS
// ============================================

const lessons = [
    {
        id: 1,
        title: "Self-Defense Basics",
        titleTe: "స్వీయ రక్షణ ప్రాథమికాలు",
        category: "self-defense",
        description: "Learn fundamental self-defense techniques to protect yourself.",
        descriptionTe: "ఏ పరిస్థితిలోనైనా మిమ్మల్ని మీరు రక్షించుకోవడానికి ప్రాథమిక స్వీయ రక్షణ పద్ధతులను నేర్చుకోండి.",
        icon: "fa-fist-raised",
        level: "Beginner",
        levelTe: "ప్రారంభకుడు",
        levelClass: "badge-beginner",
        duration: "15 min",
        youtubeUrl: "https://www.youtube.com/watch?v=ZzJgmWjr6Co",
        content: `Self-defense is a set of awareness, assertiveness, and physical techniques. Here are the basics:
1. BE AWARE OF YOUR SURROUNDINGS
2. TRUST YOUR INSTINCTS
3. USE YOUR VOICE
4. TARGET VULNERABLE AREAS
5. USE EVERYDAY ITEMS AS WEAPONS
6. LEARN TO BREAK FREE
7. PRACTICE REGULARLY`,
        contentTe: `స్వీయ రక్షణ అనేది అవగాహన, దృఢత్వం మరియు శారీరక పద్ధతుల సమాహారం. ప్రాథమిక అంశాలు:
1. మీ పరిసరాల గురించి అవగాహన కలిగి ఉండండి
2. మీ సహజ ప్రవృత్తిని నమ్మండి
3. మీ వాయిస్ ఉపయోగించండి
4. దుర్బల ప్రాంతాలను లక్ష్యంగా చేసుకోండి
5. రోజువారీ వస్తువులను ఆయుధాలుగా ఉపయోగించండి
6. విడిపోవడం నేర్చుకోండి
7. క్రమం తప్పకుండా సాధన చేయండి`,
        tips: `✅ Carry a personal alarm\n✅ Take a self-defense class\n✅ Walk confidently\n✅ Avoid dark areas\n✅ Share your location`,
        tipsTe: `✅ వ్యక్తిగత అలారం తీసుకెళ్లండి\n✅ స్వీయ రక్షణ తరగతి తీసుకోండి\n✅ నమ్మకంగా నడవండి\n✅ చీకటి ప్రాంతాలను నివారించండి\n✅ మీ లొకేషన్ పంచుకోండి`
    },
    // Add more lessons similarly...
];

const quizQuestions = [
    {
        question: "What is the first thing you should do if someone is following you?",
        questionTe: "ఎవరైనా మిమ్మల్ని వెంటాడుతుంటే మీరు మొదట ఏమి చేయాలి?",
        options: ["Run as fast as you can", "Cross the street and go to a well-lit area", "Call them and ask why", "Ignore them"],
        optionsTe: ["వీలైనంత వేగంగా పరుగెత్తండి", "రోడ్డు దాటి బాగా వెలుతురు ఉన్న ప్రాంతానికి వెళ్ళండి", "వారికి కాల్ చేసి అడగండి", "వారిని పట్టించుకోకండి"],
        correct: 1
    },
    // Add more quiz questions...
];

function loadLessons(category = 'all') {
    const grid = document.getElementById('lessonsGrid');
    if (!grid) return;
    
    const filtered = category === 'all' ? lessons : lessons.filter(l => l.category === category);
    const lang = currentLanguage;
    
    grid.innerHTML = filtered.map(lesson => `
        <div class="lesson-card" onclick="openLesson(${lesson.id})">
            <div class="lesson-icon"><i class="fas ${lesson.icon}"></i></div>
            <h4>${lang === 'te' ? lesson.titleTe : lesson.title}</h4>
            <p>${lang === 'te' ? lesson.descriptionTe : lesson.description}</p>
            <div class="meta">
                <span class="badge ${lesson.levelClass}">${lang === 'te' ? lesson.levelTe : lesson.level}</span>
                <span><i class="fas fa-clock"></i> ${lesson.duration}</span>
            </div>
            <button class="btn-start" onclick="event.stopPropagation(); openLesson(${lesson.id})">
                <i class="fas fa-play"></i> ${lang === 'te' ? 'నేర్చుకోవడం ప్రారంభించండి' : 'Start Learning'}
            </button>
        </div>
    `).join('');
}

function openLesson(lessonId) {
    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return;
    
    const modal = document.getElementById('lessonModal');
    const content = document.getElementById('lessonContent');
    const lang = currentLanguage;
    
    content.innerHTML = `
        <h2>${lang === 'te' ? lesson.titleTe : lesson.title}</h2>
        <p class="subtitle">${lang === 'te' ? lesson.descriptionTe : lesson.description}</p>
        <div class="section">
            <h4><i class="fas fa-book-open"></i> ${lang === 'te' ? 'మీరు ఏమి నేర్చుకుంటారు' : 'What You\'ll Learn'}</h4>
            <p>${lang === 'te' ? lesson.contentTe : lesson.content}</p>
        </div>
        <div class="tips-section">
            <h4><i class="fas fa-lightbulb"></i> ${lang === 'te' ? 'త్వరిత చిట్కాలు' : 'Quick Tips'}</h4>
            <p>${lang === 'te' ? lesson.tipsTe : lesson.tips}</p>
        </div>
        <div class="video-section">
            <h4><i class="fab fa-youtube"></i> ${lang === 'te' ? 'చూడండి & నేర్చుకోండి' : 'Watch & Learn'}</h4>
            <a href="${lesson.youtubeUrl}" target="_blank"><i class="fab fa-youtube"></i> ${lang === 'te' ? 'ట్యుటోరియల్ చూడండి' : 'Watch Tutorial'}</a>
        </div>
        <div class="modal-actions">
            <button class="btn-primary" onclick="downloadPDF(${lesson.id})"><i class="fas fa-file-pdf"></i> ${lang === 'te' ? 'PDF డౌన్లోడ్' : 'Download PDF'}</button>
            <button class="btn-secondary" onclick="closeLessonModal()">${lang === 'te' ? 'మూసివేయండి' : 'Close'}</button>
        </div>
    `;
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeLessonModal() {
    document.getElementById('lessonModal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

function downloadPDF(lessonId) {
    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return;
    
    const content = `SAFEHER+ - ${lesson.title}\n\n${lesson.content}\n\nTIPS:\n${lesson.tips}\n\nWatch: ${lesson.youtubeUrl}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lesson.title}_Guide.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification(getTranslation('pdf_downloaded'), 'success');
}

// ============================================
// QUIZ FUNCTIONS
// ============================================

function loadQuiz() {
    currentQuiz = 0;
    quizScore = 0;
    quizAnswered = false;
    document.getElementById('quizContent').style.display = 'block';
    document.getElementById('quizResult').style.display = 'none';
    showQuestion();
}

function showQuestion() {
    if (currentQuiz >= quizQuestions.length) {
        showQuizResult();
        return;
    }
    
    const q = quizQuestions[currentQuiz];
    const lang = currentLanguage;
    document.getElementById('quizQuestion').textContent = lang === 'te' ? q.questionTe : q.question;
    document.getElementById('quizProgress').textContent = `${getTranslation('question')} ${currentQuiz + 1} ${getTranslation('of')} ${quizQuestions.length}`;
    document.getElementById('quizProgressBar').style.width = `${((currentQuiz + 1) / quizQuestions.length) * 100}%`;
    
    const container = document.getElementById('quizOptions');
    container.innerHTML = '';
    const options = lang === 'te' ? q.optionsTe : q.options;
    options.forEach((option, index) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option';
        btn.textContent = option;
        btn.dataset.index = index;
        btn.onclick = () => selectAnswer(index);
        container.appendChild(btn);
    });
    
    quizAnswered = false;
}

function selectAnswer(index) {
    if (quizAnswered) return;
    const q = quizQuestions[currentQuiz];
    const options = document.querySelectorAll('.quiz-option');
    options.forEach((opt, i) => {
        opt.classList.add('disabled');
        if (i === q.correct) {
            opt.classList.add('correct');
            opt.innerHTML += ' ✅';
        } else if (i === index && i !== q.correct) {
            opt.classList.add('wrong');
            opt.innerHTML += ' ❌';
        }
    });
    if (index === q.correct) quizScore++;
    quizAnswered = true;
}

function nextQuestion() {
    if (!quizAnswered) {
        showNotification(getTranslation('select_answer'), 'warning');
        return;
    }
    currentQuiz++;
    if (currentQuiz >= quizQuestions.length) {
        showQuizResult();
    } else {
        showQuestion();
    }
}

function showQuizResult() {
    document.getElementById('quizContent').style.display = 'none';
    document.getElementById('quizResult').style.display = 'block';
    document.getElementById('quizScore').textContent = `${quizScore}/${quizQuestions.length}`;
    
    const percentage = (quizScore / quizQuestions.length) * 100;
    let emoji, resultText;
    if (percentage >= 80) { emoji = '🌟'; resultText = getTranslation('excellent'); }
    else if (percentage >= 60) { emoji = '💪'; resultText = getTranslation('good_job'); }
    else if (percentage >= 40) { emoji = '📚'; resultText = getTranslation('not_bad'); }
    else { emoji = '🔄'; resultText = getTranslation('keep_learning'); }
    
    document.getElementById('resultEmoji').textContent = emoji;
    document.getElementById('quizResultLabel').textContent = resultText;
}

function restartQuiz() { loadQuiz(); }

// ============================================
// COMMUNITY FUNCTIONS
// ============================================

function createPost(data) {
    db.collection('forumPosts').add({
        title: data.title,
        content: data.content,
        category: data.category,
        userId: currentUser.uid,
        displayName: data.anonymous ? 'Anonymous' : (currentUser.displayName || 'User'),
        anonymous: data.anonymous,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        likes: [],
        likeCount: 0,
        replyCount: 0
    }).then(() => {
        showNotification(getTranslation('post_created'), 'success');
        document.getElementById('createPostForm').reset();
        loadPosts(currentFilter);
        updateStats();
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

function loadPosts(filter = 'all') {
    let q = db.collection('forumPosts').orderBy('createdAt', 'desc');
    if (filter === 'my-posts') {
        q = db.collection('forumPosts').where('userId', '==', currentUser.uid).orderBy('createdAt', 'desc');
    } else if (filter !== 'all') {
        q = db.collection('forumPosts').where('category', '==', filter).orderBy('createdAt', 'desc');
    }
    
    q.get().then((snapshot) => {
        const posts = [];
        snapshot.forEach((doc) => posts.push({ id: doc.id, ...doc.data() }));
        allPosts = posts;
        renderPosts(posts);
    }).catch(() => {
        // Fallback to mock data
        renderPosts(mockPosts);
    });
}

function renderPosts(posts) {
    const container = document.getElementById('postsContainer');
    if (!container) return;
    
    if (posts.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:60px 20px; color: var(--text-muted);">
                <i class="fas fa-comments" style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;"></i>
                <h3>${getTranslation('no_posts')}</h3>
            </div>
        `;
        return;
    }
    
    container.innerHTML = posts.map(post => `
        <div class="post-card">
            <div class="post-header">
                <div class="post-user">
                    <div class="avatar ${post.anonymous ? 'anonymous' : ''}">
                        ${post.anonymous ? '<i class="fas fa-user-secret"></i>' : (post.displayName?.charAt(0)?.toUpperCase() || 'U')}
                    </div>
                    <div>
                        <div class="name">${post.anonymous ? 'Anonymous' : post.displayName || 'User'}</div>
                        <div class="time">${formatTimeAgo(post.createdAt)}</div>
                    </div>
                </div>
                <span class="post-tag tag-${post.category}">${post.category}</span>
            </div>
            <h4>${post.title}</h4>
            <div class="post-content">${post.content}</div>
            <div class="post-actions">
                <button onclick="toggleLike('${post.id}')" class="${post.likes?.includes(currentUser?.uid) ? 'liked' : ''}">
                    <i class="fas fa-heart"></i> <span>${post.likeCount || 0}</span>
                </button>
                <button onclick="toggleReplies('${post.id}')">
                    <i class="fas fa-comment"></i> <span>${post.replyCount || 0}</span> ${getTranslation('replies')}
                </button>
            </div>
        </div>
    `).join('');
}

function toggleLike(postId) {
    const postRef = db.collection('forumPosts').doc(postId);
    postRef.get().then((doc) => {
        if (!doc.exists) return;
        const data = doc.data();
        const likes = data.likes || [];
        const userLiked = likes.includes(currentUser.uid);
        if (userLiked) {
            postRef.update({ likes: firebase.firestore.FieldValue.arrayRemove(currentUser.uid), likeCount: firebase.firestore.FieldValue.increment(-1) });
        } else {
            postRef.update({ likes: firebase.firestore.FieldValue.arrayUnion(currentUser.uid), likeCount: firebase.firestore.FieldValue.increment(1) });
        }
    });
}

// ============================================
// PROFILE FUNCTIONS
// ============================================

function loadProfile() {
    const user = auth.currentUser;
    if (!user) return;
    
    const userName = user.displayName || user.email.split('@')[0];
    document.getElementById('profileName').textContent = userName;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('avatarInitial').textContent = userName.charAt(0).toUpperCase();
    document.getElementById('userBadgeName').textContent = userName;
    
    db.collection('users').doc(user.uid).get().then((doc) => {
        if (doc.exists) {
            const data = doc.data();
            document.getElementById('profileBio').textContent = data.bio || getTranslation('no_bio');
            document.getElementById('editName').value = data.displayName || '';
            document.getElementById('editBio').value = data.bio || '';
            document.getElementById('editPhone').value = data.phone || '';
            document.getElementById('editLocation').value = data.location || '';
            if (data.createdAt) {
                const date = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
                document.getElementById('memberSince').textContent = `${getTranslation('member_since')}: ${date.toLocaleDateString()}`;
            }
        }
    });
    
    db.collection('forumPosts').where('userId', '==', user.uid).get()
        .then((snapshot) => document.getElementById('statPosts').textContent = snapshot.size);
    
    db.collection('achievements').where('userId', '==', user.uid).get()
        .then((snapshot) => document.getElementById('statAchievements').textContent = snapshot.size);
    
    db.collection('learningProgress').doc(user.uid).get()
        .then((doc) => {
            if (doc.exists) {
                document.getElementById('statPoints').textContent = doc.data().totalPoints || 0;
            }
        });
}

function saveProfile(data) {
    const user = auth.currentUser;
    if (!user) return;
    
    user.updateProfile({ displayName: data.name });
    db.collection('users').doc(user.uid).update({
        displayName: data.name,
        bio: data.bio,
        phone: data.phone,
        location: data.location,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        showNotification(getTranslation('profile_updated'), 'success');
        loadProfile();
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

function uploadAvatar(file) {
    const storageRef = storage.ref(`avatars/${currentUser.uid}`);
    storageRef.put(file).then(() => {
        return storageRef.getDownloadURL();
    }).then((url) => {
        currentUser.updateProfile({ photoURL: url });
        db.collection('userProfiles').doc(currentUser.uid).set({
            profileImage: url,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        showNotification(getTranslation('avatar_updated'), 'success');
        loadProfile();
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

// ============================================
// ANALYTICS FUNCTIONS
// ============================================

function loadAnalytics() {
    // Default mock data for demo
    document.getElementById('totalIncidents').textContent = '12';
    document.getElementById('safePlaces').textContent = '8';
    document.getElementById('unsafePlaces').textContent = '3';
    document.getElementById('safetyTrend').textContent = '86%';
    document.getElementById('donutScore').textContent = '86';
    document.getElementById('donutSafety').textContent = '50';
    document.getElementById('donutLearning').textContent = '25';
    document.getElementById('donutCommunity').textContent = '15';
    document.getElementById('donutIncidents').textContent = '10';
    document.getElementById('unsafePlace').textContent = 'City Center';
    document.getElementById('unsafeDay').textContent = 'Friday';
    document.getElementById('unsafeTime').textContent = '8-10 PM';
    document.getElementById('commonIncident').textContent = 'Harassment';
}

// ============================================
// TRAVEL CHECK-IN FUNCTIONS
// ============================================

let checkinTimer = null;
let isTravelActive = false;

function startTravelCheckin() {
    const destination = document.getElementById('destinationInput')?.value;
    const arrivalTime = document.getElementById('arrivalTimeInput')?.value;
    const contacts = document.getElementById('trustedContactsInput')?.value;
    
    if (!destination || !arrivalTime || !contacts) {
        showNotification(getTranslation('fill_all_fields'), 'warning');
        return;
    }
    
    isTravelActive = true;
    const arrivalDate = new Date(arrivalTime);
    const now = new Date();
    const diffSeconds = Math.floor((arrivalDate - now) / 1000);
    
    if (diffSeconds <= 0) {
        showNotification(getTranslation('future_time_required'), 'error');
        return;
    }
    
    startCheckinTimer(diffSeconds);
    showNotification(getTranslation('journey_started'), 'success');
    document.getElementById('checkinStatus').textContent = getTranslation('journey_active');
    document.getElementById('checkinStatus').className = 'checkin-status waiting';
    document.getElementById('checkinTimer').style.display = 'block';
}

function startCheckinTimer(seconds) {
    let remaining = seconds;
    checkinTimer = setInterval(() => {
        remaining--;
        const minutes = Math.floor(remaining / 60);
        const secs = remaining % 60;
        document.getElementById('checkinTimer').textContent = `⏱️ ${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        if (remaining <= 0) {
            clearInterval(checkinTimer);
            handleMissedCheckin();
        }
    }, 1000);
}

function markSafe() {
    if (!isTravelActive) {
        showNotification(getTranslation('no_active_journey'), 'warning');
        return;
    }
    clearInterval(checkinTimer);
    isTravelActive = false;
    document.getElementById('checkinTimer').style.display = 'none';
    document.getElementById('checkinStatus').textContent = getTranslation('safe_checked');
    document.getElementById('checkinStatus').className = 'checkin-status safe';
    showNotification(getTranslation('safe_confirmed'), 'success');
}

function handleMissedCheckin() {
    isTravelActive = false;
    document.getElementById('checkinTimer').style.display = 'none';
    document.getElementById('checkinStatus').textContent = getTranslation('missed_checkin');
    document.getElementById('checkinStatus').className = 'checkin-status missed';
    showNotification(getTranslation('missed_checkin_alert'), 'error');
    // Trigger SOS automatically
    triggerSOS();
}

// ============================================
// ANONYMOUS REPORT FUNCTION
// ============================================

function submitAnonReport() {
    const type = document.getElementById('anonIncidentType')?.value;
    const location = document.getElementById('anonLocation')?.value;
    const description = document.getElementById('anonDescription')?.value;
    
    if (!description) {
        showNotification(getTranslation('description_required'), 'warning');
        return;
    }
    
    db.collection('anonymousReports').add({
        anonymousId: 'anon_' + Date.now(),
        type: type || 'Other',
        location: location || 'Unknown',
        description: description,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        status: 'reported'
    }).then(() => {
        showNotification(getTranslation('anon_report_submitted'), 'success');
        document.getElementById('anonDescription').value = '';
        document.getElementById('anonLocation').value = '';
    }).catch((error) => {
        showNotification(error.message, 'error');
    });
}

// ============================================
// TRANSLATION HELPER
// ============================================

function getTranslation(key) {
    const translations = {
        'login_success': { en: 'Login successful!', te: 'లాగిన్ విజయవంతం!' },
        'user_not_found': { en: 'No account found with this email.', te: 'ఈ ఇమెయిల్తో ఖాతా కనుగొనబడలేదు.' },
        'wrong_password': { en: 'Incorrect password. Please try again.', te: 'పాస్వర్డ్ తప్పు. దయచేసి మళ్లీ ప్రయత్నించండి.' },
        'invalid_email': { en: 'Invalid email address.', te: 'చెల్లని ఇమెయిల్ చిరునామా.' },
        'too_many_attempts': { en: 'Too many attempts. Please try again later.', te: 'చాలా ఎక్కువ ప్రయత్నాలు. దయచేసి తరువాత మళ్లీ ప్రయత్నించండి.' },
        'password_mismatch': { en: 'Passwords do not match!', te: 'పాస్వర్డ్లు సరిపోలడం లేదు!' },
        'password_length': { en: 'Password must be at least 6 characters.', te: 'పాస్వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.' },
        'name_required': { en: 'Please enter your full name.', te: 'దయచేసి మీ పూర్తి పేరు నమోదు చేయండి.' },
        'register_success': { en: 'Account created! Please verify your email.', te: 'ఖాతా సృష్టించబడింది! దయచేసి మీ ఇమెయిల్ ధృవీకరించండి.' },
        'email_exists': { en: 'This email is already registered.', te: 'ఈ ఇమెయిల్ ఇప్పటికే నమోదు చేయబడింది.' },
        'weak_password': { en: 'Password is too weak. Use at least 6 characters.', te: 'పాస్వర్డ్ చాలా బలహీనంగా ఉంది. కనీసం 6 అక్షరాలు ఉపయోగించండి.' },
        'google_success': { en: 'Google login successful!', te: 'Google లాగిన్ విజయవంతం!' },
        'google_reg_success': { en: 'Google registration successful!', te: 'Google రిజిస్ట్రేషన్ విజయవంతం!' },
        'email_required': { en: 'Please enter your email address first.', te: 'దయచేసి ముందుగా మీ ఇమెయిల్ చిరునామాను నమోదు చేయండి.' },
        'reset_email_sent': { en: 'Password reset email sent! Check your inbox.', te: 'పాస్వర్డ్ రీసెట్ ఇమెయిల్ పంపబడింది! మీ ఇన్బాక్స్ తనిఖీ చేయండి.' },
        'password_updated': { en: 'Password updated successfully!', te: 'పాస్వర్డ్ విజయవంతంగా నవీకరించబడింది!' },
        'wrong_current_password': { en: 'Current password is incorrect.', te: 'ప్రస్తుత పాస్వర్డ్ తప్పు.' },
        'verification_sent': { en: 'Verification email sent! Check your inbox.', te: 'ధృవీకరణ ఇమెయిల్ పంపబడింది! మీ ఇన్బాక్స్ తనిఖీ చేయండి.' },
        'delete_confirm': { en: '⚠️ Are you sure you want to delete your account?', te: '⚠️ మీరు ఖచ్చితంగా మీ ఖాతాను తొలగించాలనుకుంటున్నారా?' },
        'delete_final_confirm': { en: 'This will delete all your data. Are you sure?', te: 'ఇది మీ మొత్తం డేటాను తొలగిస్తుంది. మీరు ఖచ్చితంగా ఉన్నారా?' },
        'account_deleted': { en: 'Account deleted successfully.', te: 'ఖాతా విజయవంతంగా తొలగించబడింది.' },
        'reauthenticate_required': { en: 'Please re-authenticate before deleting.', te: 'తొలగించే ముందు దయచేసి తిరిగి ప్రామాణీకరించండి.' },
        'login_first': { en: 'Please login first', te: 'దయచేసి ముందుగా లాగిన్ చేయండి' },
        'sos_confirm': { en: 'SOS Alert! Your location will be shared. Continue?', te: 'SOS హెచ్చరిక! మీ లొకేషన్ పంచుకోబడుతుంది. కొనసాగించాలా?' },
        'sos_sent': { en: 'SOS Alert sent! Emergency contacts notified.', te: 'SOS హెచ్చరిక పంపబడింది! అత్యవసర కాంటాక్ట్లకు నోటిఫై చేయబడింది.' },
        'call_emergency': { en: 'Call emergency services (100)?', te: 'అత్యవసర సేవలకు (100) కాల్ చేయాలా?' },
        'location_error': { en: 'Could not get location. SOS sent without location.', te: 'లొకేషన్ పొందలేకపోయాము. SOS లొకేషన్ లేకుండా పంపబడింది.' },
        'geolocation_error': { en: 'Geolocation not supported. SOS sent without location.', te: 'జియోలొకేషన్ మద్దతు లేదు. SOS లొకేషన్ లేకుండా పంపబడింది.' },
        'invalid_number': { en: 'Invalid phone number', te: 'చెల్లని ఫోన్ నంబర్' },
        'incident_reported': { en: 'Incident reported successfully!', te: 'సంఘటన విజయవంతంగా నివేదించబడింది!' },
        'no_incidents': { en: 'No incidents reported yet.', te: 'ఇంకా సంఘటనలు నివేదించబడలేదు.' },
        'severity': { en: 'Severity', te: 'తీవ్రత' },
        'review_added': { en: 'Review added successfully!', te: 'సమీక్ష విజయవంతంగా జోడించబడింది!' },
        'no_reviews': { en: 'No reviews yet. Be the first!', te: 'ఇంకా సమీక్షలు లేవు. మొదటి వ్యక్తిగా ఉండండి!' },
        'safe': { en: 'Safe', te: 'సురక్షితం' },
        'moderate': { en: 'Moderate', te: 'మధ్యస్థం' },
        'unsafe': { en: 'Unsafe', te: 'అసురక్షితం' },
        'contact_added': { en: 'Emergency contact added!', te: 'అత్యవసర కాంటాక్ట్ జోడించబడింది!' },
        'call': { en: 'Call', te: 'కాల్' },
        'no_contacts': { en: 'No emergency contacts added yet.', te: 'ఇంకా అత్యవసర కాంటాక్ట్లు జోడించబడలేదు.' },
        'pdf_downloaded': { en: 'PDF downloaded successfully!', te: 'PDF విజయవంతంగా డౌన్లోడ్ చేయబడింది!' },
        'question': { en: 'Question', te: 'ప్రశ్న' },
        'of': { en: 'of', te: 'లో' },
        'select_answer': { en: 'Please select an answer first', te: 'దయచేసి ముందుగా సమాధానం ఎంచుకోండి' },
        'excellent': { en: 'Excellent! You\'re a safety champion!', te: 'అద్భుతం! మీరు భద్రతా ఛాంపియన్!' },
        'good_job': { en: 'Good job! Keep learning to improve!', te: 'మంచి పని! మెరుగుపరచడానికి నేర్చుకోవడం కొనసాగించండి!' },
        'not_bad': { en: 'Not bad! Review the lessons and try again.', te: 'చెడ్డది కాదు! పాఠాలను సమీక్షించి మళ్లీ ప్రయత్నించండి.' },
        'keep_learning': { en: 'Keep learning! Review all the lessons and retry.', te: 'నేర్చుకోవడం కొనసాగించండి! అన్ని పాఠాలను సమీక్షించి మళ్లీ ప్రయత్నించండి.' },
        'post_created': { en: 'Post created successfully!', te: 'పోస్ట్ విజయవంతంగా సృష్టించబడింది!' },
        'no_posts': { en: 'No posts yet. Be the first to start a discussion!', te: 'ఇంకా పోస్ట్లు లేవు. మొదటి చర్చను ప్రారంభించండి!' },
        'replies': { en: 'Replies', te: 'సమాధానాలు' },
        'no_bio': { en: 'No bio yet.', te: 'ఇంకా బయో లేదు.' },
        'member_since': { en: 'Member since', te: 'సభ్యుడు నుండి' },
        'profile_updated': { en: 'Profile updated successfully!', te: 'ప్రొఫైల్ విజయవంతంగా నవీకరించబడింది!' },
        'avatar_updated': { en: 'Avatar updated!', te: 'అవతార్ నవీకరించబడింది!' },
        'fill_all_fields': { en: 'Please fill all fields', te: 'దయచేసి అన్ని ఫీల్డ్లను పూరించండి' },
        'future_time_required': { en: 'Arrival time must be in the future', te: 'రాక సమయం భవిష్యత్తులో ఉండాలి' },
        'journey_started': { en: 'Journey started! Check-in timer is active.', te: 'ప్రయాణం ప్రారంభమైంది! చెక్-ఇన్ టైమర్ యాక్టివ్.' },
        'journey_active': { en: 'Journey in progress... Waiting for check-in', te: 'ప్రయాణం ప్రగతిలో ఉంది... చెక్-ఇన్ కోసం వేచి ఉంది' },
        'no_active_journey': { en: 'No active journey. Start a journey first.', te: 'ప్రస్తుతం ప్రయాణం లేదు. ముందుగా ప్రయాణం ప్రారంభించండి.' },
        'safe_checked': { en: '✅ You\'ve marked yourself safe!', te: '✅ మీరు సురక్షితంగా ఉన్నారు!' },
        'safe_confirmed': { en: 'You\'re safe! Your contacts have been notified.', te: 'మీరు సురక్షితంగా ఉన్నారు! మీ కాంటాక్ట్లకు నోటిఫై చేయబడింది.' },
        'missed_checkin': { en: '⚠️ MISSED CHECK-IN! Emergency contacts notified.', te: '⚠️ చెక్-ఇన్ తప్పిపోయింది! అత్యవసర కాంటాక్ట్లకు నోటిఫై చేయబడింది.' },
        'missed_checkin_alert': { en: '⚠️ CHECK-IN MISSED! Emergency contacts have been notified.', te: '⚠️ చెక్-ఇన్ తప్పిపోయింది! అత్యవసర కాంటాక్ట్లకు నోటిఫై చేయబడింది.' },
        'description_required': { en: 'Please enter a description', te: 'దయచేసి వివరణ నమోదు చేయండి' },
        'anon_report_submitted': { en: 'Anonymous report submitted successfully! Your identity is protected.', te: 'అనామక నివేదిక విజయవంతంగా సమర్పించబడింది! మీ గుర్తింపు రక్షించబడింది.' }
    };
    return translations[key]?.[currentLanguage] || translations[key]?.en || key;
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

function showNotification(message, type = 'success') {
    const colors = {
        success: '#4CAF50',
        error: '#F44336',
        warning: '#FF9800',
        info: '#2196F3'
    };
    
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed; top: 20px; right: 20px; padding: 15px 25px;
        background: white; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.15);
        border-left: 4px solid ${colors[type] || colors.success}; z-index: 9999;
        font-family: 'Poppins', sans-serif; animation: slideIn 0.5s ease;
        max-width: 350px;
    `;
    notification.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}" 
               style="color:${colors[type] || colors.success}; font-size:20px;"></i>
            <span style="color:#1E293B; font-weight:500;">${message}</span>
        </div>
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.5s ease forwards';
        setTimeout(() => notification.remove(), 500);
    }, 4000);
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.style.display = 'flex';
        errorDiv.querySelector('span').textContent = message;
        setTimeout(() => { errorDiv.style.display = 'none'; }, 5000);
    } else {
        showNotification(message, 'error');
    }
}

function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
        successDiv.style.display = 'flex';
        successDiv.querySelector('span').textContent = message;
        setTimeout(() => { successDiv.style.display = 'none'; }, 5000);
    } else {
        showNotification(message, 'success');
    }
}

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = show ? 'flex' : 'none';
    }
}

function formatTimeAgo(timestamp) {
    if (!timestamp) return 'Just now';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return date.toLocaleDateString();
}

function togglePassword() {
    const input = document.getElementById('password');
    const icon = document.querySelector('.toggle-password');
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

function toggleSwitch(element) {
    element.classList.toggle('active');
}

function showTerms() {
    alert(getTranslation('terms_text'));
}

function showPrivacy() {
    alert(getTranslation('privacy_text'));
}

// ============================================
// EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    const page = window.location.pathname.split('/').pop();
    
    // Login form
    document.getElementById('loginForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        loginUser(document.getElementById('email').value, document.getElementById('password').value);
    });
    
    // Register form
    document.getElementById('registerForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        registerUser(
            document.getElementById('fullName').value,
            document.getElementById('email').value,
            document.getElementById('password').value,
            document.getElementById('confirmPassword').value,
            document.getElementById('phone')?.value || '',
            document.getElementById('emergencyContact')?.value || ''
        );
    });
    
    // Profile form
    document.getElementById('profileForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        saveProfile({
            name: document.getElementById('editName').value,
            bio: document.getElementById('editBio').value,
            phone: document.getElementById('editPhone').value,
            location: document.getElementById('editLocation').value
        });
    });
    
    // Password form
    document.getElementById('passwordForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        changePassword(
            document.getElementById('currentPassword').value,
            document.getElementById('newPassword').value
        );
    });
    
    // Incident form
    document.getElementById('incidentForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        reportIncident({
            type: document.getElementById('incidentType').value,
            location: document.getElementById('incidentLocation').value,
            description: document.getElementById('incidentDescription').value,
            date: document.getElementById('incidentDate').value,
            severity: document.getElementById('incidentSeverity').value,
            anonymous: document.getElementById('anonymousReport')?.checked || false,
            displayName: currentUser?.displayName || 'User'
        });
    });
    
    // Review form
    document.getElementById('reviewForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        addSafetyReview({
            place: document.getElementById('reviewPlace').value,
            rating: parseInt(document.getElementById('reviewRating').value),
            comment: document.getElementById('reviewComment').value,
            displayName: currentUser?.displayName || 'Anonymous'
        });
    });
    
    // Contact form
    document.getElementById('contactForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        addEmergencyContact({
            name: document.getElementById('contactName').value,
            phone: document.getElementById('contactPhone').value,
            relation: document.getElementById('contactRelation').value || 'Emergency Contact'
        });
    });
    
    // Create post form
    document.getElementById('createPostForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        createPost({
            title: document.getElementById('postTitle').value,
            content: document.getElementById('postContent').value,
            category: document.getElementById('postCategory').value,
            anonymous: document.getElementById('anonymousPost')?.checked || false
        });
    });
    
    // Quiz next button
    document.getElementById('nextQuestionBtn')?.addEventListener('click', nextQuestion);
    
    // Category tabs
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            loadLessons(this.dataset.category);
        });
    });
    
    // Forum tabs
    document.querySelectorAll('.forum-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.forum-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.dataset.filter;
            loadPosts(currentFilter);
        });
    });
    
    // Profile tabs
    document.querySelectorAll('.profile-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            document.getElementById(`tab-${this.dataset.tab}`).classList.add('active');
        });
    });
    
    // Safety tabs
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            document.getElementById(`tab-${this.dataset.tab}`).classList.add('active');
        });
    });
    
    // Avatar upload
    document.getElementById('avatarUpload')?.addEventListener('change', function(e) {
        if (e.target.files[0]) {
            uploadAvatar(e.target.files[0]);
        }
    });
    
    // Password strength checker
    document.getElementById('password')?.addEventListener('input', function(e) {
        const strengthBar = document.getElementById('strengthBar');
        const strengthLabel = document.getElementById('strengthLabel');
        if (!strengthBar) return;
        const password = e.target.value;
        let strength = 0;
        if (password.length >= 6) strength++;
        if (password.length >= 10) strength++;
        if (/\d/.test(password)) strength++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
        if (/[^a-zA-Z0-9]/.test(password)) strength++;
        const percentage = (strength / 5) * 100;
        strengthBar.style.width = percentage + '%';
        const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
        const colors = ['#EF4444', '#FF9800', '#FF9800', '#4CAF50', '#4CAF50'];
        const index = Math.min(Math.floor(percentage / 25), 4);
        strengthBar.style.background = colors[index] || '#EF4444';
        if (strengthLabel) {
            strengthLabel.textContent = getTranslation('password_strength') + ': ' + labels[index];
            strengthLabel.style.color = colors[index] || '#EF4444';
        }
    });
});

// ============================================
// AUTH STATE LISTENER
// ============================================

auth.onAuthStateChanged((user) => {
    currentUser = user;
    const page = window.location.pathname.split('/').pop();
    
    if (user) {
        const userName = user.displayName || user.email.split('@')[0];
        document.querySelectorAll('#userBadgeName, #userNameDisplay').forEach(el => {
            if (el) el.textContent = userName;
        });
        
        // Load saved language
        const savedLang = localStorage.getItem('preferredLanguage') || 'en';
        setLanguage(savedLang);
        
        // Page-specific initialization
        if (page === 'dashboard.html') loadDashboard();
        else if (page === 'learning.html') { loadLessons('all'); loadQuiz(); }
        else if (page === 'community.html') { loadPosts('all'); updateStats(); }
        else if (page === 'profile.html') loadProfile();
        else if (page === 'analytics.html') loadAnalytics();
        else if (page === 'safety.html') { loadMyIncidents(); loadSafetyReviews(); loadEmergencyContacts(); }
        
        console.log('✅ User logged in:', user.email);
    } else {
        if (page !== 'index.html' && page !== 'register.html' && page !== '') {
            window.location.href = 'index.html';
        }
    }
});

// ============================================
// ANIMATION STYLES
// ============================================

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

console.log('✅ SafeHer+ JavaScript loaded successfully!');