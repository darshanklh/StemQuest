import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
// Combined and cleaned up Auth imports
import { getAuth, onAuthStateChanged, GoogleAuthProvider, getRedirectResult, signOut, setPersistence, browserLocalPersistence, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
// Firestore imports (no change needed)
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, onSnapshot, query, orderBy, limit, writeBatch, updateDoc, increment, addDoc, serverTimestamp, where } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
// ADD a new import for Firebase Storage
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";

document.addEventListener('DOMContentLoaded', () => {
    // --- Firebase Config & App Setup ---
const firebaseConfig = {

  apiKey: "AIzaSyDXDnOYWxKtC7Ksoy6uhuf6lcOIUUXRR-s",
  authDomain: "stemquest-91a63.firebaseapp.com",
  projectId: "stemquest-91a63",
  storageBucket: "stemquest-91a63.firebasestorage.app",
  messagingSenderId: "796764665275",
  appId: "1:796764665275:web:3fbbcf61d05fee8243409e",
  measurementId: "G-F3KR3FPGVV"

};


    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = getStorage(app);

    const usersCollectionPath = 'users';
    const challengesCollectionPath = 'challenges';
    const quizAttemptsCollectionPath = 'quiz_attempts';

    // --- DOM Elements ---
    const loginView = document.getElementById('login-view');
    const dashboardLayout = document.getElementById('dashboard-layout');
    const googleSignInButton = document.getElementById('google-signin-button');
    
    const tabLinks = document.querySelectorAll('.tab-link');
    const tabContents = document.querySelectorAll('.tab-content');
    const authStatus = document.getElementById('auth-status');
    const emailSigninInput = document.getElementById('email-signin');
    const passwordSigninInput = document.getElementById('password-signin');
    const emailPasswordSigninButton = document.getElementById('email-password-signin-button');
    // NEW: Registration form elements
    const registerForm = document.getElementById('register-form');
    const nicknameRegisterInput = document.getElementById('nickname-register');
    const emailRegisterInput = document.getElementById('email-register');
    const passwordRegisterInput = document.getElementById('password-register');
    const registerStatus = document.getElementById('register-status');


    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nickname = nicknameRegisterInput.value;
        const email = emailRegisterInput.value;
        const password = passwordRegisterInput.value;

        // Simple client-side validation
        if (password.length < 6) {
            registerStatus.textContent = "Password must be at least 6 characters.";
            return;
        }

        registerStatus.textContent = "Creating account...";
        try {
            // Create the user in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // Immediately update the user's profile with their nickname
            await updateProfile(user, {
                displayName: nickname
            });

            // Create a user document in Firestore with initial data
            const userRef = doc(db, "users", user.uid);
            await setDoc(userRef, {
                nickname: nickname,
                points: 10,
                completedTasks: 0,
                userId: user.uid,
                treeBadges: 0,
                photoURL: user.photoURL || 'https://i.stack.imgur.com/34AD2.jpg',
                unlockedAchievements: [],
                gamesPlayed: 0,
                puzzlesWon: 0,
                lastLoginDate: serverTimestamp(),
                loginStreak: 1
            });

            // Success message and redirect to sign-in tab
            registerStatus.textContent = "✅ Account created successfully! Please sign in.";
            registerStatus.classList.remove('text-red-500');
            registerStatus.classList.add('text-cyan-400');

            // Find and click the 'Sign In' tab button to switch back
            const signInTab = document.querySelector('[data-tab="signin"]');
            if (signInTab) {
                signInTab.click();
            }

            // Clear the form fields after successful registration
            registerForm.reset();

        } catch (error) {
            console.error("Registration error:", error);
            registerStatus.classList.remove('text-cyan-400');
            registerStatus.classList.add('text-red-500');

            if (error.code === 'auth/email-already-in-use') {
                registerStatus.textContent = "This email is already registered. Please sign in or use a different email.";
            } else if (error.code === 'auth/weak-password') {
                registerStatus.textContent = "Password is too weak. Please choose a stronger one.";
            } else {
                registerStatus.textContent = "Registration failed. Please try again.";
            }
        }
    });
    const userNickname = document.getElementById('user-nickname');
    const userPoints = document.getElementById('user-points');
    const tasksGrid = document.getElementById('tasks-grid');
    const leaderboard = document.getElementById('leaderboard');
    const achievementsGrid = document.getElementById('achievements-grid');
    const quizzesGrid = document.getElementById('quizzes-grid');
    const sidebarNav = document.getElementById('sidebar-nav');
    const pageContents = document.querySelectorAll('.page-content');
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const searchFeedback = document.getElementById('search-feedback');
    const userBadges = document.getElementById('user-badges');
    const userStreak = document.getElementById('user-streak');
    const dashboardSignOutButton = document.getElementById('dashboard-sign-out-button');
    const userPhoto = document.getElementById('user-photo');
    const photoUploadInput = document.getElementById('photo-upload-input');
    let puzzleGrid = document.getElementById('puzzle-grid');
    let puzzleFeedback = document.getElementById('puzzle-feedback');
    let resetPuzzleButton = document.getElementById('reset-puzzle-button');
    const dashboardPoints = document.getElementById('dashboard-points');
    const dashboardCompleted = document.getElementById('dashboard-completed');
    const dashboardRank = document.getElementById('dashboard-rank');
    const modal = document.getElementById('submission-modal');
    const modalBackdrop = document.querySelector('.modal-backdrop');
    const modalTitle = document.getElementById('modal-title');
    const modalIcon = document.getElementById('modal-icon');
    const modalDescription = document.getElementById('modal-description');
    const modalPoints = document.getElementById('modal-points');
    const cancelButton = document.getElementById('cancel-button');
    const submissionForm = document.getElementById('submission-form');
    const quizModalContainer = document.getElementById('quiz-modal-container');
    const quizTitle = document.getElementById('quiz-title');
    const quizProgress = document.getElementById('quiz-progress');
    const quizCloseButton = document.getElementById('quiz-close-button');
    const quizQuestion = document.getElementById('quiz-question');
    const quizOptions = document.getElementById('quiz-options');
    const quizPrevButton = document.getElementById('quiz-prev-button');
    const quizNextButton = document.getElementById('quiz-next-button');
    const quizSubmitButton = document.getElementById('quiz-submit-button');
    const quizLoading = document.getElementById('quiz-loading');
    const resultsModalContainer = document.getElementById('results-modal-container');
    const resultsScore = document.getElementById('results-score');
    const resultsSummary = document.getElementById('results-summary');
    const resultsDetails = document.getElementById('results-details');
    const resultsCloseButton = document.getElementById('results-close-button');
    const profilePhotoUploadArea = document.getElementById('profile-photo-upload-area'); // New element to reference
    
    


    // --- App State ---
    let currentChallenge = null;
    let currentUser = null;
    let allTasks = [];
    let currentQuiz = null;
    let currentQuestionIndex = 0;
    let userAnswers = [];
    let puzzlePointsAwarded = false;
    let currentlyFeaturedTask = null;
    let currentlyFeaturedMonthlyTask = null;
    let currentTaskIdForGame = null;

    // --- Data Definitions ---
    const defaultTasks = [
        { id: 'simple-circuit', title: 'Build a Simple Circuit', description: 'Use a battery, wires, and a bulb to create a working circuit. Then, test your knowledge in the Circuit Dash game!', points: 25, icon: '💡' },
        { id: 'measure-density', title: 'Measure Density', description: 'Find two different objects and calculate their density using the formula p = m/V.', points: 30, icon: '⚖️' },
        { id: 'pythagorean-theorem', title: 'Pythagorean Theorem', description: 'Measure the sides of a right-angled object around you and verify that a² + b² = c².', points: 20, icon: '📐' },
        { id: 'gravity-drop', title: 'Gravity Drop Experiment', description: 'Drop two objects of different weights from the same height and observe if they land at the same time.', points: 15, icon: 'ന്യ' },
        { id: 'acid-base-test', title: 'Acid/Base Litmus Test', description: 'Use litmus paper (or a homemade indicator like hibiscus tea) to test if liquids like lemon juice and soap water are acidic or basic.', points: 25, icon: '🧪' },
        { id: 'binary-code', title: 'Write in Binary', description: 'Write your first name in 8-bit binary code. Use an online chart to find the code for each letter!', points: 20, icon: '🤖' }
    ];

const achievements = [
    // --- Type: Points ---
    { id: 'novice', title: 'STEM Novice', description: 'Earn your first point.', type: 'points', value: 1, icon: '🔰' },
    { id: 'apprentice', title: 'Curious Learner', description: 'Earn 50 points.', type: 'points', value: 50, icon: '🔬' },
    { id: 'warrior', title: 'Problem Solver', description: 'Earn 100 points.', type: 'points', value: 100, icon: '🛡️' },
    { id: 'champion', title: 'Theory Master', description: 'Earn 200 points.', type: 'points', value: 200, icon: '🏆' },
    { id: 'virtuoso', title: 'Innovation Engineer', description: 'Earn 500 points.', type: 'points', value: 500, icon: '⭐' },
    { id: 'protector', title: 'Future Scientist', description: 'Earn 1,000 points.', type: 'points', value: 1000, icon: '🚀' },
    // --- Type: Tasks Completed ---
    { id: 'mission-master', title: 'Experimenter', description: 'Complete 5 total tasks.', type: 'tasks', value: 5, icon: '🎯' },
    { id: 'quest-conqueror', title: 'Lab Assistant', description: 'Complete 15 total tasks.', type: 'tasks', value: 15, icon: '🎖️' },
    // Removed 'treeBadges' related achievements
    // --- Type: Games Played ---
    { id: 'gamer', title: 'Game Theorist', description: 'Play any mini-game 5 times.', type: 'games', value: 5, icon: '🎮' },
    { id: 'pro-gamer', title: 'Algorithm Ace', description: 'Play any mini-game 10 times.', type: 'games', value: 10, icon: '🕹️' },
    // --- Type: Puzzles Won ---
    { id: 'puzzle-pro', title: 'Logic Master', description: 'Win the memory puzzle 5 times.', type: 'puzzles', value: 5, icon: '🧠' },
    { id: 'super-puzzle-pro', title: 'Pattern Seeker', description: 'Win the memory puzzle 10 times.', type: 'puzzles', value: 10, icon: '🧩' },
    // --- Type: Custom (Event-based) ---
    { id: 'knowledge-seeker', title: 'Knowledge Seeker', description: 'Complete your first AI quiz.', type: 'custom', icon: '🧑‍🏫' },
    { id: 'game-on', title: 'Game On!', description: 'Play any mini-game for the first time.', type: 'custom', icon: '🎮' },
    { id: 'puzzle-solver', title: 'Puzzle Solver', description: 'Complete the memory puzzle for the first time.', type: 'custom', icon: '🧩' },
    { id: 'straight-as', title: 'Straight A\'s', description: 'Get a perfect score on any quiz.', type: 'custom', icon: '💯' },
    { id: 'certified-champion', title: 'Certified Champion', description: 'Generate your first certificate.', type: 'custom', icon: '📜' },
];

    if (loginView && loginView.style.display !== 'none' && tabLinks.length > 0) {
        tabLinks.forEach(link => {
            link.addEventListener('click', () => {
                const tab = link.getAttribute('data-tab');

                // Update button styles
                tabLinks.forEach(item => {
                    item.classList.remove('font-bold', 'bg-white/50', 'dark:bg-gray-700/50');
                    item.classList.add('font-semibold', 'text-gray-500', 'dark:text-gray-400');
                });
                link.classList.add('font-bold', 'bg-white/50', 'dark:bg-gray-700/50');
                link.classList.remove('font-semibold', 'text-gray-500', 'dark:text-gray-400');

                // Show/hide content
                tabContents.forEach(content => {
                    if (content.id === `${tab}-content`) {
                        content.classList.remove('hidden');
                    } else {
                        content.classList.add('hidden');
                    }
                });
            });
        });
    }

