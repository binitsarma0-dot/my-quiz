// State Management
let currentQuiz = null;
let currentQuestionIndex = 0;
let userAnswers = [];
let timerInterval = null;
let timeLeft = 30;
let history = JSON.parse(localStorage.getItem('quizHistory') || '[]');

// DOM Elements
const setupSection = document.getElementById('setup-section');
const loadingSection = document.getElementById('loading-section');
const quizSection = document.getElementById('quiz-section');
const resultsSection = document.getElementById('results-section');
const historySection = document.getElementById('history-section');
const welcomePopup = document.getElementById('welcome-popup');

const notesInput = document.getElementById('notes-input');
const pdfUpload = document.getElementById('pdf-upload');
const fileNameDisplay = document.getElementById('file-name');
const generateBtn = document.getElementById('generate-btn');

const questionNumber = document.getElementById('question-number');
const timerDisplay = document.getElementById('timer');
const progressBar = document.getElementById('progress-bar');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const skipBtn = document.getElementById('skip-btn');

const finalScore = document.getElementById('final-score');
const resultsSummary = document.getElementById('results-summary');
const explanationsContainer = document.getElementById('explanations-container');
const retakeBtn = document.getElementById('retake-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const newQuizBtn = document.getElementById('new-quiz-btn');

const historyToggleBtn = document.getElementById('history-toggle-btn');
const closeHistoryBtn = document.getElementById('close-history');
const historyList = document.getElementById('history-list');

// Initialize
window.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('visitedBefore')) {
        welcomePopup.classList.add('show');
    }
    updateHistoryUI();
});

// Welcome Popup
document.getElementById('start-btn').addEventListener('click', closeWelcome);
document.querySelector('.close-btn').addEventListener('click', closeWelcome);

function closeWelcome() {
    welcomePopup.classList.remove('show');
    localStorage.setItem('visitedBefore', 'true');
}

// PDF Upload Handling
pdfUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    fileNameDisplay.textContent = file.name;
    
    const reader = new FileReader();
    reader.onload = async function() {
        const typedarray = new Uint8Array(this.result);
        try {
            const pdf = await pdfjsLib.getDocument(typedarray).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                fullText += textContent.items.map(item => item.str).join(' ') + '\n';
            }
            notesInput.value = fullText;
        } catch (err) {
            alert('Error parsing PDF. Please try copying text manually.');
            console.error(err);
        }
    };
    reader.readAsArrayBuffer(file);
});

// Generate Quiz
generateBtn.addEventListener('click', async () => {
    const notes = notesInput.value.trim();
    if (!notes) {
        alert('Please enter some notes or upload a PDF first.');
        return;
    }

    const count = document.getElementById('question-count').value;
    const difficulty = document.getElementById('difficulty').value;
    const type = document.getElementById('question-type').value;

    showSection(loadingSection);

    try {
        const response = await fetch('/api/gemini', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes, count, difficulty, type })
        });

        const data = await response.json();
        
        if (data.error) throw new Error(data.error);
        
        currentQuiz = data.questions;
        startQuiz();
    } catch (err) {
        alert('Error: ' + err.message);
        showSection(setupSection);
    }
});

// Quiz Logic
function startQuiz() {
    currentQuestionIndex = 0;
    userAnswers = new Array(currentQuiz.length).fill(null);
    showSection(quizSection);
    displayQuestion();
}

function displayQuestion() {
    const q = currentQuiz[currentQuestionIndex];
    questionNumber.textContent = `Question ${currentQuestionIndex + 1} of ${currentQuiz.length}`;
    questionText.textContent = q.question;
    
    progressBar.style.width = `${((currentQuestionIndex + 1) / currentQuiz.length) * 100}%`;
    
    optionsContainer.innerHTML = '';
    q.options.forEach((option, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        if (userAnswers[currentQuestionIndex] === index) btn.classList.add('selected');
        btn.textContent = option;
        btn.onclick = () => selectOption(index);
        optionsContainer.appendChild(btn);
    });

    prevBtn.disabled = currentQuestionIndex === 0;
    nextBtn.innerHTML = currentQuestionIndex === currentQuiz.length - 1 ? 'Finish <i class="fas fa-check"></i>' : 'Next <i class="fas fa-arrow-right"></i>';
    
    resetTimer();
}

