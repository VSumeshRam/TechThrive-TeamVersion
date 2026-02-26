// ==========================================
// TECH THRIVE 2.0 - EDGE DEVICE LOGIC
// ==========================================

// --- 1. SYSTEM LOGS & UI ---
function logToTerminal(message) {
    const t = document.getElementById('terminal');
    t.innerHTML += `> ${message}<br>`;
    t.scrollTop = t.scrollHeight;
}

function showStudentAlert(msg) {
    const a = document.getElementById('student-alert');
    a.innerText = msg; a.style.display = 'block';
    setTimeout(() => { a.style.display = 'none'; }, 4000);
}

// --- 2. LOCAL MULTI-USER AUTHENTICATION ---
let localDB = JSON.parse(localStorage.getItem('TechThriveLocalDB')) || {};
let currentUser = null;

function handleLogin() {
    const user = document.getElementById('username').value.trim().toLowerCase();
    const pin = document.getElementById('pin').value.trim();

    if (!user || !pin) { showStudentAlert("Please enter Username and PIN."); return; }

    if (localDB[user]) {
        if (localDB[user].pin === pin) {
            logToTerminal(`<span style="color: #00ff00;">Local auth success: ${user}</span>`);
            currentUser = user;
            loadUserDashboard();
        } else {
            showStudentAlert("Incorrect PIN for this local profile.");
        }
    } else {
        logToTerminal(`New local profile created for: ${user}`);
        localDB[user] = {
            pin: pin,
            scores: { Math: { c: 0, t: 0 }, English: { c: 0, t: 0 }, Biology: { c: 0, t: 0 }, STEM: { c: 0, t: 0 } },
            hasTakenQuiz: false,
            attempts: 0
        };
        saveDB();
        currentUser = user;
        start25QuestionDiagnostic();
    }
}

function logout() {
    currentUser = null;
    document.getElementById('username').value = '';
    document.getElementById('pin').value = '';
    document.getElementById('results-container').style.display = 'none';
    document.getElementById('login-container').style.display = 'block';
    logToTerminal(`Session closed.`);
}

function saveDB() { localStorage.setItem('TechThriveLocalDB', JSON.stringify(localDB)); }

// --- 3. THE MASSIVE IRT QUESTION BANK ---
// --- 3. THE MASSIVE IRT QUESTION BANK (REPLACEMENT) ---
// IRT Guide:
// a = Discrimination (0.5 - 2.5): How well it separates strong vs weak students.
// b = Difficulty (-3.0 to +3.0): 0 is average, + is hard, - is easy.
// c = Guessing (0.25 for 4 options, 0.33 for 3 options).