const videoLibrary = {
    maths: {
        image: 'assets/maths_banner.jpg',
        std6: [
            { id: 'math_std6_integers', title: 'Integers', videoId: 'fw1kyM0F00Y' },
            { id: 'math_std6_pythagorus', title: 'Pythagorean Theorem', videoId: 'd8EA5TxGzcY' }
        ],
        std9: [
            { id: 'math_std9_ap', title: 'Arithmetic Progression', videoId: 'XZJdyPkCxuE' },
            { id: 'math_std9_linear', title: 'Linear Equations in Two Variables', videoId: 'hZ6-RHL4lB8' }
        ]
    },
    chemistry: {
        image: 'assets/chemistry_banner.jpg',
        std6: [
            { id: 'chem_std6_changes', title: 'Physical & Chemical Changes', videoId: 'x49BtB5dOwg' },
            { id: 'chem_std6_acids', title: 'Acids, Bases, and Salts', videoId: 'FM2MpMbV0rw' }
        ],
        std9: [
            { id: 'chem_std9_atomic', title: 'Atomic Structure', videoId: '0UqHoagKXts' },
            { id: 'chem_std9_reactions', title: 'Chemical Reactions and Equations', videoId: 'g4bvNDyIkLU' }
        ]
    },
    physics: {
        image: 'assets/physics_banner.jpg',
        std6: [
            { id: 'phys_std6_motion', title: 'Motion and Measurement', videoId: 'ZgebedB5HA4' },
            { id: 'phys_std6_light', title: 'Light, Shadows, and Reflections', videoId: 'ergm_kZ8om0' }
        ],
        std9: [
            { id: 'phys_std9_electricity', title: 'Electricity', videoId: 'aaak8qN9x4Q' },
            { id: 'phys_std9_magnetic', title: 'Magnetic Effects of Electric Current', videoId: 'DugfjpGoOVs' }
        ]
    },
    biology: {
        image: 'assets/biology_banner.jpg',
        std6: [
            { id: 'bio_std6_cell', title: 'Cell – Structure and Functions', videoId: 'eK-NCfvTtIE' },
            { id: 'bio_std6_repro', title: 'Reproduction in Animals', videoId: 'e3itrX7m3I8' }
        ],
        std9: [
            { id: 'bio_std9_lifeproc', title: 'Life Processes', videoId: 'JzihOwFW3gI' },
            { id: 'bio_std9_heredity', title: 'Heredity and Evolution', videoId: 'PeoNpqD73aU' }
        ]
    },
    english: {
        image: 'assets/english_banner.jpg',
        std6: [
            { id: 'eng_std6_tenses', title: 'Grammar – Tenses', videoId: 'e3itrX7m3I8' },
            { id: 'eng_std6_letter', title: 'Writing – Letter Writing', videoId: 'e3itrX7m3I8' }
        ],
        std9: [
            { id: 'eng_std9_prose', title: 'Prose – “The Fun They Had”', videoId: 'e3itrX7m3I8' },
            { id: 'eng_std9_poem', title: 'Poem – “The Road Not Taken”', videoId: 't282-355-0g' }
        ]
    }
};
const manualQuizzes = {
    // Maths
    'math_std6_integers': { 'std6': { id: 'math_std6_integers_quiz', title: 'Integers Quiz', pointsPerCorrect: 10, questions: [
        { q: "Which of the following is the additive inverse of –7?", o: ["0", "7", "–7", "14"], a: 1 },
        { q: "(–15) + 9 = ?", o: ["–6", "24", "6", "–24"], a: 0 },
        { q: "Which integer is greater: –25 or –32?", o: ["–25", "–32", "Both are equal", "Cannot be compared"], a: 0 },
        { q: "The sum of (–5) + (–8) = ?", o: ["13", "–13", "3", "–3"], a: 1 },
        { q: "The product of (–4) × (–3) × (–2) = ?", o: ["–24", "24", "–12", "12"], a: 0 }
    ]}},
    'math_std6_pythagorus': { 'std6': { id: 'math_std6_pythagorus_quiz', title: 'Pythagorean Theorem Quiz', pointsPerCorrect: 10, questions: [
        { q: "In a right-angled triangle, the square of the hypotenuse = ?", o: ["Sum of squares of base and height", "Difference of base and height", "Product of base and height", "None"], a: 0 },
        { q: "If one side = 3, other side = 4, the hypotenuse = ?", o: ["5", "6", "7", "8"], a: 0 },
        { q: "Which of the following is a Pythagorean triplet?", o: ["(6, 7, 8)", "(3, 4, 5)", "(5, 5, 5)", "(2, 3, 6)"], a: 1 },
        { q: "In △ABC, AB = 5, BC = 12, AC = 13. The triangle is:", o: ["Equilateral", "Right-angled", "Isosceles", "Scalene non-right-angled"], a: 1 },
        { q: "If hypotenuse = 10, one side = 6, the other side = ?", o: ["4", "6", "8", "12"], a: 2 }
    ]}},
    'math_std9_ap': { 'std9': { id: 'math_std9_ap_quiz', title: 'Arithmetic Progression Quiz', pointsPerCorrect: 15, questions: [
        { q: "In AP: 2, 5, 8, 11,… the common difference is:", o: ["2", "3", "5", "8"], a: 1 },
        { q: "The 10th term of AP: 7, 10, 13,… is:", o: ["34", "37", "40", "43"], a: 1 },
        { q: "Which of these is an AP?", o: ["2, 4, 8, 16", "3, 6, 12, 24", "5, 10, 15, 20", "1, 2, 4, 7"], a: 2 },
        { q: "If the first term = 4, common difference = 7, the 5th term is:", o: ["25", "32", "35", "39"], a: 1 },
        { q: "The sum of first 5 terms of AP: 1, 2, 3, … is:", o: ["10", "15", "20", "25"], a: 1 }
    ]}},
    'math_std9_linear': { 'std9': { id: 'math_std9_linear_quiz', title: 'Linear Equations Quiz', pointsPerCorrect: 15, questions: [
        { q: "Equation of a straight line is generally written as:", o: ["ax² + bx + c = 0", "ax + by + c = 0", "y = mx² + c", "None"], a: 1 },
        { q: "In x + y = 10, if x = 6, then y = ?", o: ["2", "4", "6", "10"], a: 1 },
        { q: "Graph of a linear equation in two variables is always:", o: ["A circle", "A parabola", "A straight line", "A curve"], a: 2 },
        { q: "The solution of 2x + 3y = 12 when x = 0 is:", o: ["(0, 4)", "(0, 3)", "(0, 6)", "(0, 12)"], a: 0 },
        { q: "Which of the following points lies on the line x + y = 5?", o: ["(2, 4)", "(3, 2)", "(5, 5)", "(1, 1)"], a: 1 }
    ]}},
    // Chemistry
    'chem_std6_changes': { 'std6': { id: 'chem_std6_changes_quiz', title: 'Physical & Chemical Changes Quiz', pointsPerCorrect: 10, questions: [
        { q: "Which of the following is a physical change?", o: ["Burning of paper", "Rusting of iron", "Melting of ice", "Cooking of rice"], a: 2 },
        { q: "Which one is a chemical change?", o: ["Tearing of paper", "Dissolving sugar in water", "Evaporation of water", "Digestion of food"], a: 3 },
        { q: "Formation of curd from milk is:", o: ["Physical change", "Chemical change", "Both", "None"], a: 1 },
        { q: "Which change is usually reversible?", o: ["Burning of wood", "Evaporation of water", "Rusting of iron", "Cooking of food"], a: 1 },
        { q: "Which of the following is NOT a chemical change?", o: ["Photosynthesis", "Respiration", "Sublimation of camphor", "Fermentation"], a: 2 }
    ]}},
    'chem_std6_acids': { 'std6': { id: 'chem_std6_acids_quiz', title: 'Acids, Bases, and Salts Quiz', pointsPerCorrect: 10, questions: [
        { q: "Litmus turns red in:", o: ["Base", "Acid", "Salt", "Water"], a: 1 },
        { q: "Which of the following is a natural indicator?", o: ["HCl", "NaOH", "Litmus", "NaCl"], a: 2 },
        { q: "Baking soda is chemically:", o: ["Sodium chloride", "Sodium hydroxide", "Sodium bicarbonate", "Calcium carbonate"], a: 2 },
        { q: "Which of the following is a base?", o: ["H₂SO₄", "NaOH", "CO₂", "CH₃COOH"], a: 1 },
        { q: "Salt formed from HCl and NaOH is:", o: ["NaCl", "Na₂SO₄", "KCl", "CaCO₃"], a: 0 }
    ]}},
    'chem_std9_atomic': { 'std9': { id: 'chem_std9_atomic_quiz', title: 'Atomic Structure Quiz', pointsPerCorrect: 15, questions: [
        { q: "The charge on an electron is:", o: ["Positive", "Negative", "Neutral", "Double negative"], a: 1 },
        { q: "Nucleus was discovered by:", o: ["Thomson", "Rutherford", "Bohr", "Dalton"], a: 1 },
        { q: "Atomic number is equal to:", o: ["Number of protons", "Number of neutrons", "Mass number", "Electrons + neutrons"], a: 0 },
        { q: "Isotopes are atoms of the same element with:", o: ["Same mass number, different atomic number", "Same atomic number, different mass number", "Different atomic and mass numbers", "None"], a: 1 },
        { q: "Electron shells are represented as:", o: ["K, L, M, N…", "A, B, C…", "X, Y, Z…", "P, Q, R…"], a: 0 }
    ]}},
    'chem_std9_reactions': { 'std9': { id: 'chem_std9_reactions_quiz', title: 'Chemical Reactions Quiz', pointsPerCorrect: 15, questions: [
        { q: "The reaction: Zn + H₂SO₄ → ZnSO₄ + H₂ is:", o: ["Combination", "Displacement", "Double displacement", "Neutralization"], a: 1 },
        { q: "Which of the following is a balanced equation?", o: ["H₂ + O₂ → H₂O", "2H₂ + O₂ → 2H₂O", "H₂ + O₂ → 2H₂O", "2H₂ + 2O₂ → 2H₂O"], a: 1 },
        { q: "The chemical equation is balanced by adjusting:", o: ["Subscripts", "Superscripts", "Coefficients", "Symbols"], a: 2 },
        { q: "Rusting of iron is:", o: ["Oxidation", "Reduction", "Neutralization", "Combination"], a: 0 },
        { q: "Which of the following is an endothermic reaction?", o: ["Respiration", "Combustion of coal", "Photosynthesis", "Neutralization"], a: 2 }
    ]}},
    // Physics
    'phys_std6_motion': { 'std6': { id: 'phys_std6_motion_quiz', title: 'Motion and Measurement Quiz', pointsPerCorrect: 10, questions: [
        { q: "The standard unit of length is:", o: ["Centimeter", "Meter", "Kilometer", "Mile"], a: 1 },
        { q: "Which instrument is used to measure small lengths like diameter of wire?", o: ["Ruler", "Vernier caliper", "Compass", "Thermometer"], a: 1 },
        { q: "Distance travelled divided by time is:", o: ["Velocity", "Acceleration", "Speed", "Force"], a: 2 },
        { q: "Which of the following is not a unit of length?", o: ["Yard", "Inch", "Gram", "Foot"], a: 2 },
        { q: "1 km = ? m", o: ["100", "1000", "10000", "100000"], a: 1 }
    ]}},
    'phys_std6_light': { 'std6': { id: 'phys_std6_light_quiz', title: 'Light, Shadows, and Reflections Quiz', pointsPerCorrect: 10, questions: [
        { q: "A shadow is formed because light:", o: ["Is transparent", "Travels in a straight line", "Spreads in all directions", "Is invisible"], a: 1 },
        { q: "A plane mirror forms an image that is:", o: ["Real and inverted", "Virtual and erect", "Real and erect", "None"], a: 1 },
        { q: "Which material forms the darkest shadow?", o: ["Glass", "Water", "Wood", "Air"], a: 2 },
        { q: "Reflection from a rough surface is called:", o: ["Regular reflection", "Irregular reflection", "Diffused reflection", "Both b & c"], a: 3 },
        { q: "The color of a shadow is generally:", o: ["White", "Black", "Same as object", "Transparent"], a: 1 }
    ]}},
    'phys_std9_electricity': { 'std9': { id: 'phys_std9_electricity_quiz', title: 'Electricity Quiz', pointsPerCorrect: 15, questions: [
        { q: "SI unit of electric current is:", o: ["Volt", "Ampere", "Ohm", "Coulomb"], a: 1 },
        { q: "Ohm’s law is:", o: ["V = IR", "V = I/R", "V = R/I", "V = IR²"], a: 0 },
        { q: "Resistance is measured in:", o: ["Joule", "Ohm", "Watt", "Ampere"], a: 1 },
        { q: "Power = ?", o: ["VI", "IR", "I²R", "Both a & c"], a: 3 },
        { q: "1 kWh = ? Joules", o: ["3600 J", "36000 J", "3.6 × 10⁶ J", "3.6 × 10⁵ J"], a: 2 }
    ]}},
    'phys_std9_magnetic': { 'std9': { id: 'phys_std9_magnetic_quiz', title: 'Magnetic Effects of Electric Current Quiz', pointsPerCorrect: 15, questions: [
        { q: "The magnetic field inside a solenoid is:", o: ["Weak", "Zero", "Strong and uniform", "Non-uniform"], a: 2 },
        { q: "The direction of magnetic field around a conductor is given by:", o: ["Fleming’s right-hand rule", "Fleming’s left-hand rule", "Right-hand thumb rule", "None"], a: 2 },
        { q: "The force on a current-carrying conductor in a magnetic field is maximum when angle between field and current is:", o: ["0°", "45°", "90°", "180°"], a: 2 },
        { q: "A compass needle works on the principle of:", o: ["Electrostatics", "Electromagnetism", "Gravitation", "Radiation"], a: 1 },
        { q: "Which device works on electromagnetic induction?", o: ["Motor", "Generator", "Electric bell", "Bulb"], a: 1 }
    ]}},
    // Biology
    'bio_std6_cell': { 'std6': { id: 'bio_std6_cell_quiz', title: 'Cell – Structure and Functions Quiz', pointsPerCorrect: 10, questions: [
        { q: "The basic unit of life is:", o: ["Atom", "Cell", "Tissue", "Organ"], a: 1 },
        { q: "The control center of the cell is:", o: ["Nucleus", "Cytoplasm", "Mitochondria", "Ribosome"], a: 0 },
        { q: "Plant cells have which extra structure absent in animal cells?", o: ["Nucleus", "Cell wall", "Mitochondria", "Ribosomes"], a: 1 },
        { q: "The powerhouse of the cell is:", o: ["Chloroplast", "Mitochondria", "Nucleus", "Vacuole"], a: 1 },
        { q: "Ribosomes are responsible for:", o: ["Photosynthesis", "Protein synthesis", "Respiration", "Excretion"], a: 1 }
    ]}},
    'bio_std6_repro': { 'std6': { id: 'bio_std6_repro_quiz', title: 'Reproduction in Animals Quiz', pointsPerCorrect: 10, questions: [
        { q: "Binary fission occurs in:", o: ["Amoeba", "Hydra", "Humans", "Earthworm"], a: 0 },
        { q: "Budding occurs in:", o: ["Amoeba", "Hydra", "Bacteria", "Paramecium"], a: 1 },
        { q: "Which organ produces sperm in humans?", o: ["Ovary", "Testis", "Uterus", "Kidney"], a: 1 },
        { q: "Fertilization usually takes place in human:", o: ["Uterus", "Ovary", "Oviduct", "Fallopian tube"], a: 3 },
        { q: "Offspring produced by asexual reproduction are:", o: ["Identical to parent", "Different from parent", "Partially similar", "None"], a: 0 }
    ]}},
    'bio_std9_lifeproc': { 'std9': { id: 'bio_std9_lifeproc_quiz', title: 'Life Processes Quiz', pointsPerCorrect: 15, questions: [
        { q: "Which organelle performs photosynthesis?", o: ["Mitochondria", "Chloroplast", "Ribosome", "Nucleus"], a: 1 },
        { q: "Which enzyme is present in saliva?", o: ["Pepsin", "Amylase", "Lipase", "Trypsin"], a: 1 },
        { q: "The excretory unit of kidney is:", o: ["Alveoli", "Nephron", "Neuron", "Villi"], a: 1 },
        { q: "Which blood vessel carries oxygenated blood from lungs to heart?", o: ["Pulmonary vein", "Pulmonary artery", "Aorta", "Vena cava"], a: 0 },
        { q: "In respiration, glucose is broken down into:", o: ["Water only", "Oxygen", "Carbon dioxide and water", "Nitrogen"], a: 2 }
    ]}},
    'bio_std9_heredity': { 'std9': { id: 'bio_std9_heredity_quiz', title: 'Heredity and Evolution Quiz', pointsPerCorrect: 15, questions: [
        { q: "The father of genetics is:", o: ["Charles Darwin", "Mendel", "Lamarck", "Watson"], a: 1 },
        { q: "Inheritance of traits is controlled by:", o: ["Blood", "Hormones", "Genes", "Enzymes"], a: 2 },
        { q: "The theory of natural selection was proposed by:", o: ["Mendel", "Lamarck", "Darwin", "Wallace"], a: 2 },
        { q: "Sex of a child is determined by:", o: ["Mother", "Father", "Both equally", "Chance"], a: 1 },
        { q: "Evolution means:", o: ["Change in traits over generations", "No change", "Sudden appearance of traits", "Only loss of traits"], a: 0 }
    ]}},
    // English
    'eng_std6_tenses': { 'std6': { id: 'eng_std6_tenses_quiz', title: 'Grammar – Tenses Quiz', pointsPerCorrect: 10, questions: [
        { q: "She ____ to school every day. (Present tense)", o: ["go", "goes", "went", "going"], a: 1 },
        { q: "They ____ cricket yesterday.", o: ["plays", "play", "played", "playing"], a: 2 },
        { q: "He ____ reading a book now.", o: ["is", "are", "was", "were"], a: 0 },
        { q: "By next year, I ____ completed the project.", o: ["have", "had", "will have", "having"], a: 2 },
        { q: "We ____ dinner when the guest arrived.", o: ["eat", "are eating", "were eating", "eaten"], a: 2 }
    ]}},
    'eng_std6_letter': { 'std6': { id: 'eng_std6_letter_quiz', title: 'Writing – Letter Writing Quiz', pointsPerCorrect: 10, questions: [
        { q: "A letter written to friends/relatives is called:", o: ["Formal letter", "Informal letter", "Business letter", "Official letter"], a: 1 },
        { q: "Which comes first in a formal letter?", o: ["Subject", "Date", "Salutation", "Receiver’s address"], a: 3 },
        { q: "Which phrase is correct for ending a formal letter?", o: ["Yours lovingly", "Yours sincerely", "Cheers", "Take care"], a: 1 },
        { q: "In a letter to the editor, the subject line should be:", o: ["Short and clear", "Very long", "Unnecessary", "Decorative"], a: 0 },
        { q: "What is the correct sequence?", o: ["Address → Date → Salutation → Body → Closing", "Date → Address → Body → Salutation → Closing", "Salutation → Body → Address → Closing", "Body → Date → Closing → Address"], a: 0 }
    ]}},
    'eng_std9_prose': { 'std9': { id: 'eng_std9_prose_quiz', title: 'Prose – “The Fun They Had” Quiz', pointsPerCorrect: 15, questions: [
        { q: "The story “The Fun They Had” is written by:", o: ["R.K. Narayan", "Isaac Asimov", "Ruskin Bond", "Tagore"], a: 1 },
        { q: "The story is set in the year:", o: ["2050", "2157", "2000", "2020"], a: 1 },
        { q: "Margie hated school because:", o: ["She disliked books", "She had to travel far", "Her mechanical teacher gave test after test", "She had no friends"], a: 2 },
        { q: "Tommy found a:", o: ["Diary", "Printed book", "Computer", "Notebook"], a: 1 },
        { q: "The lesson highlights:", o: ["Value of future technology", "Fun of mechanical learning", "Importance of real schools and teachers", "Online education"], a: 2 }
    ]}},
    'eng_std9_poem': { 'std9': { id: 'eng_std9_poem_quiz', title: 'Poem – “The Road Not Taken” Quiz', pointsPerCorrect: 15, questions: [
        { q: "The poet of “The Road Not Taken” is:", o: ["Robert Frost", "William Wordsworth", "Keats", "Tagore"], a: 0 },
        { q: "The road in the poem is a symbol of:", o: ["Travel", "Choices in life", "Happiness", "Obstacles"], a: 1 },
        { q: "“Two roads diverged in a yellow wood” – here “yellow wood” means:", o: ["Autumn season", "Spring season", "Summer season", "Winter season"], a: 0 },
        { q: "The poet chose the road:", o: ["Most travelled", "Less travelled", "Blocked", "Dangerous"], a: 1 },
        { q: "The message of the poem is:", o: ["Always follow others", "Do not make choices", "Our choices shape our life", "Roads are confusing"], a: 2 }
    ]}}
};
    // --- UI & NAVIGATION ---
    function showLogin() {
        loginView.style.display = 'flex';
        dashboardLayout.style.display = 'none';
    }
    // NEW: Toast Notification Function
    function showToastNotification(message, duration = 4000) {
        const toast = document.createElement('div');
        toast.className = 'toast-notification';
        toast.textContent = message;
        document.body.appendChild(toast);

        // Animate in
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        // Animate out and remove
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 500);
        }, duration);
    }

    function showApp(userData) {
        document.getElementById('user-profile-skeleton').classList.add('hidden');
        document.getElementById('dashboard-stats-skeleton').classList.add('hidden');
        document.getElementById('user-profile').classList.remove('hidden');
        document.getElementById('dashboard-stats-content').classList.remove('hidden');
        updateUserInfo(userData);
        updateWelcomeMessage();
        loginView.style.display = 'none';
        dashboardLayout.style.display = 'block';

        if (searchForm) {
            searchForm.addEventListener('submit', handleSearch);
        }

        if (resetPuzzleButton) {
            resetPuzzleButton.addEventListener('click', renderPuzzle);
        }
        if (dashboardSignOutButton) {
            dashboardSignOutButton.addEventListener('click', () => {
                signOut(auth);
            });
        }
     if (profilePhotoUploadArea && photoUploadInput) {
    profilePhotoUploadArea.addEventListener('click', () => {
        photoUploadInput.click();
    });

    photoUploadInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
            uploadProfilePicture(file);
        }
    });
}
        setupNavigation();
        seedTasksIfEmpty();
        listenForTasks();
        listenForLeaderboard();
        listenForUserUpdates();
        renderVideoLibrary(); // The new function call
        renderPuzzle();
    }

    function setupNavigation() {
        sidebarNav.addEventListener('click', (e) => {
            if (e.target.closest('a')) {
                e.preventDefault();
                const targetId = e.target.closest('a').hash.substring(1);
                switchPage(targetId);
            }
        });
        switchPage('dashboard');
    }

    function switchPage(pageId) {
        const mainContent = document.getElementById('main-content');
        pageContents.forEach(p => p.classList.add('hidden'));
        document.getElementById(`${pageId}-view`).classList.remove('hidden');

        sidebarNav.querySelectorAll('a').forEach(a => a.classList.remove('active'));
        sidebarNav.querySelector(`a[href="#${pageId}"]`).classList.add('active');

        mainContent.classList.remove('dashboard-background', 'tasks-background', 'points-background', 'achievements-background', 'quizzes-background', 'background','puzzles-background',);

        switch (pageId) {
            case 'dashboard':
                mainContent.classList.add('dashboard-background');
                break;
            case 'tasks':
                mainContent.classList.add('tasks-background');
                break;
            case 'points':
                mainContent.classList.add('points-background');
                break;
            case 'achievements':
                mainContent.classList.add('achievements-background');
                break;
            case 'quizzes': // This ID is still used for the view container
                mainContent.classList.add('quizzes-background');
                break;
            case 'puzzles':
                mainContent.classList.add('puzzles-background');
                break;
            case 'runner': // 👈 ADD THIS NEW CASE
                mainContent.classList.add('runner-background');
                launchEcoRunnerGame(); // This function will start the game
                break;
        }
    }

    function updateUserInfo(userData) {
        // Define all variables from userData at the beginning
        const points = userData.points || 0;
        const completed = userData.completedTasks || 0;
        const badges = userData.treeBadges || 0;
        const streak = userData.loginStreak || 0; // This line was the problem. It's now correctly defined.
        const photoUrl = userData.photoURL || (currentUser ? currentUser.photoURL : 'https://i.stack.imgur.com/34AD2.jpg');

        // Update UI elements safely
        if (userPhoto) {
            userPhoto.src = photoUrl;
        }
        if (userNickname) {
            userNickname.textContent = userData.nickname;
        }
        if (userPoints) {
            userPoints.innerHTML = `⭐ ${points} Points`;
        }
        if (userBadges) {
            userBadges.textContent = `⚙️ ${badges} Projects Completed`;
        }
        if (userStreak) {
            userStreak.innerHTML = `🔥 ${streak} Day Streak`;
        }
        if (dashboardPoints) {
            dashboardPoints.textContent = points;
        }
        if (dashboardCompleted) {
            dashboardCompleted.textContent = completed;
        }

        updateAchievements(userData);
    }

    function updateWelcomeMessage() {
        const userNameElement = document.getElementById('user-nickname');
        const userName = userNameElement.textContent || 'Player';
        const currentHour = new Date().getHours();
        let greeting;
        if (currentHour < 12) {
            greeting = 'Good morning';
        } else if (currentHour < 18) {
            greeting = 'Good afternoon';
        } else {
            greeting = 'Good evening';
        }
        const welcomeElement = document.getElementById('welcome-greeting');
        if (welcomeElement) {
            welcomeElement.textContent = `${greeting}, ${userName}!`;
        }
    }
    async function uploadProfilePicture(file) {
    if (!currentUser || !file) return;

    // --- Cloudinary Configuration ---
    const CLOUD_NAME = "dtdkkjk1p"; // 👈 Your Cloud Name is here
    const UPLOAD_PRESET = "stemquest_profiles"; // 👈 Your Upload Preset is here
    const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
    // -----------------------------

    userPhoto.style.opacity = '0.5'; // Show a loading state

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    try {
        // 1. Upload the image to Cloudinary
        const response = await fetch(url, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error('Image upload failed');
        }

        const data = await response.json();
        const imageUrl = data.secure_url; // This is the URL of the uploaded image

        // 2. Save the new image URL to Firestore
        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, {
            photoURL: imageUrl 
        });

        // 3. Update the UI with the new image
        userPhoto.src = imageUrl;
        
    } catch (error) {
        console.error("Error uploading profile picture:", error);
        alert("Error uploading picture. Please try again.");
    } finally {
        userPhoto.style.opacity = '1'; // Reset loading state
    }
}

    function handleSearch(e) {
        e.preventDefault();
        const searchTerm = searchInput.value.trim().toLowerCase();
        if (!searchTerm) return;
        const keywords = {
            'tasks': ['tasks', 'challenges', 'game', 'games', 'play', 'stem', 'science', 'math', 'tech', 'engineering', 'activities', 'experiments', 'missions', 'quests', 'mini-games', 'circuits', 'density', 'physics', 'binary'],
            'points': ['points', 'point', 'leaderboard', 'rank', 'ranking', 'score', 'scores', 'ranks', 'standings'],
            'achievements': ['achievements', 'badges', 'trophy', 'awards', 'medals', 'rewards', 'prizes'],
            'quizzes': ['quiz', 'quizzes', 'test', 'knowledge', 'questions', 'trivia', 'assessments', 'video', 'library', 'concepts'],
            'puzzles': ['puzzle', 'puzzles', 'memory', 'match', 'brain-teasers', 'logic games', 'match game'],
            'dashboard': ['dashboard', 'home', 'main', 'summary', 'overview', 'profile', 'stats']
        };
        let pageFound = null;
        for (const pageId in keywords) {
            if (keywords[pageId].some(keyword => searchTerm.includes(keyword))) {
                pageFound = pageId;
                break;
            }
        }
        if (pageFound) {
            switchPage(pageFound);
            searchInput.value = '';
            searchFeedback.textContent = '';
        } else {
            searchFeedback.textContent = 'Section not found. Try "tasks", "video", "rank", etc.';
            setTimeout(() => {
                searchFeedback.textContent = '';
            }, 3000);
        }
    }

    async function handleUserLogin(user) {
        currentUser = user;
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            const userData = userSnap.data();
            // *** START: Daily Login & Streak Logic ***
            const today = new Date().setHours(0, 0, 0, 0);
            const lastLogin = userData.lastLoginDate ? userData.lastLoginDate.toDate().setHours(0, 0, 0, 0) : null;

            if (lastLogin !== today) {
                const oneDay = 24 * 60 * 60 * 1000;
                const yesterday = new Date(today - oneDay).setHours(0, 0, 0, 0);
                let newStreak = userData.loginStreak || 0;
                let pointsToAdd = 10; // Base daily login points
                let notificationMessage = `Welcome back! +${pointsToAdd} points for your daily login.`;

                if (lastLogin === yesterday) {
                    newStreak++;
                    if (newStreak % 7 === 0) {
                        pointsToAdd += 50; // 7-day streak bonus
                        notificationMessage = `🔥 7-Day Streak! +${pointsToAdd} points bonus!`;
                    } else {
                        notificationMessage = `Streak: ${newStreak} days! +${pointsToAdd} points.`;
                    }
                } else {
                    newStreak = 1; // Reset streak
                }

                await updateDoc(userRef, {
                    points: increment(pointsToAdd),
                    loginStreak: newStreak,
                    lastLoginDate: serverTimestamp()
                });
                showToastNotification(notificationMessage);
            }
            // *** END: Daily Login & Streak Logic ***
            showApp(userData);
        } else {
            const newUser = {
                nickname: user.displayName,
                points: 10, // Start with 10 points for the first login
                completedTasks: 0,
                userId: user.uid,
                treeBadges: 0,
                photoURL: user.photoURL,
                unlockedAchievements: [],
                gamesPlayed: 0,
                puzzlesWon: 0,
                lastLoginDate: serverTimestamp(), // Set initial login date
                loginStreak: 1 // Start streak at 1
            };
            await setDoc(userRef, newUser);
            showToastNotification("Welcome to StemQuest! +10 points for joining!");
            showApp(newUser);
        }
    }

    async function initializeAuth() {
        await setPersistence(auth, browserLocalPersistence);
        authStatus.textContent = 'Connecting...';
        try {
            const result = await getRedirectResult(auth);
            if (result) {
                console.log('Redirect result processed successfully.');
            }
        } catch (error) {
            console.error("Redirect error:", error);
            authStatus.textContent = `Error: ${error.message}`;
        }
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                await handleUserLogin(user);
            } else {
                showLogin();
                authStatus.textContent = "Please sign in to continue.";
            }
        });
    }

    googleSignInButton.addEventListener("click", () => {
        const provider = new GoogleAuthProvider();
        signInWithPopup(auth, provider);
    });
    emailPasswordSigninButton.addEventListener("click", async () => {
        const email = emailSigninInput.value;
        const password = passwordSigninInput.value;

        if (!email || !password) {
            authStatus.textContent = "Please enter both email and password.";
            return;
        }

        authStatus.textContent = "Signing in...";
        try {
            await signInWithEmailAndPassword(auth, email, password);
            // On successful login, onAuthStateChanged will handle showApp()
            authStatus.textContent = "Signed in successfully!";
        } catch (error) {
            console.error("Email/Password sign-in error:", error);
            let errorMessage = "Sign-in failed. Please check your credentials.";
            if (error.code === 'auth/user-not-found') {
                errorMessage = "No account found with this email. Please register or check your email.";
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = "Incorrect password. Please try again.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Invalid email address format.";
            }
            authStatus.textContent = errorMessage;
        }
    });
    function listenForUserUpdates() {
        if (!currentUser) return;
        const userDocRef = doc(db, usersCollectionPath, currentUser.uid);
        onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                const userData = doc.data();
                updateUserInfo(userData);
                renderFeaturedTask(userData);
                renderFeaturedMonthlyTask(userData);
            }
        });
    }

    function listenForTasks() {
        const challengesCol = collection(db, challengesCollectionPath);
        onSnapshot(challengesCol,
            (snapshot) => {
                tasksGrid.innerHTML = '';
                allTasks = [];
                if (snapshot.empty) {
                    console.log("No challenges in Firestore, using default tasks.");
                    allTasks = defaultTasks;
                } else {
                    snapshot.forEach(doc => allTasks.push({
                        id: doc.id,
                        ...doc.data()
                    }));
                }
                allTasks.forEach(challenge => {
                    tasksGrid.appendChild(createTaskCard(challenge));
                });
            },
            (error) => {
                console.error("Error listening for tasks:", error);
                tasksGrid.innerHTML = '';
                allTasks = defaultTasks;
                allTasks.forEach(challenge => {
                    tasksGrid.appendChild(createTaskCard(challenge));
                });
            }
        );
    }

    function createTaskCard(challenge) {
    const card = document.createElement('div');
    card.className = "bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border dark:border-gray-700 flex flex-col text-center items-center";
    
    // The innerHTML now uses the new button structure
    card.innerHTML = `
        <div class="flex-grow w-full">
            <div class="text-5xl mb-4">${challenge.icon}</div>
            <h3 class="text-xl font-bold mb-2 text-gray-900 dark:text-white">${challenge.title}</h3>
            <p class="card-description mb-4">${challenge.description}</p>
        </div>
        <div class="text-yellow-500 font-bold text-lg mt-2 mb-4">⭐ ${challenge.points} Points</div>
        <div class="mt-auto w-full flex justify-center">
            <button type="button" class="uiverse-btn">
              <strong>START TASK</strong>
              <div class="container-stars">
                <div class="stars"></div>
              </div>
              <div class="glow">
                <div class="circle"></div>
                <div class="circle"></div>
              </div>
            </button>
        </div>
    `;

    // The query selector now looks for the new button class
    card.querySelector('.uiverse-btn').onclick = () => openMiniGame(challenge.id);
    return card;
}

    function createFeaturedTaskCard(challenge) {
    const card = document.createElement('div');
    card.className = "bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm p-6 rounded-2xl shadow-md border dark:border-gray-700 flex flex-col";
    
    // This innerHTML also uses the new button structure
    card.innerHTML = `
        <div class="flex-grow">
            <h3 class="text-xl font-bold mb-2 text-gray-900 dark:text-white">${challenge.icon} ${challenge.title}</h3>
            <p class="card-description mb-4">${challenge.description}</p>
        </div>
        <div class="text-right text-yellow-500 font-bold text-lg mt-2 mb-4">⭐ ${challenge.points} Points</div>
        <div class="mt-auto w-full flex justify-center">
            <button type="button" class="uiverse-btn">
              <strong>START TASK</strong>
              <div class="container-stars">
                <div class="stars"></div>
              </div>
              <div class="glow">
                <div class="circle"></div>
                <div class="circle"></div>
              </div>
            </button>
        </div>
    `;
    
    card.querySelector('.uiverse-btn').onclick = () => openMiniGame(challenge.id);
    return card;
}

    let activeGame = {
        cleanup: () => {}
    };

    function listenForLeaderboard() {
        const usersQuery = query(collection(db, usersCollectionPath), orderBy("points", "desc"), limit(10));
        onSnapshot(usersQuery, (snapshot) => {
            leaderboard.innerHTML = '';
            let rank = 1;
            snapshot.forEach(doc => {
                const user = doc.data();
                if (currentUser && user.userId === currentUser.uid) {
                    dashboardRank.textContent = `#${rank}`;
                }
                const rankIcon = ['🥇', '🥈', '🥉'][rank - 1] || `<span class="font-bold text-gray-500">${rank}</span>`;
                const entry = document.createElement('div');
                let bgClass = 'hover:bg-gray-100/50 dark:hover:bg-white/10';
                if (rank === 1) bgClass = 'bg-yellow-100/50 dark:bg-yellow-500/10';
                if (currentUser && user.userId === currentUser.uid) bgClass += ' border-2 border-cyan-500';

                // --- FIX STARTS HERE ---
                let certLink = '';
                if (rank <= 3) {
                    certLink = `<a class="cert-link" data-name="${user.nickname}" data-rank="${rank}" data-points="${user.points}">Generate Certificate</a>`;
                }
                // --- FIX ENDS HERE ---

                entry.className = `flex justify-between items-center p-3 rounded-lg transition-colors ${bgClass}`;

                // --- HTML IS UPDATED HERE ---
                entry.innerHTML = `<div class="flex items-center gap-4">
                                            <span class="text-2xl w-8 text-center">${rankIcon}</span>
                                            <div class="flex items-center">
                                                <span class="font-medium text-gray-800 dark:text-gray-200">${user.nickname}</span>
                                                ${certLink}
                                            </div>
                                        </div>
                                        <span class="font-bold text-yellow-500">⭐ ${user.points}</span>`;
                leaderboard.appendChild(entry);
                rank++;
            });
        }, (error) => {
            console.error("Error listening for leaderboard:", error);
        });
    }

    function updateAchievements(userData) {
        if (!achievementsGrid) return;
        achievementsGrid.innerHTML = '';
        const unlockedCustom = userData.unlockedAchievements || [];

        achievements.forEach(ach => {
            let isUnlocked = false;

            // Check unlock condition based on achievement type
            switch (ach.type) {
                case 'points':
                    isUnlocked = (userData.points || 0) >= ach.value;
                    break;
                case 'tasks':
                    isUnlocked = (userData.completedTasks || 0) >= ach.value;
                    break;
                case 'trees':
                    isUnlocked = (userData.treeBadges || 0) >= ach.value;
                    break;
                case 'games':
                    isUnlocked = (userData.gamesPlayed || 0) >= ach.value;
                    break;
                case 'puzzles':
                    isUnlocked = (userData.puzzlesWon || 0) >= ach.value;
                    break;
                case 'custom':
                    isUnlocked = unlockedCustom.includes(ach.id);
                    break;
            }

            const card = document.createElement('div');
            card.className = `p-6 rounded-2xl text-center shadow-md backdrop-blur-sm border ${isUnlocked ? 'bg-cyan-500/20 border-cyan-500/30' : 'bg-gray-500/20 border-gray-500/30'}`;
            card.innerHTML = `
                <div class="text-5xl mb-3 ${isUnlocked ? '' : 'opacity-30 grayscale'}">${ach.icon}</div>
                <h4 class="font-bold text-gray-800 dark:text-white">${ach.title}</h4>
                <p class="text-xs text-gray-600 dark:text-gray-300">${ach.description}</p>
            `;
            achievementsGrid.appendChild(card);
        });
    }
    // --- NEW ACHIEVEMENT UNLOCKING SYSTEM ---
    async function unlockAchievement(achievementId) {
        if (!currentUser) return;

        const userDocRef = doc(db, usersCollectionPath, currentUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            const userData = userDoc.data();
            const unlocked = userData.unlockedAchievements || [];

            if (!unlocked.includes(achievementId)) {
                const newUnlocked = [...unlocked, achievementId];
                await updateDoc(userDocRef, { unlockedAchievements: newUnlocked });
                // Optional: Show a notification to the user
                const achievement = achievements.find(a => a.id === achievementId);
                if (achievement) {
                    console.log(`%c ACHIEVEMENT UNLOCKED: ${achievement.title}`, 'color: #f59e0b; font-weight: bold;');
                    // You could add a more visual pop-up alert here later
                }
            }
        }
    }