function selectOption(index) {
    userAnswers[currentQuestionIndex] = index;
    const btns = optionsContainer.querySelectorAll('.option-btn');
    btns.forEach((btn, i) => {
        btn.classList.toggle('selected', i === index);
    });
}

function resetTimer() {
    clearInterval(timerInterval);
    timeLeft = 30;
    timerDisplay.textContent = `${timeLeft}s`;
    
    timerInterval = setInterval(() => {
        timeLeft--;
        timerDisplay.textContent = `${timeLeft}s`;
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleNext(); // Auto-skip on timeout
        }
    }, 1000);
}

function handleNext() {
    if (currentQuestionIndex < currentQuiz.length - 1) {
        currentQuestionIndex++;
        displayQuestion();
    } else {
        showResults();
    }
}

nextBtn.onclick = handleNext;
prevBtn.onclick = () => {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        displayQuestion();
    }
};
skipBtn.onclick = handleNext;

// Results Logic
function showResults() {
    clearInterval(timerInterval);
    showSection(resultsSection);
    
    let score = 0;
    explanationsContainer.innerHTML = '<h3>Review Answers</h3>';
    
    currentQuiz.forEach((q, i) => {
        const isCorrect = userAnswers[i] === q.correct;
        if (isCorrect) score++;
        
        const item = document.createElement('div');
        item.className = `explanation-item ${isCorrect ? 'correct-ans' : 'wrong-ans'}`;
        item.innerHTML = `
            <p><strong>Q${i+1}: ${q.question}</strong></p>
            <p>Your answer: ${userAnswers[i] !== null ? q.options[userAnswers[i]] : '<span style="color:red">Skipped</span>'}</p>
            ${!isCorrect ? `<p>Correct answer: <span style="color:green">${q.options[q.correct]}</span></p>` : ''}
            <div class="explanation-text">
                <i class="fas fa-info-circle"></i> ${q.explanation}
            </div>
        `;
        explanationsContainer.appendChild(item);
    });
    
    finalScore.textContent = `${score}/${currentQuiz.length}`;
    
    // Save to history
    const quizResult = {
        date: new Date().toLocaleString(),
        score: score,
        total: currentQuiz.length,
        questions: currentQuiz,
        userAnswers: userAnswers
    };
    history.unshift(quizResult);
    if (history.length > 10) history.pop();
    localStorage.setItem('quizHistory', JSON.stringify(history));
    updateHistoryUI();
}

// History Logic
historyToggleBtn.onclick = () => historySection.classList.add('show');
closeHistoryBtn.onclick = () => historySection.classList.remove('show');

function updateHistoryUI() {
    if (history.length === 0) {
        historyList.innerHTML = '<p class="empty-msg">No quiz history yet.</p>';
        return;
    }
    
    historyList.innerHTML = '';
    history.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div class="history-date">${item.date}</div>
            <div class="history-score">Score: ${item.score}/${item.total}</div>
        `;
        div.onclick = () => {
            currentQuiz = item.questions;
            userAnswers = item.userAnswers;
            showResults();
            historySection.classList.remove('show');
        };
        historyList.appendChild(div);
    });
}

// Actions
retakeBtn.onclick = startQuiz;
newQuizBtn.onclick = () => showSection(setupSection);

downloadPdfBtn.onclick = () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text("Quiz Results", 20, 20);
    doc.setFontSize(12);
    doc.text(`Created by BINIT SARMA`, 20, 30);
    doc.text(`Score: ${finalScore.textContent}`, 20, 40);
    doc.text(`Date: ${new Date().toLocaleString()}`, 20, 50);
    
    let y = 70;
    currentQuiz.forEach((q, i) => {
        if (y > 270) {
            doc.addPage();
            y = 20;
        }
        doc.setFont("helvetica", "bold");
        doc.text(`Q${i+1}: ${q.question}`, 20, y);
        y += 10;
        doc.setFont("helvetica", "normal");
        doc.text(`Correct Answer: ${q.options[q.correct]}`, 20, y);
        y += 7;
        doc.text(`Explanation: ${q.explanation}`, 20, y, { maxWidth: 170 });
        y += 15;
    });
    
    doc.save("quiz-results.pdf");
};

// Helper
function showSection(section) {
    [setupSection, loadingSection, quizSection, resultsSection].forEach(s => s.classList.add('hidden'));
    section.classList.remove('hidden');
    window.scrollTo(0, 0);
}