const largeQuestionBank = [
    // ================= MATH (Arithmetic -> Algebra -> Geometry) =================
    { "domain": "Math", "text": "What is 7 × 6?", "options": [{ "t": "42", "c": true }, { "t": "48", "c": false }, { "t": "36", "c": false }, { "t": "54", "c": false }], "irt_a": 1.2, "irt_b": -1.5, "irt_c": 0.25 },
    { "domain": "Math", "text": "Solve for x: 3x - 5 = 16", "options": [{ "t": "7", "c": true }, { "t": "5", "c": false }, { "t": "8", "c": false }, { "t": "6", "c": false }], "irt_a": 1.4, "irt_b": 0.0, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is the square root of 144?", "options": [{ "t": "12", "c": true }, { "t": "11", "c": false }, { "t": "14", "c": false }, { "t": "10", "c": false }], "irt_a": 1.3, "irt_b": -0.5, "irt_c": 0.25 },
    { "domain": "Math", "text": "Calculate: (12 / 4) + 3²", "options": [{ "t": "12", "c": true }, { "t": "9", "c": false }, { "t": "15", "c": false }, { "t": "6", "c": false }], "irt_a": 1.5, "irt_b": 0.2, "irt_c": 0.25 },
    { "domain": "Math", "text": "If a circle has a radius of 4, what is its area? (πr²)", "options": [{ "t": "16π", "c": true }, { "t": "8π", "c": false }, { "t": "4π", "c": false }, { "t": "32π", "c": false }], "irt_a": 1.6, "irt_b": 0.8, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is 20% of 150?", "options": [{ "t": "30", "c": true }, { "t": "20", "c": false }, { "t": "15", "c": false }, { "t": "25", "c": false }], "irt_a": 1.2, "irt_b": -0.2, "irt_c": 0.25 },
    { "domain": "Math", "text": "Which fraction is equivalent to 0.75?", "options": [{ "t": "3/4", "c": true }, { "t": "2/3", "c": false }, { "t": "4/5", "c": false }, { "t": "5/6", "c": false }], "irt_a": 1.1, "irt_b": -0.8, "irt_c": 0.25 },
    { "domain": "Math", "text": "Simplify: 2(x + 3) + 4x", "options": [{ "t": "6x + 6", "c": true }, { "t": "6x + 3", "c": false }, { "t": "5x + 6", "c": false }, { "t": "2x + 12", "c": false }], "irt_a": 1.7, "irt_b": 0.5, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is the slope of the line y = 2x + 5?", "options": [{ "t": "2", "c": true }, { "t": "5", "c": false }, { "t": "x", "c": false }, { "t": "7", "c": false }], "irt_a": 1.8, "irt_b": 1.1, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is the cube of 3?", "options": [{ "t": "27", "c": true }, { "t": "9", "c": false }, { "t": "18", "c": false }, { "t": "21", "c": false }], "irt_a": 1.3, "irt_b": -0.3, "irt_c": 0.25 },
    { "domain": "Math", "text": "Solve for x: x/2 + 4 = 10", "options": [{ "t": "12", "c": true }, { "t": "8", "c": false }, { "t": "14", "c": false }, { "t": "6", "c": false }], "irt_a": 1.4, "irt_b": 0.3, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is the sum of angles in a quadrilateral?", "options": [{ "t": "360°", "c": true }, { "t": "180°", "c": false }, { "t": "90°", "c": false }, { "t": "270°", "c": false }], "irt_a": 1.2, "irt_b": 0.4, "irt_c": 0.25 },
    { "domain": "Math", "text": "If 3a = 15 and 2b = 10, what is a + b?", "options": [{ "t": "10", "c": true }, { "t": "15", "c": false }, { "t": "5", "c": false }, { "t": "25", "c": false }], "irt_a": 1.5, "irt_b": 0.1, "irt_c": 0.25 },
    { "domain": "Math", "text": "Convert 1.5 meters to centimeters.", "options": [{ "t": "150 cm", "c": true }, { "t": "15 cm", "c": false }, { "t": "1500 cm", "c": false }, { "t": "0.15 cm", "c": false }], "irt_a": 1.1, "irt_b": -0.6, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is the next prime number after 13?", "options": [{ "t": "17", "c": true }, { "t": "15", "c": false }, { "t": "19", "c": false }, { "t": "21", "c": false }], "irt_a": 1.3, "irt_b": 0.2, "irt_c": 0.25 },
    { "domain": "Math", "text": "Factor: x² - 9", "options": [{ "t": "(x+3)(x-3)", "c": true }, { "t": "(x-3)(x-3)", "c": false }, { "t": "(x+9)(x-1)", "c": false }], "irt_a": 2.0, "irt_b": 1.5, "irt_c": 0.33 },
    { "domain": "Math", "text": "What is the probability of rolling a 3 on a 6-sided die?", "options": [{ "t": "1/6", "c": true }, { "t": "1/2", "c": false }, { "t": "1/3", "c": false }, { "t": "3/6", "c": false }], "irt_a": 1.4, "irt_b": 0.0, "irt_c": 0.25 },
    { "domain": "Math", "text": "Solve: -5 + (-3)", "options": [{ "t": "-8", "c": true }, { "t": "-2", "c": false }, { "t": "8", "c": false }, { "t": "2", "c": false }], "irt_a": 1.0, "irt_b": -0.4, "irt_c": 0.25 },
    { "domain": "Math", "text": "Pythagoras Theorem: If legs are 3 and 4, hypotenuse is?", "options": [{ "t": "5", "c": true }, { "t": "6", "c": false }, { "t": "7", "c": false }, { "t": "8", "c": false }], "irt_a": 1.5, "irt_b": 0.6, "irt_c": 0.25 },
    { "domain": "Math", "text": "Evaluate 5!", "options": [{ "t": "120", "c": true }, { "t": "60", "c": false }, { "t": "25", "c": false }, { "t": "100", "c": false }], "irt_a": 1.6, "irt_b": 1.2, "irt_c": 0.25 },
    { "domain": "Math", "text": "What is the median of 2, 4, 8, 10?", "options": [{ "t": "6", "c": true }, { "t": "5", "c": false }, { "t": "8", "c": false }, { "t": "7", "c": false }], "irt_a": 1.4, "irt_b": 0.9, "irt_c": 0.25 },
    { "domain": "Math", "text": "Which is an irrational number?", "options": [{ "t": "Pi (π)", "c": true }, { "t": "0.5", "c": false }, { "t": "2/3", "c": false }, { "t": "9", "c": false }], "irt_a": 1.3, "irt_b": 1.0, "irt_c": 0.25 },
    { "domain": "Math", "text": "Simplify: (x³)(x²)", "options": [{ "t": "x^5", "c": true }, { "t": "x^6", "c": false }, { "t": "2x^5", "c": false }], "irt_a": 1.7, "irt_b": 1.1, "irt_c": 0.33 },
    { "domain": "Math", "text": "If f(x) = 2x + 1, find f(3).", "options": [{ "t": "7", "c": true }, { "t": "6", "c": false }, { "t": "5", "c": false }], "irt_a": 1.4, "irt_b": 0.5, "irt_c": 0.33 },
    { "domain": "Math", "text": "Volume of a cube with side 3?", "options": [{ "t": "27", "c": true }, { "t": "9", "c": false }, { "t": "18", "c": false }, { "t": "81", "c": false }], "irt_a": 1.2, "irt_b": 0.1, "irt_c": 0.25 },

    // ================= ENGLISH (Grammar -> Vocab -> Mechanics) =================
    { "domain": "English", "text": "Identify the verb: 'The dog ran fast.'", "options": [{ "t": "ran", "c": true }, { "t": "dog", "c": false }, { "t": "fast", "c": false }], "irt_a": 1.0, "irt_b": -1.8, "irt_c": 0.33 },
    { "domain": "English", "text": "Choose the correct homophone: 'I ___ a letter.'", "options": [{ "t": "sent", "c": true }, { "t": "cent", "c": false }, { "t": "scent", "c": false }], "irt_a": 1.1, "irt_b": -1.0, "irt_c": 0.33 },
    { "domain": "English", "text": "What is a synonym for 'Huge'?", "options": [{ "t": "Gigantic", "c": true }, { "t": "Tiny", "c": false }, { "t": "Soft", "c": false }], "irt_a": 1.0, "irt_b": -1.5, "irt_c": 0.33 },
    { "domain": "English", "text": "Identify the adjective: 'The red car is fast.'", "options": [{ "t": "red", "c": true }, { "t": "car", "c": false }, { "t": "is", "c": false }, { "t": "The", "c": false }], "irt_a": 1.2, "irt_b": -0.8, "irt_c": 0.25 },
    { "domain": "English", "text": "Which sentence is past tense?", "options": [{ "t": "She walked home.", "c": true }, { "t": "She walks home.", "c": false }, { "t": "She will walk home.", "c": false }], "irt_a": 1.1, "irt_b": -0.5, "irt_c": 0.33 },
    { "domain": "English", "text": "Choose the correct form: 'They ___ going to the park.'", "options": [{ "t": "are", "c": true }, { "t": "is", "c": false }, { "t": "was", "c": false }, { "t": "am", "c": false }], "irt_a": 1.3, "irt_b": -0.2, "irt_c": 0.25 },
    { "domain": "English", "text": "What is the antonym of 'Victory'?", "options": [{ "t": "Defeat", "c": true }, { "t": "Win", "c": false }, { "t": "Success", "c": false }, { "t": "Triumph", "c": false }], "irt_a": 1.4, "irt_b": 0.1, "irt_c": 0.25 },
    { "domain": "English", "text": "Identify the adverb: 'He quietly opened the door.'", "options": [{ "t": "quietly", "c": true }, { "t": "opened", "c": false }, { "t": "door", "c": false }, { "t": "He", "c": false }], "irt_a": 1.5, "irt_b": 0.3, "irt_c": 0.25 },
    { "domain": "English", "text": "Which word is a conjunction?", "options": [{ "t": "Because", "c": true }, { "t": "Jump", "c": false }, { "t": "Table", "c": false }, { "t": "Sadly", "c": false }], "irt_a": 1.3, "irt_b": 0.4, "irt_c": 0.25 },
    { "domain": "English", "text": "Choose the correct spelling:", "options": [{ "t": "Accommodation", "c": true }, { "t": "Acommodation", "c": false }, { "t": "Accomodation", "c": false }], "irt_a": 1.6, "irt_b": 1.2, "irt_c": 0.33 },
    { "domain": "English", "text": "What is the subject: 'The cat on the roof meowed.'", "options": [{ "t": "The cat", "c": true }, { "t": "roof", "c": false }, { "t": "meowed", "c": false }], "irt_a": 1.4, "irt_b": 0.6, "irt_c": 0.33 },
    { "domain": "English", "text": "'Break a leg' is an example of what?", "options": [{ "t": "Idiom", "c": true }, { "t": "Simile", "c": false }, { "t": "Metaphor", "c": false }, { "t": "Noun", "c": false }], "irt_a": 1.5, "irt_b": 0.9, "irt_c": 0.25 },
    { "domain": "English", "text": "Which sentence uses a metaphor?", "options": [{ "t": "Time is a thief.", "c": true }, { "t": "He is as fast as a lion.", "c": false }, { "t": "The sun is hot.", "c": false }], "irt_a": 1.7, "irt_b": 1.0, "irt_c": 0.33 },
    { "domain": "English", "text": "Correct usage: 'Neither John nor his friends ___ here.'", "options": [{ "t": "are", "c": true }, { "t": "is", "c": false }], "irt_a": 1.8, "irt_b": 1.5, "irt_c": 0.5 },
    { "domain": "English", "text": "Which word implies 'uncertainty'?", "options": [{ "t": "Ambiguous", "c": true }, { "t": "Certain", "c": false }, { "t": "Definite", "c": false }, { "t": "Clear", "c": false }], "irt_a": 1.6, "irt_b": 1.3, "irt_c": 0.25 },
    { "domain": "English", "text": "What is a stanza?", "options": [{ "t": "A group of lines in a poem", "c": true }, { "t": "A type of rhyme", "c": false }, { "t": "The main character", "c": false }], "irt_a": 1.3, "irt_b": 0.7, "irt_c": 0.33 },
    { "domain": "English", "text": "Identify the preposition: 'The cat sat under the table.'", "options": [{ "t": "under", "c": true }, { "t": "sat", "c": false }, { "t": "cat", "c": false }, { "t": "table", "c": false }], "irt_a": 1.2, "irt_b": -0.1, "irt_c": 0.25 },
    { "domain": "English", "text": "Which is an active sentence?", "options": [{ "t": "The boy kicked the ball.", "c": true }, { "t": "The ball was kicked by the boy.", "c": false }], "irt_a": 1.4, "irt_b": 0.5, "irt_c": 0.5 },
    { "domain": "English", "text": "Analogy: Finger is to Hand as Leaf is to ___?", "options": [{ "t": "Tree", "c": true }, { "t": "Branch", "c": false }, { "t": "Root", "c": false }, { "t": "Flower", "c": false }], "irt_a": 1.5, "irt_b": 0.8, "irt_c": 0.25 },
    { "domain": "English", "text": "What punctuation ends an interrogative sentence?", "options": [{ "t": "Question mark", "c": true }, { "t": "Period", "c": false }, { "t": "Exclamation mark", "c": false }], "irt_a": 1.1, "irt_b": -1.2, "irt_c": 0.33 },
    { "domain": "English", "text": "Which word means 'to improve'?", "options": [{ "t": "Enhance", "c": true }, { "t": "Deteriorate", "c": false }, { "t": "Stagnate", "c": false }], "irt_a": 1.4, "irt_b": 0.9, "irt_c": 0.33 },
    { "domain": "English", "text": "What is the plural of 'Cactus'?", "options": [{ "t": "Cacti", "c": true }, { "t": "Cactuses", "c": false }, { "t": "Cactus", "c": false }], "irt_a": 1.3, "irt_b": 0.6, "irt_c": 0.33 },
    { "domain": "English", "text": "Choose the correct word: 'Their/There/They're going home.'", "options": [{ "t": "They're", "c": true }, { "t": "There", "c": false }, { "t": "Their", "c": false }], "irt_a": 1.5, "irt_b": 0.2, "irt_c": 0.33 },
    { "domain": "English", "text": "Which is a compound sentence?", "options": [{ "t": "I ran, but I fell.", "c": true }, { "t": "I ran fast.", "c": false }, { "t": "Running is fun.", "c": false }], "irt_a": 1.6, "irt_b": 1.1, "irt_c": 0.33 },
    { "domain": "English", "text": "What is alliteration?", "options": [{ "t": "Repetition of start sounds", "c": true }, { "t": "Comparing two things", "c": false }, { "t": "Exaggeration", "c": false }], "irt_a": 1.5, "irt_b": 1.4, "irt_c": 0.33 },

    // ================= BIOLOGY (Cellular -> Anatomy -> Ecology) =================
    { "domain": "Biology", "text": "What do bees collect from flowers?", "options": [{ "t": "Nectar", "c": true }, { "t": "Honey", "c": false }, { "t": "Water", "c": false }], "irt_a": 1.0, "irt_b": -1.5, "irt_c": 0.33 },
    { "domain": "Biology", "text": "What color is chlorophyll?", "options": [{ "t": "Green", "c": true }, { "t": "Red", "c": false }, { "t": "Blue", "c": false }], "irt_a": 1.1, "irt_b": -0.9, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Which animal is an amphibian?", "options": [{ "t": "Frog", "c": true }, { "t": "Lizard", "c": false }, { "t": "Fish", "c": false }, { "t": "Bat", "c": false }], "irt_a": 1.2, "irt_b": -0.6, "irt_c": 0.25 },
    { "domain": "Biology", "text": "Powerhouse of the cell?", "options": [{ "t": "Mitochondria", "c": true }, { "t": "Nucleus", "c": false }, { "t": "Ribosome", "c": false }], "irt_a": 1.6, "irt_b": -0.1, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Human bones are connected by?", "options": [{ "t": "Ligaments", "c": true }, { "t": "Tendons", "c": false }, { "t": "Muscles", "c": false }], "irt_a": 1.4, "irt_b": 0.4, "irt_c": 0.33 },
    { "domain": "Biology", "text": "What carries genetic information?", "options": [{ "t": "DNA", "c": true }, { "t": "RNA", "c": false }, { "t": "Protein", "c": false }, { "t": "Lipids", "c": false }], "irt_a": 1.3, "irt_b": 0.0, "irt_c": 0.25 },
    { "domain": "Biology", "text": "Which blood type is the universal donor?", "options": [{ "t": "O Negative", "c": true }, { "t": "A Positive", "c": false }, { "t": "AB Negative", "c": false }], "irt_a": 1.5, "irt_b": 0.7, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Process of cell division is called?", "options": [{ "t": "Mitosis", "c": true }, { "t": "Osmosis", "c": false }, { "t": "Diffusion", "c": false }], "irt_a": 1.4, "irt_b": 0.3, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Which kingdom do mushrooms belong to?", "options": [{ "t": "Fungi", "c": true }, { "t": "Plant", "c": false }, { "t": "Animal", "c": false }], "irt_a": 1.2, "irt_b": -0.3, "irt_c": 0.33 },
    { "domain": "Biology", "text": "What is the largest bone in the human body?", "options": [{ "t": "Femur", "c": true }, { "t": "Tibia", "c": false }, { "t": "Humerus", "c": false }], "irt_a": 1.3, "irt_b": 0.2, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Organism that eats both plants and meat?", "options": [{ "t": "Omnivore", "c": true }, { "t": "Carnivore", "c": false }, { "t": "Herbivore", "c": false }], "irt_a": 1.1, "irt_b": -0.5, "irt_c": 0.33 },
    { "domain": "Biology", "text": "What filters waste from the blood?", "options": [{ "t": "Kidneys", "c": true }, { "t": "Liver", "c": false }, { "t": "Heart", "c": false }], "irt_a": 1.4, "irt_b": 0.5, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Which vitamin is produced by sunlight?", "options": [{ "t": "Vitamin D", "c": true }, { "t": "Vitamin C", "c": false }, { "t": "Vitamin A", "c": false }], "irt_a": 1.2, "irt_b": 0.1, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Base pairs in DNA are A-T and?", "options": [{ "t": "C-G", "c": true }, { "t": "C-U", "c": false }, { "t": "A-G", "c": false }], "irt_a": 1.8, "irt_b": 1.2, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Osmosis involves the movement of?", "options": [{ "t": "Water", "c": true }, { "t": "Sugar", "c": false }, { "t": "Salt", "c": false }], "irt_a": 1.5, "irt_b": 0.8, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Which part of the brain controls balance?", "options": [{ "t": "Cerebellum", "c": true }, { "t": "Cerebrum", "c": false }, { "t": "Brain Stem", "c": false }], "irt_a": 1.6, "irt_b": 1.1, "irt_c": 0.33 },
    { "domain": "Biology", "text": "The study of heredity is called?", "options": [{ "t": "Genetics", "c": true }, { "t": "Evolution", "c": false }, { "t": "Ecology", "c": false }], "irt_a": 1.3, "irt_b": 0.6, "irt_c": 0.33 },
    { "domain": "Biology", "text": "What is the primary producer in a food web?", "options": [{ "t": "Plants", "c": true }, { "t": "Sun", "c": false }, { "t": "Animals", "c": false }], "irt_a": 1.2, "irt_b": -0.2, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Enzymes are a type of?", "options": [{ "t": "Protein", "c": true }, { "t": "Fat", "c": false }, { "t": "Carbohydrate", "c": false }], "irt_a": 1.7, "irt_b": 1.3, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Antibiotics are used to treat?", "options": [{ "t": "Bacterial infections", "c": true }, { "t": "Viral infections", "c": false }, { "t": "Fungal infections", "c": false }], "irt_a": 1.4, "irt_b": 0.9, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Which gas do plants release?", "options": [{ "t": "Oxygen", "c": true }, { "t": "Carbon Dioxide", "c": false }, { "t": "Nitrogen", "c": false }], "irt_a": 1.1, "irt_b": -1.0, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Homo sapiens refers to?", "options": [{ "t": "Humans", "c": true }, { "t": "Apes", "c": false }, { "t": "Birds", "c": false }], "irt_a": 1.2, "irt_b": -0.4, "irt_c": 0.33 },
    { "domain": "Biology", "text": "Xylem transports?", "options": [{ "t": "Water", "c": true }, { "t": "Food", "c": false }, { "t": "Air", "c": false }], "irt_a": 1.6, "irt_b": 1.4, "irt_c": 0.33 },
    { "domain": "Biology", "text": "A distinct feature of mammals is?", "options": [{ "t": "Hair/Fur", "c": true }, { "t": "Scales", "c": false }, { "t": "Feathers", "c": false }], "irt_a": 1.3, "irt_b": -0.1, "irt_c": 0.33 },
    { "domain": "Biology", "text": "The gap between neurons is called?", "options": [{ "t": "Synapse", "c": true }, { "t": "Axon", "c": false }, { "t": "Dendrite", "c": false }], "irt_a": 1.8, "irt_b": 1.6, "irt_c": 0.33 },

    // ================= STEM (Science/Tech/Engineering) =================
    { "domain": "STEM", "text": "Which planet is closest to the Sun?", "options": [{ "t": "Mercury", "c": true }, { "t": "Venus", "c": false }, { "t": "Mars", "c": false }], "irt_a": 1.0, "irt_b": -1.4, "irt_c": 0.33 },
    { "domain": "STEM", "text": "What measures electric current?", "options": [{ "t": "Amperes", "c": true }, { "t": "Volts", "c": false }, { "t": "Watts", "c": false }], "irt_a": 1.4, "irt_b": 0.2, "irt_c": 0.33 },
    { "domain": "STEM", "text": "What is the pH of pure water?", "options": [{ "t": "7", "c": true }, { "t": "0", "c": false }, { "t": "14", "c": false }, { "t": "5", "c": false }], "irt_a": 1.3, "irt_b": -0.1, "irt_c": 0.25 },
    { "domain": "STEM", "text": "Which is an Operating System?", "options": [{ "t": "Linux", "c": true }, { "t": "HTML", "c": false }, { "t": "Python", "c": false }], "irt_a": 1.5, "irt_b": 0.3, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Newton's 2nd Law?", "options": [{ "t": "F = ma", "c": true }, { "t": "E = mc^2", "c": false }, { "t": "a^2 + b^2 = c^2", "c": false }], "irt_a": 1.6, "irt_b": 0.5, "irt_c": 0.33 },
    { "domain": "STEM", "text": "What pulls objects to Earth?", "options": [{ "t": "Gravity", "c": true }, { "t": "Magnetism", "c": false }, { "t": "Friction", "c": false }], "irt_a": 1.0, "irt_b": -1.6, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Chemical symbol for Sodium?", "options": [{ "t": "Na", "c": true }, { "t": "So", "c": false }, { "t": "S", "c": false }, { "t": "No", "c": false }], "irt_a": 1.4, "irt_b": 0.6, "irt_c": 0.25 },
    { "domain": "STEM", "text": "Speed of light is approx?", "options": [{ "t": "300,000 km/s", "c": true }, { "t": "300 km/s", "c": false }, { "t": "3,000 km/s", "c": false }], "irt_a": 1.3, "irt_b": 0.8, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Binary code uses which numbers?", "options": [{ "t": "0 and 1", "c": true }, { "t": "1 and 2", "c": false }, { "t": "0 and 9", "c": false }], "irt_a": 1.2, "irt_b": -0.8, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Which device converts AC to DC?", "options": [{ "t": "Rectifier", "c": true }, { "t": "Transformer", "c": false }, { "t": "Capacitor", "c": false }], "irt_a": 1.8, "irt_b": 1.5, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Most abundant gas in the universe?", "options": [{ "t": "Hydrogen", "c": true }, { "t": "Oxygen", "c": false }, { "t": "Helium", "c": false }], "irt_a": 1.4, "irt_b": 0.7, "irt_c": 0.33 },
    { "domain": "STEM", "text": "What is RAM in a computer?", "options": [{ "t": "Memory", "c": true }, { "t": "Processor", "c": false }, { "t": "Storage", "c": false }], "irt_a": 1.3, "irt_b": 0.1, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Atomic number represents?", "options": [{ "t": "Protons", "c": true }, { "t": "Neutrons", "c": false }, { "t": "Electrons", "c": false }], "irt_a": 1.5, "irt_b": 0.9, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Formula for Density?", "options": [{ "t": "Mass / Volume", "c": true }, { "t": "Mass * Volume", "c": false }, { "t": "Volume / Mass", "c": false }], "irt_a": 1.4, "irt_b": 0.4, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Study of earthquakes is?", "options": [{ "t": "Seismology", "c": true }, { "t": "Geology", "c": false }, { "t": "Vulcanology", "c": false }], "irt_a": 1.2, "irt_b": 0.3, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Which metal is liquid at room temp?", "options": [{ "t": "Mercury", "c": true }, { "t": "Lead", "c": false }, { "t": "Iron", "c": false }], "irt_a": 1.3, "irt_b": 0.5, "irt_c": 0.33 },
    { "domain": "STEM", "text": "HTML stands for?", "options": [{ "t": "HyperText Markup Language", "c": true }, { "t": "HighTech Machine Learning", "c": false }], "irt_a": 1.2, "irt_b": -0.2, "irt_c": 0.5 },
    { "domain": "STEM", "text": "Function of a capacitor?", "options": [{ "t": "Store charge", "c": true }, { "t": "Resist current", "c": false }, { "t": "Amplify signal", "c": false }], "irt_a": 1.6, "irt_b": 1.1, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Center of an atom?", "options": [{ "t": "Nucleus", "c": true }, { "t": "Proton", "c": false }, { "t": "Core", "c": false }], "irt_a": 1.1, "irt_b": -0.5, "irt_c": 0.33 },
    { "domain": "STEM", "text": "What is a loop in coding?", "options": [{ "t": "Repeating code", "c": true }, { "t": "An error", "c": false }, { "t": "A variable", "c": false }], "irt_a": 1.3, "irt_b": -0.3, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Heaviest naturally occurring element?", "options": [{ "t": "Uranium", "c": true }, { "t": "Lead", "c": false }, { "t": "Gold", "c": false }], "irt_a": 1.5, "irt_b": 1.2, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Force opposes motion?", "options": [{ "t": "Friction", "c": true }, { "t": "Inertia", "c": false }, { "t": "Velocity", "c": false }], "irt_a": 1.2, "irt_b": -0.4, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Unit of frequency?", "options": [{ "t": "Hertz", "c": true }, { "t": "Watt", "c": false }, { "t": "Joule", "c": false }], "irt_a": 1.4, "irt_b": 0.6, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Which rock is formed from lava?", "options": [{ "t": "Igneous", "c": true }, { "t": "Sedimentary", "c": false }, { "t": "Metamorphic", "c": false }], "irt_a": 1.3, "irt_b": 0.4, "irt_c": 0.33 },
    { "domain": "STEM", "text": "Logic gate that outputs 1 only if both inputs are 1?", "options": [{ "t": "AND", "c": true }, { "t": "OR", "c": false }, { "t": "NOT", "c": false }], "irt_a": 1.7, "irt_b": 1.3, "irt_c": 0.33 }
];

// --- 4. THE WEAKNESS HUNTER ALGORITHM ---
function determineDomainWeights() {
    const scores = localDB[currentUser].scores;
    let totalInverse = 0;
    let weights = {};

    for (const dom in scores) {
        let percent = scores[dom].t === 0 ? 50 : Math.round((scores[dom].c / scores[dom].t) * 100);
        let weakness = 100 - percent + 1;
        weights[dom] = weakness;
        totalInverse += weakness;
    }

    for (const dom in weights) { weights[dom] = weights[dom] / totalInverse; }
    return weights;
}

function pickWeightedDomain(weights) {
    let rand = Math.random();
    let cumulative = 0;
    for (const dom in weights) {
        cumulative += weights[dom];
        if (rand <= cumulative) return dom;
    }
    return "Math";
}

// --- 5. THE ADAPTIVE QUIZ GENERATOR ---
function generateAdaptive25Questions() {
    let quiz = [];
    let weights = determineDomainWeights();
    logToTerminal(`Hunting weaknesses. Pulling from IRT master bank...`);

    for (let i = 0; i < 25; i++) {
        let targetDomain = pickWeightedDomain(weights);
        let domainQuestions = largeQuestionBank.filter(q => q.domain === targetDomain);

        if (domainQuestions.length === 0) {
            domainQuestions = largeQuestionBank;
        }

        let randomQ = domainQuestions[Math.floor(Math.random() * domainQuestions.length)];

        quiz.push({
            domain: randomQ.domain,
            text: randomQ.text,
            options: shuffle([...randomQ.options])
        });
    }
    return quiz;
}

function shuffle(arr) { return arr.sort(() => Math.random() - 0.5); }

// --- 6. QUIZ EXECUTION & RETAKES ---
let activeQuiz = [];
let qIndex = 0;

function start25QuestionDiagnostic() {
    document.getElementById('login-container').style.display = 'none';
    document.getElementById('quiz-container').style.display = 'block';
    document.getElementById('results-container').style.display = 'none';
    activeQuiz = generateAdaptive25Questions();
    qIndex = 0;
    renderQuestion();
}

function retakeQuiz() {
    logToTerminal(`<span style="color:#ffaa00;">Initiating Retake... Recalculating Weights.</span>`);
    start25QuestionDiagnostic();
}

function renderQuestion() {
    if (qIndex >= activeQuiz.length) {
        localDB[currentUser].hasTakenQuiz = true;
        localDB[currentUser].attempts += 1;
        saveDB();
        loadUserDashboard();
        return;
    }
    const q = activeQuiz[qIndex];
    document.getElementById('q-counter').innerText = qIndex + 1;
    document.getElementById('question-text').innerText = q.text;
    const opts = document.getElementById('options-container');
    opts.innerHTML = '';
    q.options.forEach(o => {
        let btn = document.createElement('button'); btn.className = 'btn'; btn.innerText = o.t;
        btn.onclick = () => handleAnswer(o.c, q.domain);
        opts.appendChild(btn);
    });
}

function handleAnswer(isCorrect, domain) {
    let p = localDB[currentUser].scores[domain];
    p.t += 1;
    if (isCorrect) p.c += 1;
    saveDB();
    qIndex++;
    renderQuestion();
}

// --- 7. PERSONALIZED DASHBOARD ---
function loadUserDashboard() {
    if (!localDB[currentUser].hasTakenQuiz) { start25QuestionDiagnostic(); return; }

    document.getElementById('login-container').style.display = 'none';
    document.getElementById('quiz-container').style.display = 'none';
    document.getElementById('catalog-container').style.display = 'none';
    document.getElementById('results-container').style.display = 'block';

    document.getElementById('display-user').innerText = currentUser.toUpperCase();
    document.getElementById('attempt-count').innerText = localDB[currentUser].attempts;

    const statsDiv = document.getElementById('profile-stats');
    let html = '';
    let arr = [];

    for (const [dom, data] of Object.entries(localDB[currentUser].scores)) {
        let percent = data.t === 0 ? 0 : Math.round((data.c / data.t) * 100);
        arr.push({ d: dom, s: percent });
        html += `<div class="stat-row">
                    <span>${dom}:</span> 
                    <span><span style="font-size: 14px; color: #888;">(${data.c}/${data.t})</span> <strong>${percent}%</strong></span>
                 </div>`;
    }
    statsDiv.innerHTML = html;

    arr.sort((a, b) => a.s - b.s);
    document.getElementById('recommendations-list').innerHTML = `<button class="btn action-btn" onclick="requestPayload('${arr[0].d}_Level_1')">Decrypt Custom Module: ${arr[0].d}</button>`;
}

// --- 8. DYNAMIC ZERO-KNOWLEDGE CATALOG (AES-256) ---

// 🔥 PASTE YOUR NGROK URL OR LOCALHOST HERE (Keep the quotes, remove trailing slash) 🔥
const SERVER_URL = "http://localhost:3000";

// The baked-in hardware Master Key (Matches the Teacher Portal)
async function getStudentDecryptionKey() {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.digest('SHA-256', enc.encode("TechThrive_Master_Hardware_Key"));
    return await window.crypto.subtle.importKey("raw", keyMaterial, { name: "AES-GCM" }, false, ["decrypt"]);
}

async function showCatalog() {
    document.getElementById('results-container').style.display = 'none';
    document.getElementById('video-container').style.display = 'none';
    document.getElementById('catalog-container').style.display = 'block';

    const catList = document.getElementById('catalog-list');
    catList.innerHTML = '<p style="color: #00ffcc;">Fetching encrypted metadata from blind server...</p>';

    try {
        // 1. Fetch from Ngrok Server
        const res = await fetch(`${SERVER_URL}/catalog-meta`);
        const metaFiles = await res.json();

        if (metaFiles.length === 0) {
            catList.innerHTML = '<p style="color: #aaaaaa;">The hub is completely empty.</p>';
            return;
        }

        catList.innerHTML = '';
        const schoolKey = await getStudentDecryptionKey();

        for (const filename of metaFiles) {
            const networkHash = filename.replace('_meta.dat', '');

            // 2. Fetch encrypted meta file from Ngrok Server
            const metaRes = await fetch(`${SERVER_URL}/lessons/${filename}`);
            const encryptedBuffer = await metaRes.arrayBuffer();

            const iv = new Uint8Array(encryptedBuffer.slice(0, 12));
            const ciphertext = encryptedBuffer.slice(12);

            try {
                const decryptedBuffer = await window.crypto.subtle.decrypt(
                    { name: "AES-GCM", iv: iv },
                    schoolKey,
                    ciphertext
                );

                const decryptedName = new TextDecoder().decode(decryptedBuffer);

                const btn = document.createElement('button');
                btn.className = 'btn';
                btn.style.background = '#2e7d32';
                btn.innerHTML = `⬇️ Download: ${decryptedName}`;
                btn.onclick = () => requestPayloadByHash(networkHash);

                catList.appendChild(btn);

            } catch (decryptError) {
                console.error("Wrong AES key for file:", filename);
            }
        }
    } catch (e) {
        catList.innerHTML = `<p style="color:#ff3333;">📡 Offline: Cannot reach the local mesh hub via Ngrok.</p>`;
    }
}

// --- 9. THE BLIND FETCH (Requests "999", gets Video) ---

// Helper function to resolve missing function call in loadUserDashboard()
async function requestPayload(literalName) {
    const enc = new TextEncoder();
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', enc.encode(literalName));
    const networkHash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
    await requestPayloadByHash(networkHash);
}

async function requestPayloadByHash(networkHash) {
    logToTerminal(`Direct routing requested for network hash: ${networkHash}`);

    let chunkIndex = 0;
    let keepFetching = true;
    let fileChunks = [];
    let totalDownloadedBytes = 0;
    const schoolKey = await getStudentDecryptionKey();

    showStudentAlert(`📥 Downloading secure slices...`);

    while (keepFetching) {
        // 3. Fetch video chunks from Ngrok Server
        const chunkUrl = `${SERVER_URL}/lessons/${networkHash}_${chunkIndex}.dat`;
        try {
            const res = await fetch(chunkUrl);
            if (res.ok) {
                const encryptedChunkData = await res.arrayBuffer();

                const iv = new Uint8Array(encryptedChunkData.slice(0, 12));
                const ciphertext = encryptedChunkData.slice(12);

                try {
                    const decryptedChunk = await window.crypto.subtle.decrypt(
                        { name: "AES-GCM", iv: iv },
                        schoolKey,
                        ciphertext
                    );

                    fileChunks.push(decryptedChunk);
                    totalDownloadedBytes += decryptedChunk.byteLength;
                    chunkIndex++;
                    await new Promise(resolve => setTimeout(resolve, 200));

                } catch (decryptErr) {
                    showStudentAlert(`❌ Decryption failed. Intruders blocked.`);
                    return;
                }
            } else {
                keepFetching = false;
            }
        } catch (e) {
            showStudentAlert(`📡 Connection dropped.`);
            return;
        }
    }

    if (fileChunks.length > 0) {
        const videoBlob = new Blob(fileChunks, { type: 'video/mp4' });
        const videoPlayer = document.getElementById('lesson-video');
        videoPlayer.src = URL.createObjectURL(videoBlob);

        document.getElementById('catalog-container').style.display = 'none';
        document.getElementById('video-container').style.display = 'block';
        videoPlayer.play();
        showStudentAlert(`✅ Decrypted and Playing!`);
    }
}

function closeVideo() {
    const videoPlayer = document.getElementById('lesson-video');
    videoPlayer.pause();
    videoPlayer.src = "";
    document.getElementById('video-container').style.display = 'none';
    document.getElementById('results-container').style.display = 'block';
}