function renderVideoLibrary() {
    quizzesGrid.innerHTML = ''; 

    const subjectOrder = ['maths', 'physics', 'chemistry', 'biology', 'english'];

    subjectOrder.forEach(subjectKey => {
        const subjectData = videoLibrary[subjectKey];
        if (!subjectData) return;

        const subjectName = subjectKey.charAt(0).toUpperCase() + subjectKey.slice(1);
        const subjectContainer = document.createElement('div');
        const subjectHeading = document.createElement('h3');
        subjectHeading.className = "text-2xl font-bold mb-4 text-gray-900 dark:text-white border-l-4 border-cyan-500 pl-4";
        subjectHeading.textContent = subjectName;

        const videoGrid = document.createElement('div');
        videoGrid.className = "flex justify-center";

        // Create a single card for the whole subject
        const card = document.createElement('div');
        card.className = "bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border dark:border-gray-700 flex flex-col text-center items-center w-full max-w-md";
        
        // This button now stores the subject key (e.g., 'maths')
        card.innerHTML = `
            <div class="w-full mb-4">
                <img src="${subjectData.image}" alt="${subjectName}" class="rounded-xl w-full object-cover aspect-video">
            </div>
            <p class="text-sm font-semibold text-cyan-500 dark:text-cyan-400 mb-1 tracking-wider uppercase">${subjectName}</p>
            <h4 class="font-bold text-xl text-gray-800 dark:text-white mb-2 flex-grow">Learn ${subjectName} Concepts</h4>
            <p class="card-description text-base mb-4">Select a grade and topic to watch videos and take quizzes.</p>
            <button data-subject-key="${subjectKey}" class="btn btn-primary w-full mt-auto ai-quiz-btn">
                Choose a Topic
            </button>
        `;
        videoGrid.appendChild(card);
        
        subjectContainer.appendChild(subjectHeading);
        subjectContainer.appendChild(videoGrid);
        quizzesGrid.appendChild(subjectContainer);
    });

    // Event listener now gets the 'subjectKey'
    document.querySelectorAll('.ai-quiz-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const subjectKey = e.currentTarget.dataset.subjectKey;
            openStandardSelectionModal(subjectKey);
        });
    });
}
    /**
     * Opens a stylish modal to show a video, now styled with dedicated CSS.
     */
function openLearnAboutModal(videoId, standard) {
    const videoData = Object.values(videoLibrary)
        .flatMap(subject => [...(subject.std6 || []), ...(subject.std9 || [])])
        .find(v => v.id === videoId);
    
    if (!videoData) {
        console.error("Video not found for modal:", videoId);
        return;
    }

    const modalContainer = document.createElement('div');
    modalContainer.className = "fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4";
    modalContainer.id = "learn-about-modal";

    // MODIFICATION 1: The "modal-footer" and "start-ai-quiz-btn" are added back.
    modalContainer.innerHTML = `
        <div class="modal-content" style="padding: 2rem; gap: 1.5rem;">
            <div class="modal-header">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Learn About: ${videoData.title}</h2>
                <button id="learn-modal-close-button" class="text-2xl font-bold text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">&times;</button>
            </div>
            <div class="modal-video-wrapper">
                <iframe
                    src="https://www.youtube.com/embed/${videoData.videoId}?autoplay=1&modestbranding=1&rel=0"
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen>
                </iframe>
            </div>
            <div class="modal-footer">
                <button id="start-ai-quiz-btn" class="btn-start-quiz">
                    I'm Ready, Start the Quiz!
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modalContainer);

    // MODIFICATION 2: This function now ONLY closes the modal.
    const closeModal = () => {
        document.getElementById('learn-about-modal')?.remove();
    };

    // MODIFICATION 3: The '×' button now only closes the modal.
    document.getElementById('learn-modal-close-button').addEventListener('click', closeModal);

    // MODIFICATION 4: The new button handles closing the modal AND starting the quiz.
    document.getElementById('start-ai-quiz-btn').addEventListener('click', () => {
        closeModal();
        generateAndStartAIQuiz(videoId, standard);
    });
}

    // --- NEW FUNCTIONS FOR GRADE SELECTION MODAL ---

// This function shows the grade selection modal and makes the buttons work.
function openStandardSelectionModal(subjectKey) {
    const modal = document.getElementById('standard-selection-modal');
    const closeBtn = document.getElementById('standard-modal-close-button');
    // Safety check to ensure the modal exists in the HTML
    if (!modal || !closeBtn) {
        console.error("Standard selection modal not found in HTML!");
        return;
    }
    
    modal.classList.remove('hidden');

    // This function will run when a grade button (6th or 9th) is clicked.
    const handleStandardSelect = (e) => {
        const selectedStandard = e.currentTarget.dataset.standard;
        closeStandardSelectionModal();
        
        // BUG FIX: This now correctly calls the function to show TOPIC options
        // instead of trying to open the video directly.
        openTopicSelectionModal(subjectKey, selectedStandard);
    };
    
    // Find the grade buttons and attach the click event listener.
    modal.querySelectorAll('.standard-select-btn').forEach(button => {
        // { once: true } prevents bugs if the modal is opened multiple times.
        button.addEventListener('click', handleStandardSelect, { once: true });
    });
    
    // Make the close (X) button work.
    closeBtn.addEventListener('click', closeStandardSelectionModal, { once: true });
}
// ADD THIS ENTIRE NEW FUNCTION
function openTopicSelectionModal(subjectKey, standard) {
    const modal = document.getElementById('topic-selection-modal');
    const closeBtn = document.getElementById('topic-modal-close-button');
    const container = document.getElementById('topic-buttons-container');
    if (!modal || !closeBtn || !container) {
        console.error("Topic selection modal elements not found in HTML!");
        return;
    }

    // Clear any previous topic buttons
    container.innerHTML = '';

    // Get the topics for the selected subject and grade
    const topics = videoLibrary[subjectKey]?.[standard] || [];

    if (topics.length === 0) {
        container.innerHTML = `<p class="text-gray-500 md:col-span-2">No topics found for this selection.</p>`;
    } else {
        // Create a button for each topic
        topics.forEach(topic => {
            const button = document.createElement('button');
            button.className = 'btn btn-secondary text-base';
            button.textContent = topic.title;
            button.dataset.videoId = topic.id; // Store the specific video ID
            
            button.addEventListener('click', () => {
                closeTopicSelectionModal();
                openLearnAboutModal(topic.id, standard);
            }, { once: true });

            container.appendChild(button);
        });
    }

    modal.classList.remove('hidden');

    const closeTopicSelectionModal = () => {
        modal.classList.add('hidden');
    };

    closeBtn.addEventListener('click', closeTopicSelectionModal, { once: true });
}
// This function simply hides the modal.
function closeStandardSelectionModal() {
    const modal = document.getElementById('standard-selection-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}
/**
 * Shuffles questions from the manual dataset and starts a quiz, mimicking AI generation.
 * @param {string} videoId - The ID of the video from our videoLibrary.
 */
async function generateAndStartAIQuiz(videoId, standard) { // Now accepts 'standard'
    const loadingModal = document.createElement('div');
    loadingModal.className = "fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-4 text-center";
    
    // MODIFIED: Logic to display the correct grade name
    let gradeText = '';
    if (standard === 'std6') {
        gradeText = '6th Grade';
    } else if (standard === 'std9') {
        gradeText = '9th Grade';
    }

    loadingModal.innerHTML = `<p class="text-2xl font-semibold text-white animate-pulse">🤖 Accessing AI...</p><p class="text-white mt-2">Generating quiz for ${gradeText}. Please wait.</p>`;
    document.body.appendChild(loadingModal);

    await new Promise(resolve => setTimeout(resolve, 3000)); // Simulate AI generation

    try {
        const quizBank = manualQuizzes[videoId]?.[standard];

        if (!quizBank || !quizBank.questions || quizBank.questions.length === 0) {
            throw new Error(`No quiz questions found for this topic and standard (${standard}).`);
        }

        const questionsPerQuiz = 5;
        const shuffledQuestions = [...quizBank.questions];
        for (let i = shuffledQuestions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledQuestions[i], shuffledQuestions[j]] = [shuffledQuestions[j], shuffledQuestions[i]];
        }
        const selectedQuestions = shuffledQuestions.slice(0, questionsPerQuiz);

        const newQuizObject = {
            ...quizBank,
            questions: selectedQuestions
        };

        startQuiz(newQuizObject);
        unlockAchievement('knowledge-seeker');

    } catch (error) {
        console.error("Error preparing quiz:", error);
        alert("Sorry, there was an error preparing the quiz. " + error.message);
    } finally {
        loadingModal.remove();
    }
}
    function openSubmissionModal(challenge) {
        currentChallenge = challenge;
        modalIcon.textContent = challenge.icon;
        modalTitle.textContent = challenge.title;
        modalDescription.textContent = challenge.description;
        modalPoints.textContent = challenge.points;
        modal.style.display = 'block';
        setTimeout(() => {
            modalBackdrop.classList.add('show');
            modal.classList.add('show');
        }, 10);
    }

    function closeSubmissionModal() {
        modalBackdrop.classList.remove('show');
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
            submissionForm.reset();
        }, 300);
    }

    cancelButton.addEventListener('click', closeSubmissionModal);
    modalBackdrop.addEventListener('click', closeSubmissionModal);

    submissionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentChallenge || !currentUser) return;
        const userRef = doc(db, usersCollectionPath, currentUser.uid);
        
        // Always update for a regular task
        await updateDoc(userRef, {
            points: increment(currentChallenge.points),
            completedTasks: increment(1)
        });

        closeSubmissionModal();
    });

/**
     * Starts a quiz. It now expects a full quiz object.
     * @param {object} quizData - The full quiz object.
     */
    function startQuiz(quizData) {
        if (!quizData || typeof quizData !== 'object' || !quizData.questions) {
            console.error("Invalid quiz data provided:", quizData);
            alert("Sorry, the quiz data is invalid.");
            return;
        }

        currentQuiz = quizData;
        currentQuestionIndex = 0;
        userAnswers = new Array(currentQuiz.questions.length).fill(null);
        quizModalContainer.classList.remove('hidden');
        renderQuestion();
    }


    function closeQuiz() {
        quizModalContainer.classList.add('hidden');
    }

    function renderQuestion() {
        const question = currentQuiz.questions[currentQuestionIndex];
        quizTitle.textContent = currentQuiz.title;
        quizProgress.textContent = `Question ${currentQuestionIndex + 1} of ${currentQuiz.questions.length}`;
        quizQuestion.textContent = question.q;
        quizOptions.innerHTML = '';
        question.o.forEach((option, index) => {
            const optionEl = document.createElement('div');
            optionEl.className = 'quiz-option p-4 border-2 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors';
            optionEl.textContent = option;
            if (userAnswers[currentQuestionIndex] === index) {
                optionEl.classList.add('selected');
            }
            optionEl.onclick = () => selectAnswer(index);
            quizOptions.appendChild(optionEl);
        });
        quizPrevButton.disabled = currentQuestionIndex === 0;
        quizNextButton.classList.toggle('hidden', currentQuestionIndex === currentQuiz.questions.length - 1);
        quizSubmitButton.classList.toggle('hidden', currentQuestionIndex !== currentQuiz.questions.length - 1);
    }

    function selectAnswer(index) {
        userAnswers[currentQuestionIndex] = index;
        renderQuestion();
    }

    async function submitQuiz() {
        quizLoading.classList.remove('hidden');
        const manualResult = evaluateQuizManually();
        showResults(manualResult);
        saveQuizResultsToFirestore(manualResult.score);
        quizLoading.classList.add('hidden');
        closeQuiz();
    }

    function evaluateQuizManually() {
        let score = 0;
        const results = userAnswers.map((answer, index) => {
            const isCorrect = answer === currentQuiz.questions[index].a;
            if (isCorrect) score++;
            return isCorrect;
        });
        return {
            score,
            results
        };
    }

    function showResults(result) {
        const totalQuestions = currentQuiz.questions.length;
        resultsModalContainer.classList.remove('hidden');
        resultsScore.textContent = `${result.score} / ${totalQuestions}`;
        const pointsAwarded = result.score * currentQuiz.pointsPerCorrect;
        resultsSummary.textContent = `You earned ⭐ ${pointsAwarded} points!`;
        resultsDetails.innerHTML = '';
        currentQuiz.questions.forEach((q, index) => {
            const isCorrect = result.results[index];
            const userAnswer = userAnswers[index] !== null ? q.o[userAnswers[index]] : "No answer";
            const correctAnswer = q.o[q.a];
            const resultEl = document.createElement('div');
            resultEl.className = `p-3 rounded-lg ${isCorrect ? 'bg-green-100 dark:bg-green-900/50' : 'bg-red-100 dark:bg-red-900/50'}`;
            resultEl.innerHTML = `
                <p class="font-semibold text-gray-800 dark:text-gray-200">${index + 1}. ${q.q}</p>
                <p class="text-sm ${isCorrect ? 'text-cyan-700 dark:text-cyan-300' : 'text-red-700 dark:text-red-300'}">Your answer: ${userAnswer}</p>
                ${!isCorrect ? `<p class="text-sm text-gray-600 dark:text-gray-400">Correct answer: ${correctAnswer}</p>` : ''}
            `;
            resultsDetails.appendChild(resultEl);
        });
    }

    async function saveQuizResultsToFirestore(score) {
        const pointsAwarded = score * currentQuiz.pointsPerCorrect;
        unlockAchievement('knowledge-seeker');
        if (score === currentQuiz.questions.length) {
            unlockAchievement('straight-as');
        }
        if (!currentUser || pointsAwarded === 0) return;
        const userRef = doc(db, usersCollectionPath, currentUser.uid);
        await updateDoc(userRef, {
            points: increment(pointsAwarded)
        });
        const attemptRef = collection(db, quizAttemptsCollectionPath);
        await addDoc(attemptRef, {
            userId: currentUser.uid,
            quizId: currentQuiz.id,
            score: score,
            totalQuestions: currentQuiz.questions.length,
            pointsAwarded: pointsAwarded,
            timestamp: serverTimestamp()
        });
    }

    quizCloseButton.addEventListener('click', closeQuiz);
    quizNextButton.addEventListener('click', () => {
        currentQuestionIndex++;
        renderQuestion();
    });
    quizPrevButton.addEventListener('click', () => {
        currentQuestionIndex--;
        renderQuestion();
    });
    quizSubmitButton.addEventListener('click', submitQuiz);
    resultsCloseButton.addEventListener('click', () => resultsModalContainer.classList.add('hidden'));

    async function seedTasksIfEmpty() {
        try {
            const challengesCol = collection(db, challengesCollectionPath);
            const snapshot = await getDoc(doc(challengesCol, 'simple-circuit'));
            if (!snapshot.exists()) {
                const batch = writeBatch(db);
                defaultTasks.forEach(challenge => {
                    const docRef = doc(db, challengesCollectionPath, challenge.id);
                    batch.set(docRef, challenge);
                });
                await batch.commit();
            }
        } catch (error) {
            console.warn("Could not seed challenges.", error);
        }
    }
    const puzzleIcons = ['🔬', '➗', '🧬', '🧪', '🤖', '🧲', '💡', '⚛️'];
    let flippedCards = [];
    let lockBoard = false;
    let wrongAttempts = 0;

    function createShuffledDeck() {
        const fullDeck = [...puzzleIcons, ...puzzleIcons];
        for (let i = fullDeck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [fullDeck[i], fullDeck[j]] = [fullDeck[j], fullDeck[i]];
        }
        return fullDeck;
    }

    function renderPuzzle() {
        puzzleGrid.innerHTML = '';
        puzzlePointsAwarded = false;
        wrongAttempts = 0;
        updateAttemptsCounter();
        puzzleFeedback.textContent = '';
        const deck = createShuffledDeck();
        deck.forEach(icon => {
            const card = document.createElement('div');
            card.className = 'puzzle-card';
            card.dataset.icon = icon;
            card.innerHTML = `
                <div class="card-face card-back">?</div>
                <div class="card-face card-front">${icon}</div>
            `;
            card.addEventListener('click', handleCardClick);
            puzzleGrid.appendChild(card);
        });
    }

    function handleCardClick(e) {
        const clickedCard = e.currentTarget;
        if (lockBoard || clickedCard.classList.contains('flipped') || clickedCard.classList.contains('matched')) return;
        clickedCard.classList.add('flipped');
        flippedCards.push(clickedCard);
        if (flippedCards.length === 2) {
            checkForMatch();
        }
    }

    function checkForMatch() {
        lockBoard = true;
        const [cardOne, cardTwo] = flippedCards;
        if (cardOne.dataset.icon === cardTwo.dataset.icon) {
            setTimeout(() => {
                cardOne.classList.add('matched');
                cardTwo.classList.add('matched');
                resetBoard();
                checkForWin();
            }, 500);
        } else {
            setTimeout(() => {
                cardOne.classList.remove('flipped');
                cardTwo.classList.remove('flipped');
                wrongAttempts++;
                updateAttemptsCounter();
                resetBoard();
            }, 1000);
        }
    }

    function resetBoard() {
        [flippedCards, lockBoard] = [
            [], false
        ];
    }
    async function checkForWin() {
        if (puzzlePointsAwarded) return;
        const allCards = document.querySelectorAll('.puzzle-card');
        const matchedCards = document.querySelectorAll('.puzzle-card.matched');
        if (allCards.length > 0 && allCards.length === matchedCards.length) {
            const finalScore = Math.max(0, 50 - (wrongAttempts * 5));
            puzzleFeedback.textContent = `You won! Score: ${finalScore} points!`;
            puzzleFeedback.className = 'text-center mt-4 h-6 font-semibold text-cyan-400';
            if (currentUser && !puzzlePointsAwarded) {
                const userRef = doc(db, usersCollectionPath, currentUser.uid);
                unlockAchievement('puzzle-solver');
                await updateDoc(userRef, {
                    points: increment(finalScore),
                    puzzlesWon: increment(1) // <-- ADD THIS LINE
                });
                puzzlePointsAwarded = true;
            }
        }
    }

    function updateAttemptsCounter() {
        const attemptsEl = document.getElementById('wrong-attempts');
        if (attemptsEl) {
            attemptsEl.textContent = wrongAttempts;
        }
    }
    // --- CERTIFICATE LOGIC ---
    const certificateView = document.getElementById('certificate-view');
    const certCloseButton = document.getElementById('cert-close-button');

    function generateCertificate(name, rank, points) {
        unlockAchievement('certified-champion');
        const certContent = document.getElementById('certificate-content');
        const certName = document.getElementById('cert-name');
        const certRank = document.getElementById('cert-rank');
        const certRankBadge = document.getElementById('cert-rank-badge');
        const certDate = document.getElementById('cert-date');

        // Populate the data
        certName.textContent = name;
        certRank.textContent = `Rank #${rank} with ${points} points`;
        certDate.textContent = `Awarded on: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`;

        // Updated rankInfo with border, text, and NEW background classes
        const rankInfo = {
            1: { medal: '🥇', css: 'cert-gold', textCss: 'text-gold', bgCss: 'cert-bg-gold' },
            2: { medal: '🥈', css: 'cert-silver', textCss: 'text-silver', bgCss: 'cert-bg-silver' },
            3: { medal: '🥉', css: 'cert-bronze', textCss: 'text-bronze', bgCss: 'cert-bg-bronze' }
        };

        // --- Class Toggling Logic ---
        const currentRankInfo = rankInfo[rank];

        // 1. Clear all old classes
        certContent.classList.remove('cert-gold', 'cert-silver', 'cert-bronze', 'cert-bg-gold', 'cert-bg-silver', 'cert-bg-bronze');
        certName.classList.remove('text-gold', 'text-silver', 'text-bronze');
        certRank.classList.remove('text-gold', 'text-silver', 'text-bronze');

        // 2. Add the new classes for the current rank
        certRankBadge.innerHTML = `<div class="cert-medal-emoji">${currentRankInfo.medal}</div>`;
        certContent.classList.add(currentRankInfo.css, currentRankInfo.bgCss); // Add both border and background classes
        certName.classList.add(currentRankInfo.textCss);
        certRank.classList.add(currentRankInfo.textCss);

        // Show the certificate
        certificateView.classList.remove('hidden');
    }

    // Event listener for the "Generate Certificate" links on the leaderboard
    leaderboard.addEventListener('click', (e) => {
        if (e.target.classList.contains('cert-link')) {
            const { name, rank, points } = e.target.dataset;
            generateCertificate(name, rank, points);
        }
    });

    // Event listener for the close button
    certCloseButton.addEventListener('click', () => {
        certificateView.classList.add('hidden');
    });

    // --- Certificate Download Logic ---
    const certDownloadButton = document.getElementById('cert-download-button');
    const certNameForFileName = document.getElementById('cert-name');

    if (certDownloadButton) {
        certDownloadButton.addEventListener('click', () => {
            const certificateContent = document.getElementById('certificate-content');
            const certNameForFileName = document.getElementById('cert-name');

            // 1. Hide buttons before capture
            certDownloadButton.style.visibility = 'hidden';
            certCloseButton.style.visibility = 'hidden';

            html2canvas(certificateContent, {
                scale: 2,
                useCORS: true,
                backgroundColor: null
            }).then(canvas => {
                // 2. Show buttons again after capture is complete
                certDownloadButton.style.visibility = 'visible';
                certCloseButton.style.visibility = 'visible';

                // 3. Create image and trigger download
                const imgData = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                const fileName = `STEMQuest_Certificate_${certNameForFileName.textContent.replace(' ', '_')}.png`;
                link.download = fileName;
                link.href = imgData;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

            }).catch(err => {
                // 4. Also show buttons again if there is an error
                certDownloadButton.style.visibility = 'visible';
                certCloseButton.style.visibility = 'visible';
                console.error("Error generating certificate image:", err);
                alert("Failed to download certificate. Please try again.");
            });
        });
    }
async function renderFeaturedTask(userData) {
    const featuredTaskContainer = document.getElementById('featured-task-container');
    if (!featuredTaskContainer) return;

    const getWeekId = (d) => {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return `${d.getUTCFullYear()}-W${Math.ceil((((d - yearStart) / 86400000) + 1) / 7)}`;
    };

    const weekId = getWeekId(new Date());
    const taskForWeek = defaultTasks[parseInt(weekId.split('-W')[1]) % defaultTasks.length];
    const bonusId = `${weekId}-${taskForWeek.id}`;
    const bonusPoints = 10;
    const isBonusClaimed = userData.lastBonusTaskCompleted === bonusId;

    currentlyFeaturedTask = {
        id: taskForWeek.id,
        bonusId: bonusId,
        bonusPoints: bonusPoints,
        isClaimed: isBonusClaimed
    };

    let bonusBadgeHTML = '';
    if (isBonusClaimed) {
        bonusBadgeHTML = `<div class="absolute top-0 right-0 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl">✅ Bonus Claimed</div>`;
    } else {
        bonusBadgeHTML = `<div class="absolute top-0 right-0 bg-yellow-400 text-gray-900 text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl animate-pulse">⭐ ${bonusPoints} Bonus Points!</div>`;
    }

    // --- UPDATED HTML BLOCK ---
    featuredTaskContainer.innerHTML = `
        <div class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border-2 dark:border-yellow-400/50 border-yellow-400/80 relative h-full flex flex-col">
            ${bonusBadgeHTML}
            <div class="flex-grow">
                <h3 class="text-xl font-bold mb-2 text-gray-900 dark:text-white">${taskForWeek.icon} ${taskForWeek.title}</h3>
                <p class="card-description mb-4">${taskForWeek.description}</p>
            </div>
            <div class="text-right text-yellow-500 font-bold text-lg mt-2 mb-4">⭐ ${taskForWeek.points} Points</div>
            <div class="mt-auto w-full flex justify-center">
                <button type="button" class="uiverse-btn">
                    <strong>START TASK</strong>
                    <div class="container-stars">
                        <div class="stars"></div>
                    </div>
                    <div class="glow">
                        <div class="circle"></div>
                        <div class="circle"></div>
                    </div>
                </button>
            </div>
        </div>
    `;

    // --- UPDATED EVENT LISTENER ---
    featuredTaskContainer.querySelector('.uiverse-btn').addEventListener('click', () => {
        openMiniGame(taskForWeek.id);
    });
}
async function renderFeaturedMonthlyTask(userData) {
    const monthlyTaskContainer = document.getElementById('featured-monthly-task-container');
    if (!monthlyTaskContainer) return;

    const monthIndex = new Date().getMonth();
    const taskForMonth = defaultTasks[monthIndex % defaultTasks.length];
    const monthId = new Date().toISOString().slice(0, 7);
    const bonusId = `${monthId}-${taskForMonth.id}`;
    const bonusPoints = 50;
    const isBonusClaimed = userData.lastMonthlyBonusCompleted === bonusId;

    currentlyFeaturedMonthlyTask = {
        id: taskForMonth.id,
        bonusId: bonusId,
        bonusPoints: bonusPoints,
        isClaimed: isBonusClaimed
    };

    let bonusBadgeHTML = '';
    if (isBonusClaimed) {
        bonusBadgeHTML = `<div class="absolute top-0 right-0 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl">✅ Bonus Claimed</div>`;
    } else {
        bonusBadgeHTML = `<div class="absolute top-0 right-0 bg-purple-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl animate-pulse">🌟 ${bonusPoints} Monthly Bonus!</div>`;
    }
    
    // --- UPDATED HTML BLOCK ---
    monthlyTaskContainer.innerHTML = `
        <div class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border-2 dark:border-purple-400/50 border-purple-400/80 relative h-full flex flex-col">
            ${bonusBadgeHTML}
            <div class="flex-grow">
                 <h3 class="text-xl font-bold mb-2 text-gray-900 dark:text-white">${taskForMonth.icon} ${taskForMonth.title}</h3>
                <p class="card-description mb-4">${taskForMonth.description}</p>
            </div>
            <div class="text-right text-yellow-500 font-bold text-lg mt-2 mb-4">⭐ ${taskForMonth.points} Points</div>
            <div class="mt-auto w-full flex justify-center">
                <button type="button" class="uiverse-btn">
                    <strong>START TASK</strong>
                    <div class="container-stars">
                        <div class="stars"></div>
                    </div>
                    <div class="glow">
                        <div class="circle"></div>
                        <div class="circle"></div>
                    </div>
                </button>
            </div>
        </div>
    `;

    // --- UPDATED EVENT LISTENER ---
    monthlyTaskContainer.querySelector('.uiverse-btn').addEventListener('click', () => {
        openMiniGame(taskForMonth.id);
    });
}

    const gameModalContainer = document.getElementById('game-modal-container');
    const gameTitle = document.getElementById('game-title');
    const gameContentArea = document.getElementById('game-content-area');
    const gameCloseButton = document.getElementById('game-close-button');

    gameCloseButton.addEventListener('click', () => {
        if (typeof activeGame.cleanup === 'function') {
            activeGame.cleanup();
        }
        gameModalContainer.classList.add('hidden');
    });
function openMiniGame(taskId) {
    currentTaskIdForGame = taskId;
    gameContentArea.innerHTML = '';
    gameModalContainer.classList.remove('hidden');
    switch (taskId) {
        case 'simple-circuit':
            gameTitle.textContent = 'Circuit Builder';
            launchCircuitBuilderGame(); // Adapted from Energy Saver
            break;
        case 'measure-density':
            gameTitle.textContent = 'Density Calculator';
            launchDensityCalculatorGame(); // New simple game
            break;
        case 'pythagorean-theorem':
            gameTitle.textContent = 'Hypotenuse Calculator';
            launchPythagorasCalculatorGame(); // New simple game
            break;
        case 'gravity-drop':
            gameTitle.textContent = 'Gravity Drop Experiment';
            launchHonorSystemTask(taskId); // New generic completion task
            break;
        case 'acid-base-test':
            gameTitle.textContent = 'Acid/Base Litmus Test';
            launchHonorSystemTask(taskId); // New generic completion task
            break;
        case 'binary-code':
            gameTitle.textContent = 'Binary Code Converter';
            launchBinaryConverterGame(); // New simple game
            break;
        default:
            // This is a catch-all for any other tasks that might not have a dedicated game yet
            gameTitle.textContent = 'Challenge Submission';
            launchHonorSystemTask(taskId);
            break;
    }
}

function launchCircuitBuilderGame() {
    let components = [
        { id: 'battery', name: '🔋 Battery', isConnected: false, isEssential: true },
        { id: 'switch', name: '🕹️ Switch', isConnected: false, isEssential: true },
        { id: 'resistor', name: '⚡ Resistor', isConnected: false, isEssential: true },
        { id: 'bulb', name: '💡 Bulb', isConnected: false, isEssential: true },
        { id: 'capacitor', name: '➕ Capacitor', isConnected: false, isEssential: false },
        { id: 'diode', name: '➡️ Diode', isConnected: false, isEssential: false }
    ];
    let isComplete = false;

    activeGame.cleanup = () => { /* No interval to clear in this version */ };

    gameContentArea.innerHTML = `
        <div class="text-center mb-4">
            <p class="text-lg font-semibold">Connect the essential components to light up the bulb!</p>
            <div id="circuit-bulb" class="text-6xl my-4">⚫</div>
        </div>
        <div id="components-grid" class="grid grid-cols-3 gap-4 text-center"></div>
        <div class="text-center mt-6">
             <button id="complete-circuit-btn" class="btn btn-primary" disabled>Complete Circuit</button>
        </div>
    `;

    const componentsGrid = document.getElementById('components-grid');
    const circuitBulb = document.getElementById('circuit-bulb');
    const completeBtn = document.getElementById('complete-circuit-btn');

    function renderComponents() {
        componentsGrid.innerHTML = '';
        components.forEach(comp => {
            const compEl = document.createElement('div');
            compEl.className = 'p-4 rounded-lg cursor-pointer transition-all duration-200';
            compEl.innerHTML = `<div class="text-4xl">${comp.name.split(' ')[0]}</div><div class="font-semibold">${comp.name.split(' ')[1]}</div>`;
            compEl.classList.add(comp.isConnected ? 'bg-yellow-400 dark:bg-yellow-500 scale-105 shadow-lg' : 'bg-gray-200 dark:bg-gray-700');
            
            compEl.addEventListener('click', () => {
                if (isComplete) return;
                comp.isConnected = !comp.isConnected;
                checkWinCondition();
                renderComponents();
            });
            componentsGrid.appendChild(compEl);
        });
    }

    function checkWinCondition() {
        const essentialConnected = components.filter(c => c.isEssential).every(c => c.isConnected);
        const nonEssentialConnected = components.filter(c => !c.isEssential).some(c => c.isConnected);

        if (essentialConnected && !nonEssentialConnected) {
            circuitBulb.textContent = '💡';
            circuitBulb.classList.add('animate-pulse');
            completeBtn.disabled = false;
            isComplete = true;
        } else {
            circuitBulb.textContent = '⚫';
            circuitBulb.classList.remove('animate-pulse');
            completeBtn.disabled = true;
        }
    }

    completeBtn.addEventListener('click', () => {
        gameContentArea.innerHTML = `
            <div class="text-center p-8 flex flex-col justify-center items-center h-full">
                <h3 class="text-3xl font-bold mb-4 text-cyan-400">Circuit Complete!</h3>
                <p class="text-2xl font-bold text-yellow-500">You earned ⭐ 25 points!</p>
            </div>
        `;
        addPointsForGame(25, 'simple-circuit');
    });

    renderComponents();
}
function launchDensityCalculatorGame() {
    activeGame.cleanup = () => {};

    gameContentArea.innerHTML = `
        <div class="text-center p-4">
            <h3 class="text-xl font-bold mb-4">Density Calculator (ρ = m/V)</h3>
            <div class="space-y-4 max-w-sm mx-auto">
                <div>
                    <label for="mass" class="block font-medium">Mass (m) in grams:</label>
                    <input type="number" id="mass" placeholder="e.g., 100" class="w-full p-2 rounded-lg border dark:bg-gray-700">
                </div>
                <div>
                    <label for="volume" class="block font-medium">Volume (V) in cm³:</label>
                    <input type="number" id="volume" placeholder="e.g., 50" class="w-full p-2 rounded-lg border dark:bg-gray-700">
                </div>
                <button id="calculate-density-btn" class="btn btn-primary w-full">Calculate</button>
                <div id="density-result" class="text-2xl font-bold h-8 mt-4"></div>
            </div>
        </div>
    `;

    const massInput = document.getElementById('mass');
    const volumeInput = document.getElementById('volume');
    const calcBtn = document.getElementById('calculate-density-btn');
    const resultEl = document.getElementById('density-result');

    calcBtn.addEventListener('click', () => {
        const mass = parseFloat(massInput.value);
        const volume = parseFloat(volumeInput.value);

        if (isNaN(mass) || isNaN(volume) || volume <= 0) {
            resultEl.textContent = 'Invalid input!';
            resultEl.classList.add('text-red-500');
            return;
        }
        
        const density = (mass / volume).toFixed(2);
        resultEl.textContent = `Density: ${density} g/cm³`;
        resultEl.classList.remove('text-red-500');

        // Award points for using the calculator
        addPointsForGame(30, 'measure-density');
        calcBtn.textContent = 'Points Awarded!';
        calcBtn.disabled = true;
    });
}
function launchPythagorasCalculatorGame() {
    activeGame.cleanup = () => {};

    gameContentArea.innerHTML = `
        <div class="text-center p-4">
            <h3 class="text-xl font-bold mb-4">Hypotenuse Calculator (a² + b² = c²)</h3>
            <div class="space-y-4 max-w-sm mx-auto">
                <div>
                    <label for="sideA" class="block font-medium">Side 'a':</label>
                    <input type="number" id="sideA" placeholder="e.g., 3" class="w-full p-2 rounded-lg border dark:bg-gray-700">
                </div>
                <div>
                    <label for="sideB" class="block font-medium">Side 'b':</label>
                    <input type="number" id="sideB" placeholder="e.g., 4" class="w-full p-2 rounded-lg border dark:bg-gray-700">
                </div>
                <button id="calculate-hypot-btn" class="btn btn-primary w-full">Calculate Hypotenuse (c)</button>
                <div id="hypot-result" class="text-2xl font-bold h-8 mt-4"></div>
            </div>
        </div>
    `;

    const sideAInput = document.getElementById('sideA');
    const sideBInput = document.getElementById('sideB');
    const calcBtn = document.getElementById('calculate-hypot-btn');
    const resultEl = document.getElementById('hypot-result');

    calcBtn.addEventListener('click', () => {
        const a = parseFloat(sideAInput.value);
        const b = parseFloat(sideBInput.value);

        if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) {
            resultEl.textContent = 'Invalid input!';
            resultEl.classList.add('text-red-500');
            return;
        }
        
        const c = Math.sqrt(a*a + b*b).toFixed(2);
        resultEl.textContent = `Hypotenuse 'c' ≈ ${c}`;
        resultEl.classList.remove('text-red-500');

        addPointsForGame(20, 'pythagorean-theorem');
        calcBtn.textContent = 'Points Awarded!';
        calcBtn.disabled = true;
    });
}
function launchBinaryConverterGame() {
    activeGame.cleanup = () => {};

    gameContentArea.innerHTML = `
        <div class="text-center p-4">
            <h3 class="text-xl font-bold mb-4">Text to Binary Converter</h3>
            <div class="space-y-4 max-w-sm mx-auto">
                <div>
                    <label for="text-input" class="block font-medium">Enter your name:</label>
                    <input type="text" id="text-input" placeholder="e.g., Ada" class="w-full p-2 rounded-lg border dark:bg-gray-700">
                </div>
                <button id="convert-binary-btn" class="btn btn-primary w-full">Convert to Binary</button>
                <div id="binary-result" class="text-lg font-mono break-all h-24 mt-4 p-2 bg-gray-100 dark:bg-gray-700 rounded"></div>
            </div>
        </div>
    `;

    const textInput = document.getElementById('text-input');
    const convertBtn = document.getElementById('convert-binary-btn');
    const resultEl = document.getElementById('binary-result');

    convertBtn.addEventListener('click', () => {
        const text = textInput.value;
        if (!text) {
            resultEl.textContent = 'Please enter some text.';
            return;
        }

        let binaryString = text.split('').map(char => {
            return char.charCodeAt(0).toString(2).padStart(8, '0');
        }).join(' ');

        resultEl.textContent = binaryString;

        addPointsForGame(20, 'binary-code');
        convertBtn.textContent = 'Points Awarded!';
        convertBtn.disabled = true;
    });
}
function launchHonorSystemTask(taskId) {
    activeGame.cleanup = () => {};
    const task = defaultTasks.find(t => t.id === taskId);
    if (!task) {
        console.error("Task not found for honor system:", taskId);
        gameContentArea.innerHTML = `<p class="text-center p-8">Error: Task not found.</p>`;
        return;
    }

    gameContentArea.innerHTML = `
        <div class="text-center p-8 flex flex-col justify-center items-center h-full">
            <div class="text-6xl mb-4">${task.icon}</div>
            <h3 class="text-2xl font-bold mb-4">${task.title}</h3>
            <p class="mb-6 max-w-md">${task.description}</p>
            <button id="complete-honor-btn" class="btn btn-primary">I have completed this experiment!</button>
        </div>
    `;

    document.getElementById('complete-honor-btn').addEventListener('click', () => {
        addPointsForGame(task.points, taskId);
        gameContentArea.innerHTML = `
            <div class="text-center p-8 flex flex-col justify-center items-center h-full">
                <h3 class="text-3xl font-bold mb-4 text-cyan-400">Great Work!</h3>
                <p class="text-2xl font-bold text-yellow-500">You earned ⭐ ${task.points} points!</p>
            </div>
        `;
    });
}
function generateRandomMap(size) {
    let map = Array(size).fill(0).map(() => Array(size).fill(0));

    // 1. Determine Start and End points
    const startR = 1;
    const startC = 1;
    const endR = size - 2;
    const endC = size - 2;

    // 2. Generate a "hidden" path of coordinates. This is our guarantee that a path exists.
    const hiddenPath = [];
    let current = { r: startR, c: startC };
    while (current.r !== endR || current.c !== endC) {
        hiddenPath.push({ ...current });
        if (Math.random() > 0.5 && current.r !== endR) {
            current.r += Math.sign(endR - current.r);
        } else if (current.c !== endC) {
            current.c += Math.sign(endC - current.c);
        } else {
             if (current.r !== endR) current.r += Math.sign(endR - current.r);
             else if (current.c !== endC) current.c += Math.sign(endC - current.c);
        }
    }
    hiddenPath.push({ r: endR, c: endC });

    // 3. Generate a completely random terrain for the ENTIRE map
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const rand = Math.random();
            if (rand < 0.25) { map[r][c] = 3; }      // 25% chance of obstacle
            else if (rand < 0.45) { map[r][c] = 2; } // 20% chance of bus lane
            else if (rand < 0.60) { map[r][c] = 4; } // 15% chance of park
            else if (rand < 0.70) { map[r][c] = 5; } // 10% chance of uphill road
            else { map[r][c] = 0; }                 // Default to road
        }
    }

    // 4. Ensure the hidden path is not blocked by obstacles
    hiddenPath.forEach(pos => {
        if (map[pos.r][pos.c] === 3) { // If a guaranteed path tile is an obstacle...
            map[pos.r][pos.c] = 0; // ...turn it into a simple road.
        }
    });

    // 5. Add "hints" - sprinkle a FEW bike paths along the hidden path
    hiddenPath.forEach(pos => {
        // Only give it a small chance to become a bike path
        if (Math.random() < 0.22) { // 22% chance
             map[pos.r][pos.c] = 1; // 1 = bike path
        }
    });

    // 6. Finally, firmly place the Start and End points
    map[startR][startC] = 'S';
    map[endR][endC] = 'E';

    return map;
}

async function addPointsForGame(pointsEarned, gameId, rawScore = 1) { // Default rawScore to 1 to pass win checks
    if (!currentUser) return;
    const userRef = doc(db, usersCollectionPath, currentUser.uid);

    // --- 1. Define Win/Loss Conditions & Penalties ---
    const gameRules = {
        'simple-circuit': { winThreshold: 0, penalty: -5 }, // Assuming this game now exists
        'measure-density': { winThreshold: -1, penalty: 0 }, // If it's a submission, not a game
        'pythagorean-theorem': { winThreshold: -1, penalty: 0 },
        'gravity-drop': { winThreshold: -1, penalty: 0 },
        'acid-base-test': { winThreshold: -1, penalty: 0 },
        'binary-code': { winThreshold: -1, penalty: 0 },
    };

    const rules = gameRules[gameId];
    if (rules && rawScore <= rules.winThreshold) { // Added check for rules existence
        // --- Player Lost ---
        if (rules.penalty !== 0) {
            await updateDoc(userRef, { points: increment(rules.penalty) });
            showToastNotification(`Try again! You lost ${Math.abs(rules.penalty)} points.`);
        }
        return; // Stop further execution
    }

    // --- 2. Player Won: Use pre-calculated points (capped at 50) ---
    const basePoints = Math.min(50, pointsEarned); // Cap the reward at 50

    // --- 3. Check for One-Time Featured Task Bonuses ---
    let totalPointsToAdd = basePoints;
    const updatePayload = {
        completedTasks: increment(1),
        gamesPlayed: increment(1) // Assuming `addPointsForGame` is mostly for mini-games now
    };

    const userSnap = await getDoc(userRef);
    const latestUserData = userSnap.exists() ? userSnap.data() : {};

    // Check for Featured Weekly Task Bonus
    if (currentlyFeaturedTask && gameId === currentlyFeaturedTask.id && latestUserData.lastBonusTaskCompleted !== currentlyFeaturedTask.bonusId) {
        totalPointsToAdd += currentlyFeaturedTask.bonusPoints;
        updatePayload.lastBonusTaskCompleted = currentlyFeaturedTask.bonusId;
        showToastNotification(`Weekly Featured Bonus! +${currentlyFeaturedTask.bonusPoints} extra points!`);
    }
    // Check for Featured Monthly Task Bonus
    if (currentlyFeaturedMonthlyTask && gameId === currentlyFeaturedMonthlyTask.id && latestUserData.lastMonthlyBonusCompleted !== currentlyFeaturedMonthlyTask.bonusId) {
        totalPointsToAdd += currentlyFeaturedMonthlyTask.bonusPoints;
        updatePayload.lastMonthlyBonusCompleted = currentlyFeaturedMonthlyTask.bonusId;
        showToastNotification(`Monthly Featured Bonus! +${currentlyFeaturedMonthlyTask.bonusPoints} extra points!`);
    }

    // --- 4. Update Firestore Database ---
    unlockAchievement('game-on');
    updatePayload.points = increment(totalPointsToAdd);

    try {
        await updateDoc(userRef, updatePayload);
        showToastNotification(`Great job! You earned ${totalPointsToAdd} points.`);
    } catch (error) {
        console.error("Error updating points:", error);
    }
}
// pix game
function launchEcoRunnerGame() {
    // --- Get all DOM elements ---
    const canvas = document.getElementById('runner-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const scoreDisplay = document.getElementById('game-score-display');
    const distanceDisplay = document.getElementById('game-distance-display');
    const gameOverlay = document.getElementById('game-overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayText = document.getElementById('overlay-text');
    const overlayButton = document.getElementById('overlay-button');

    canvas.width = 800;
    canvas.height = 400;

    // --- Color Palette ---
    const palette = {
        sky_top: '#232a3f',
        sky_bottom: '#3d4566',
        star: 'rgba(240, 240, 240, 0.8)',
        mountain_far: '#4a5477',
        mountain_near: '#394264',
        tree_far: '#1a1f2a',
        tree_near: '#131720',
        fog: 'rgba(61, 69, 102, 0.3)',
        ground: '#1a1f2a',
        player_body: '#d4d4d4', player_cape: '#e53935',
        obstacle_stone: '#5a6979', obstacle_moss: '#558d53',
        drone: '#e53935', drone_glow: '#fecdd3',
        collectible_seed: '#f5d86d', collectible_diamond: '#87d7e7', diamond_shadow: '#54a2b1'
    };

    // --- Physics & Game Balance Constants ---
    const JUMP_FORCE = -11;
    const GRAVITY = 0.3;
    const MIN_OBSTACLE_GAP = 250;

    // --- Game State Variables ---
    let score, distance, gameSpeed, keys, isGameOver, currentQuestion, obstacles, frameCount, animationFrameId, collectibles, lastObstacle;
    let nextObstacleFrame, nextCollectibleFrame;
    let bgAssets = {
        stars: [],
        mountains: [{ points: [], speed: 0.15 }, { points: [], speed: 0.25 }],
        trees: [{ points: [], speed: 0.5 }, { points: [], speed: 0.8 }],
        worldWidth: 3200
    };
    const questions = [
    { q: "What is the chemical symbol for water?", o: ["O2", "H2O", "CO2", "NaCl"], a: 1 },
    { q: "What force pulls objects towards the Earth?", o: ["Friction", "Magnetism", "Gravity", "Tension"], a: 2 },
    { q: "What is the smallest unit of matter?", o: ["Molecule", "Cell", "Atom", "Proton"], a: 2 },
    { q: "What is the sum of all angles in a triangle?", o: ["90 degrees", "180 degrees", "270 degrees", "360 degrees"], a: 1 },
    { q: "Which planet is known as the 'Red Planet'?", o: ["Venus", "Mars", "Jupiter", "Saturn"], a: 1 },
    { q: "What is the main function of the heart in the human body?", o: ["Digestion", "Breathing", "Pumping blood", "Thinking"], a: 2 },
    { q: "What is 7 multiplied by 8?", o: ["49", "54", "56", "64"], a: 2 },
    { q: "What simple machine is a ramp an example of?", o: ["Lever", "Pulley", "Inclined Plane", "Wheel and Axle"], a: 2 },
    { q: "What gas do plants release during photosynthesis?", o: ["Carbon Dioxide", "Nitrogen", "Oxygen", "Methane"], a: 2 },
    { q: "If a=3 and b=4, what is c in a right triangle (a²+b²=c²)?", o: ["5", "7", "9", "25"], a: 0 },
    { q: "What is the boiling point of water in Celsius?", o: ["0°C", "50°C", "100°C", "212°C"], a: 2 },
    { q: "What part of a plant absorbs sunlight?", o: ["Roots", "Stem", "Flowers", "Leaves"], a: 3 },
    { q: "What is the largest organ in the human body?", o: ["Brain", "Heart", "Skin", "Liver"], a: 2 },
    { q: "What type of energy does a moving car possess?", o: ["Potential energy", "Chemical energy", "Kinetic energy", "Thermal energy"], a: 2 },
    { q: "What is the value of Pi (π) rounded to two decimal places?", o: ["3.00", "3.14", "3.16", "3.20"], a: 1 },
    { q: "Which of these is a prime number?", o: ["4", "6", "7", "9"], a: 2 },
    { q: "What are the three states of matter?", o: ["Hot, Cold, Warm", "Red, Blue, Green", "Solid, Liquid, Gas", "Fast, Slow, Still"], a: 2 },
    { q: "What is the process of water changing from liquid to gas?", o: ["Condensation", "Evaporation", "Precipitation", "Freezing"], a: 1 },
    { q: "What is the basic building block of all living things?", o: ["Atom", "Molecule", "Cell", "Tissue"], a: 2 },
    { q: "What is the square root of 81?", o: ["7", "8", "9", "11"], a: 2 }
];

    // --- Player Object ---
    const player = {
        x: 50, y: canvas.height - 60, width: 24, height: 40,
        velocityY: 0, isJumping: false, isInvincible: false, invincibilityTimer: 0,
        startInvincibility() {
            this.isInvincible = true;
            this.invincibilityTimer = 60;
        },
        draw() {
            if (this.isInvincible && frameCount % 10 < 5) { return; }
            const bob = Math.sin(frameCount * 0.2) * 2;
            ctx.fillStyle = palette.player_body;
            ctx.fillRect(this.x, this.y + bob, this.width, this.height);
            ctx.fillRect(this.x + 4, this.y - 12 + bob, this.width - 8, 12);
            const capeWave = Math.sin(frameCount * 0.3) * 3;
            ctx.fillStyle = palette.player_cape;
            ctx.fillRect(this.x - 5, this.y + 5 + bob, 5, this.height - 10 + capeWave);
        },
        jump() {
            if (!this.isJumping) {
                this.isJumping = true;
                this.velocityY = JUMP_FORCE;
            }
        },
        update() {
            if (this.isInvincible) {
                this.invincibilityTimer--;
                if (this.invincibilityTimer <= 0) { this.isInvincible = false; }
            }
            this.y += this.velocityY;
            if (this.isJumping) { this.velocityY += GRAVITY; }
            if (this.y > canvas.height - 60) {
                this.y = canvas.height - 60;
                this.isJumping = false;
                this.velocityY = 0;
            }
            this.draw();
        },
        reset() {
            this.y = canvas.height - 60;
            this.velocityY = 0;
            this.isJumping = false;
            this.isInvincible = false;
            this.invincibilityTimer = 0;
        }
    };

    // --- Spawning Logic ---
    function spawnObstacle() {
        if (lastObstacle && (canvas.width - (lastObstacle.x + lastObstacle.width)) < MIN_OBSTACLE_GAP) { return; }
        const obstacleTypes = ['stone', 'pillar', 'drone'];
        const type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
        let newObstacle;
        if (type === 'drone') {
            newObstacle = {
                x: canvas.width, baseY: canvas.height - 120, width: 30, height: 20,
                amplitude: Math.random() * 40 + 30, speedY: Math.random() * 0.04 + 0.03,
                update() {
                    this.x -= gameSpeed;
                    this.y = this.baseY + Math.sin(frameCount * this.speedY) * this.amplitude;
                    this.draw();
                },
                draw() {
                    const glow = Math.abs(Math.sin(frameCount * this.speedY)) * 10;
                    ctx.fillStyle = palette.drone_glow; ctx.fillRect(this.x - glow / 2, this.y, this.width + glow, this.height);
                    ctx.fillStyle = palette.drone; ctx.fillRect(this.x, this.y, this.width, this.height);
                }
            };
        } else {
            const isPillar = type === 'pillar';
            const height = isPillar ? Math.random() * 80 + 50 : Math.random() * 40 + 20;
            const width = isPillar ? 30 : 50;
            newObstacle = {
                x: canvas.width, y: canvas.height - 10 - height, width: width, height: height,
                update() { this.x -= gameSpeed; this.draw(); },
                draw() {
                    ctx.fillStyle = palette.obstacle_stone; ctx.fillRect(this.x, this.y, this.width, this.height);
                    ctx.fillStyle = palette.obstacle_moss; ctx.fillRect(this.x, this.y, this.width, 10);
                }
            };
        }
        obstacles.push(newObstacle);
        lastObstacle = newObstacle;
    }
    function spawnCollectible() {
        const spawnX = canvas.width + Math.random() * 50;
        if (lastObstacle && spawnX < lastObstacle.x + lastObstacle.width + 80) { return; }
        const isQuizTrigger = Math.random() < 0.15;
        let collectible;
        if (isQuizTrigger) {
            collectible = {
                type: 'quiz_trigger', width: 20, height: 28, y: canvas.height - 120,
                draw() {
                    const pulse = Math.sin(frameCount * 0.1) * 3;
                    ctx.fillStyle = palette.diamond_shadow; ctx.fillRect(this.x, this.y + 4, this.width, this.height - 4);
                    ctx.fillStyle = palette.collectible_diamond; ctx.fillRect(this.x + 2, this.y - pulse, this.width - 4, this.height - 4);
                }
            };
        } else {
            collectible = {
                type: 'collectible', points: 10, width: 12, height: 12,
                y: Math.random() < 0.5 ? canvas.height - 25 : canvas.height - 85,
                draw() {
                    ctx.fillStyle = palette.collectible_seed; ctx.fillRect(this.x, this.y + 4, this.width, this.height - 8);
                    ctx.fillRect(this.x + 4, this.y, this.width - 8, this.height);
                }
            };
        }
        collectible.x = spawnX;
        collectible.update = function() { this.x -= gameSpeed; this.draw(); };
        collectibles.push(collectible);
    }

    // --- Background Logic ---
    function generateBackgroundAssets() {
        bgAssets.stars = [];
        bgAssets.mountains.forEach(m => m.points = []);
        bgAssets.trees.forEach(t => t.points = []);
        for (let i = 0; i < 100; i++) {
            bgAssets.stars.push({
                x: Math.random() * bgAssets.worldWidth, y: Math.random() * canvas.height * 0.7,
                r: Math.random() * 1.5
            });
        }
        [bgAssets.mountains[0], bgAssets.mountains[1]].forEach((mountainLayer, index) => {
            let currentX = 0;
            while (currentX < bgAssets.worldWidth) {
                const baseWidth = 200 + Math.random() * 150;
                const height = (index === 0) ? 80 + Math.random() * 50 : 120 + Math.random() * 80;
                mountainLayer.points.push({ x: currentX, y: canvas.height - 10 });
                mountainLayer.points.push({ x: currentX + baseWidth / 2, y: canvas.height - 10 - height });
                mountainLayer.points.push({ x: currentX + baseWidth, y: canvas.height - 10 });
                currentX += baseWidth;
            }
        });
        [bgAssets.trees[0], bgAssets.trees[1]].forEach((treeLayer, index) => {
            for (let i = 0; i < 80; i++) {
                const x = Math.random() * bgAssets.worldWidth;
                const h = (index === 0) ? 30 + Math.random() * 20 : 50 + Math.random() * 30;
                treeLayer.points.push({ x: x, h: h, w: 15 + Math.random() * 10 });
            }
        });
    }
    function drawBackground() {
        const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        skyGradient.addColorStop(0, palette.sky_top);
        skyGradient.addColorStop(1, palette.sky_bottom);
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = palette.star;
        bgAssets.stars.forEach(star => {
            ctx.globalAlpha = 0.5 + Math.sin(frameCount * 0.01 + star.x) * 0.5;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;
        [bgAssets.mountains[0], bgAssets.mountains[1]].forEach((mountainLayer, index) => {
            ctx.fillStyle = index === 0 ? palette.mountain_far : palette.mountain_near;
            const speed = mountainLayer.speed;
            const offsetX = (distance * speed) % bgAssets.worldWidth;
            for (let i = 0; i < 2; i++) {
                ctx.beginPath();
                const startX = -offsetX + i * bgAssets.worldWidth;
                ctx.moveTo(startX + mountainLayer.points[0].x, mountainLayer.points[0].y);
                mountainLayer.points.forEach(p => { ctx.lineTo(startX + p.x, p.y); });
                ctx.closePath();
                ctx.fill();
            }
        });
        [bgAssets.trees[0], bgAssets.trees[1]].forEach((treeLayer, index) => {
            ctx.fillStyle = index === 0 ? palette.tree_far : palette.tree_near;
            const speed = treeLayer.speed;
            treeLayer.points.forEach(tree => {
                const xPos = ((tree.x - distance * speed) % bgAssets.worldWidth + bgAssets.worldWidth) % bgAssets.worldWidth;
                ctx.beginPath();
                ctx.moveTo(xPos, canvas.height - 10);
                ctx.lineTo(xPos + tree.w / 2, canvas.height - 10 - tree.h);
                ctx.lineTo(xPos + tree.w, canvas.height - 10);
                ctx.closePath();
                ctx.fill();
            });
        });
        const fogGradient = ctx.createLinearGradient(0, canvas.height - 150, 0, canvas.height);
        fogGradient.addColorStop(0, 'rgba(61, 69, 102, 0)');
        fogGradient.addColorStop(1, palette.fog);
        ctx.fillStyle = fogGradient;
        ctx.fillRect(0, canvas.height - 150, canvas.width, 150);
    }

    // --- Quiz Logic ---
    function askQuestion() {
        if (currentQuestion) return;
        cancelAnimationFrame(animationFrameId);
        currentQuestion = questions[Math.floor(Math.random() * questions.length)];
        const overlay = document.createElement('div');
        overlay.id = 'question-overlay';
        overlay.innerHTML = `<div class="question-box"><p>${currentQuestion.q}</p><div class="options">${currentQuestion.o.map((opt, i) => `<button data-index="${i}">${opt}</button>`).join('')}</div></div>`;
        document.getElementById('runner-container').appendChild(overlay);
        overlay.querySelectorAll('button').forEach(btn => {
            btn.onclick = (e) => handleAnswer(parseInt(e.target.dataset.index));
        });
    }
    function handleAnswer(selectedIndex) {
        if (selectedIndex === currentQuestion.a) { score += 100; showFeedback(true, "+100!");
        } else { score -= 25; if (score < 0) score = 0; showFeedback(false, "-25"); }
        document.getElementById('question-overlay').remove();
        currentQuestion = null;
        setTimeout(() => {
            player.startInvincibility();
            gameLoop();
        }, 500);
    }
    function showFeedback(isCorrect, text) {
        const feedback = document.createElement('div');
        feedback.className = 'feedback-text'; feedback.textContent = text;
        feedback.style.color = isCorrect ? '#06b6d4' : '#ef4444';
        document.getElementById('runner-container').appendChild(feedback);
        setTimeout(() => feedback.remove(), 1000);
    }

    // --- Main Game Loop ---
    function gameLoop() {
        if (isGameOver) return;
        let quizTriggeredThisFrame = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        gameSpeed = 3 + Math.floor(distance / 500) * 0.2;
        drawBackground();
        ctx.fillStyle = palette.ground;
        ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
        player.update();
        if (frameCount >= nextObstacleFrame) {
            spawnObstacle();
            nextObstacleFrame = frameCount + 60 + Math.random() * 80;
        }
        if (frameCount >= nextCollectibleFrame) {
            spawnCollectible();
            nextCollectibleFrame = frameCount + 50 + Math.random() * 60;
        }
        obstacles = obstacles.filter(obstacle => {
            obstacle.update();
            if (!player.isInvincible && player.x < obstacle.x + obstacle.width && player.x + player.width > obstacle.x &&
                player.y < obstacle.y + obstacle.height && player.y + player.height > obstacle.y) {
                gameOver();
                return false;
            }
            return obstacle.x + obstacle.width > 0;
        });
        collectibles = collectibles.filter(collectible => {
            collectible.update();
            if (player.x < collectible.x + collectible.width && player.x + player.width > collectible.x &&
                player.y < collectible.y + collectible.height && player.y + player.height > collectible.y) {
                if (collectible.type === 'quiz_trigger') {
                    askQuestion();
                    quizTriggeredThisFrame = true;
                } else { score += collectible.points; }
                return false;
            }
            return collectible.x + collectible.width > 0;
        });
        distance += gameSpeed / 10;
        distanceDisplay.textContent = `DISTANCE: ${Math.floor(distance)}m`;
        scoreDisplay.textContent = `SCORE: ${score}`;
        frameCount++;
        if (quizTriggeredThisFrame) { return; }
        animationFrameId = requestAnimationFrame(gameLoop);
    }

    // --- Game State Management ---
    function startGame() {
        gameOverlay.style.display = 'none';
        score = 0; distance = 0; gameSpeed = 3; isGameOver = false; currentQuestion = null;
        obstacles = []; collectibles = []; frameCount = 0; animationFrameId = null; lastObstacle = null;
        player.reset();
        generateBackgroundAssets();
        nextObstacleFrame = 100;
        nextCollectibleFrame = 70;
        gameLoop();
    }
    function gameOver() {
        isGameOver = true;
        cancelAnimationFrame(animationFrameId);
        gameOverlay.style.display = 'flex';
        overlayTitle.textContent = 'Game Over';
        overlayText.textContent = `You ran ${Math.floor(distance)}m and scored ${score} points!`;
        overlayButton.textContent = 'Restart Game';
    }

    // --- Initial Setup & Event Listeners ---
    overlayButton.onclick = startGame;
    keys = {};
    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if ((e.code === 'Space' || e.code === 'ArrowUp') && !isGameOver) {
            player.jump();
        }
    });
    window.addEventListener('keyup', e => {
        keys[e.code] = false;
        if ((e.code === 'Space' || e.code === 'ArrowUp')) {
            if (player.velocityY < 0) {
                player.velocityY *= 0.5;
            }
        }
    });

    // Final draw for initial state
    generateBackgroundAssets();
    drawBackground();
    ctx.fillStyle = palette.ground;
    ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
    player.draw();
}
    // --- Start the app ---
    initializeAuth();

});
