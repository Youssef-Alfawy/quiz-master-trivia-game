// Bngeb el elements elly hanest5demha fel page
// Bnshra7 el step da
const sounds = {
  start: new Audio("./sounds/start.wav"),
  correct: new Audio("./sounds/correct.wav"),
  wrong: new Audio("./sounds/wrong.wav"),
  warning: new Audio("./sounds/warning.wav"),
  complete: new Audio("./sounds/complete.wav"),
};

function playSound(name) {
  const sound = sounds[name];
  if (!sound) return;

  // Bnshra7 el step da
  sound.currentTime = 0;
  sound.play().catch(() => {
    // El browser momken yemna3 el sound law mafesh user interaction
  });
}

// Bnfta7 w n2fel el custom dropdowns
function initCustomSelects() {
  document.querySelectorAll(".custom-select").forEach((select) => {
    const trigger = select.querySelector(".custom-select-trigger");
    const options = select.querySelectorAll(".custom-select-option");
    const hiddenInput = select.parentElement.querySelector(
      'input[type="hidden"]',
    );
    const textSpan = trigger.querySelector(".custom-select-text");
    const iconSpan = trigger.querySelector(".custom-select-icon");

    trigger.addEventListener("click", (event) => {
      event.stopPropagation();

      document.querySelectorAll(".custom-select.open").forEach((item) => {
        if (item !== select) item.classList.remove("open");
      });

      select.classList.toggle("open");
    });

    options.forEach((option) => {
      option.addEventListener("click", () => {
        const value = option.dataset.value;
        const icon = option.querySelector("i")?.outerHTML || "";
        const text = option.textContent.trim();

        select.dataset.value = value;
        if (hiddenInput) hiddenInput.value = value;
        textSpan.textContent = text;
        iconSpan.innerHTML = icon;

        options.forEach((item) => item.classList.remove("selected"));
        option.classList.add("selected");
        select.classList.remove("open");
      });
    });
  });
}

// Bn7arek zorar zeyada we no2san 3adad el as2ela
function initNumberInputs() {
  document.querySelectorAll(".number-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const wrapper = button.closest(".number-input-wrapper");
      const input = wrapper.querySelector('input[type="number"]');
      const min = parseInt(input.min, 10) || 1;
      const max = parseInt(input.max, 10) || 50;
      let value = parseInt(input.value, 10) || min;

      if (button.dataset.action === "increment" && value < max) {
        input.value = value + 1;
      } else if (button.dataset.action === "decrement" && value > min) {
        input.value = value - 1;
      }
    });
  });
}

// Bn2fel el dropdown law dosna barra el menu
function initClickOutside() {
  document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach((select) => {
      select.classList.remove("open");
    });
  });
}

// Class Quiz: mas2oola 3an el API wel score wel results
class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  // Bnshra7 el step da
  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });

    if (this.category) params.append("category", this.category);
    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  // Bngeb el as2ela mn OpenTDB
  async getQuestions() {
    const response = await fetch(this.buildApiUrl());
    if (!response.ok)
      throw new Error("Could not connect to the questions API.");

    const data = await response.json();

    if (data.response_code === 1) {
      throw new Error(
        "Not enough questions for these settings. Try another category or fewer questions.",
      );
    }
    if (data.response_code === 2) {
      throw new Error("The selected quiz settings are invalid.");
    }
    if (data.response_code === 3 || data.response_code === 4) {
      throw new Error("The API could not find questions. Please try again.");
    }
    if (
      data.response_code !== 0 ||
      !Array.isArray(data.results) ||
      data.results.length === 0
    ) {
      throw new Error("No questions were returned. Please try again.");
    }

    this.questions = data.results;
    this.numberOfQuestions = this.questions.length;
    return this.questions;
  }

  // Bnzawed score wa7ed law el egaba sa7
  incrementScore() {
    this.score += 1;
  }

  // Bneraga3 el so2al el 7aly
  getCurrentQuestion() {
    return this.questions[this.currentQuestionIndex] || null;
  }

  // Bnshra7 el step da
  nextQuestion() {
    this.currentQuestionIndex += 1;
    return !this.isComplete();
  }

  // Bnshra7 el step da
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  // Bn7seb nesbet el score
  getScorePercentage() {
    if (!this.questions.length) return 0;
    return Math.round((this.score / this.questions.length) * 100);
  }

  // Bngeeb el leaderboard mn localStorage
  getHighScores() {
    try {
      const scores = JSON.parse(localStorage.getItem("quizHighScores"));
      return Array.isArray(scores) ? scores : [];
    } catch (error) {
      return [];
    }
  }

  // Bnshra7 el step da
  isHighScore() {
    const scores = this.getHighScores();
    const percentage = this.getScorePercentage();
    return (
      scores.length < 10 || percentage > scores[scores.length - 1].percentage
    );
  }

  // Bn5azen a7san 10 natayeg
  saveHighScore() {
    const scores = this.getHighScores();

    scores.push({
      name: this.playerName,
      score: this.score,
      total: this.questions.length,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString(),
    });

    scores.sort((a, b) => b.percentage - a.percentage || b.score - a.score);

    try {
      localStorage.setItem(
        "quizHighScores",
        JSON.stringify(scores.slice(0, 10)),
      );
    } catch (error) {
      // Momken localStorage mayeb2ash available fel private mode
    }
  }

  // Bn3red natiget el game wel leaderboard
  endQuiz() {
    playSound("complete");
    const percentage = this.getScorePercentage();
    const highScore = this.isHighScore();
    if (highScore) this.saveHighScore();

    const scores = this.getHighScores();
    const leaderboard = scores
      .slice(0, 10)
      .map((item, index) => {
        const rankClass = ["gold", "silver", "bronze"][index] || "";
        return `<li class="leaderboard-item ${rankClass}">
        <span class="leaderboard-rank">#${index + 1}</span>
        <span class="leaderboard-name">${this.escapeHtml(item.name)}</span>
        <span class="leaderboard-score">${item.percentage}%</span>
      </li>`;
      })
      .join("");

    return `<div class="game-card results-card">
      <h2 class="results-title">Quiz Complete!</h2>
      <p class="results-score-display">${this.score}/${this.questions.length}</p>
      <p class="results-percentage">${percentage}% Accuracy</p>
      ${highScore ? '<div class="new-record-badge"><i class="fa-solid fa-star"></i> New High Score!</div>' : ""}
      <div class="leaderboard">
        <h4 class="leaderboard-title"><i class="fa-solid fa-trophy"></i> Leaderboard</h4>
        <ul class="leaderboard-list">${leaderboard || '<li class="leaderboard-item">No scores yet</li>'}</ul>
      </div>
      <div class="action-buttons">
        <button class="btn-restart" id="playAgain"><i class="fa-solid fa-rotate-right"></i> Play Again</button>
      </div>
    </div>`;
  }

  // Bn2amen el text abl ma n7oto fel HTML
  escapeHtml(value) {
    return String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[char],
    );
  }
}

// Class Question: mas2oola 3an so2al wa7ed wel timer wel answers
class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer),
    );
    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;
    this.keyHandler = null;
    this.nextTimeout = null;
    this.warningPlayed = false;
  }

  // Bn7awel HTML entities le text 3ady
  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(String(html), "text/html");
    return doc.documentElement.textContent;
  }

  // Bn2amen el text abl ma n3redo
  escapeHtml(value) {
    return String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[char],
    );
  }

  // Bn5alet tartib el egabat
  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];

    for (let i = answers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return answers;
  }

  // Bn7seb progress bar
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  // Bn3red el so2al wel answers
  displayQuestion() {
    const answersHtml = this.allAnswers
      .map(
        (answer, index) => `
      <button class="answer-btn" data-answer="${this.escapeHtml(answer)}">
        <span class="answer-key">${index + 1}</span>
        <span class="answer-text">${this.escapeHtml(answer)}</span>
      </button>`,
      )
      .join("");

    this.container.innerHTML = `<div class="game-card question-card">
      <div class="xp-bar-container">
        <div class="xp-bar-header">
          <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
          <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
        </div>
        <div class="xp-bar"><div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div></div>
      </div>
      <div class="stats-row">
        <div class="stat-badge category"><i class="fa-solid fa-bookmark"></i><span>${this.escapeHtml(this.category)}</span></div>
        <div class="stat-badge difficulty ${this.quiz.difficulty}"><i class="fa-solid fa-gauge-high"></i><span>${this.quiz.difficulty}</span></div>
        <div class="stat-badge timer"><i class="fa-solid fa-stopwatch"></i><span class="timer-value">15</span>s</div>
        <div class="stat-badge counter"><i class="fa-solid fa-gamepad"></i><span>${this.index + 1}/${this.quiz.numberOfQuestions}</span></div>
      </div>
      <h2 class="question-text">${this.escapeHtml(this.question)}</h2>
      <div class="answers-grid">${answersHtml}</div>
      <p class="keyboard-hint"><i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select</p>
      <div class="score-panel"><div class="score-item"><div class="score-item-label">Score</div><div class="score-item-value">${this.quiz.score}</div></div></div>
    </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  // Bnerbot el mouse wel keyboard bel answers
  addEventListeners() {
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      button.addEventListener("click", () => this.checkAnswer(button));
    });

    this.keyHandler = (event) => {
      if (this.answered || !/^[1-4]$/.test(event.key)) return;
      const button =
        this.container.querySelectorAll(".answer-btn")[Number(event.key) - 1];
      if (button) this.checkAnswer(button);
    };

    document.addEventListener("keydown", this.keyHandler);
  }

  // Bnshra7 el step da
  removeEventListeners() {
    if (this.keyHandler) {
      document.removeEventListener("keydown", this.keyHandler);
      this.keyHandler = null;
    }
  }

  // Bnshra7 el step da
  startTimer() {
    this.stopTimer();

    const timerBadge = this.container.querySelector(".stat-badge.timer");
    const timerValue = this.container.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      if (this.answered) return;

      this.timeRemaining = Math.max(0, this.timeRemaining - 1);
      timerValue.textContent = this.timeRemaining;

      // Bnshra7 el step da
      if (this.timeRemaining <= 10) timerBadge.classList.add("warning");

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        playSound("warning");
      }

      if (this.timeRemaining === 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  // Bnwa2af el timer
  stopTimer() {
    if (this.timerInterval !== null) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  // Bnshra7 el step da
  handleTimeUp() {
    if (this.answered) return;

    this.answered = true;
    this.removeEventListeners();
    playSound("wrong");
    this.highlightCorrectAnswer();

    const card = this.container.querySelector(".question-card");
    card.insertAdjacentHTML(
      "beforeend",
      '<div class="time-up-message"><i class="fa-solid fa-clock"></i> TIME\'S UP!</div>',
    );

    this.disableAnswers();
    this.animateQuestion(1500);
  }

  // Bnshra7 el step da
  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;

    if (selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase()) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      playSound("correct");
    } else {
      choiceElement.classList.add("wrong");
      playSound("wrong");
      this.highlightCorrectAnswer();
    }

    this.disableAnswers();

    const scoreValue = this.container.querySelector(".score-item-value");
    if (scoreValue) scoreValue.textContent = this.quiz.score;

    this.animateQuestion(1500);
  }

  // Bnshra7 el step da
  disableAnswers() {
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      if (
        !button.classList.contains("correct") &&
        !button.classList.contains("wrong") &&
        !button.classList.contains("correct-reveal")
      ) {
        button.classList.add("disabled");
      }
      button.disabled = true;
    });
  }

  // Bnewada7 el egaba el sa7
  highlightCorrectAnswer() {
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      if (
        button.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()
      ) {
        button.classList.add("correct-reveal");
      }
    });
  }

  // Bngeeb el so2al elly ba3do aw n3red el result
  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const nextQuestion = new Question(
        this.quiz,
        this.container,
        this.onQuizEnd,
      );
      nextQuestion.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      const playAgain = this.container.querySelector("#playAgain");
      if (playAgain) playAgain.addEventListener("click", this.onQuizEnd);
    }
  }

  // Bnshra7 el step da
  animateQuestion(duration = 1500) {
    if (this.nextTimeout) clearTimeout(this.nextTimeout);

    this.nextTimeout = setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      if (card) card.classList.add("exit");

      this.nextTimeout = setTimeout(() => this.getNextQuestion(), duration);
    }, 700);
  }
}

// Bnshra7 el step da
class App {
  constructor() {
    this.quizOptionsForm = document.getElementById("quizOptions");
    this.playerNameInput = document.getElementById("playerName");
    this.categoryInput = document.getElementById("categoryMenu");
    this.difficultyInput = document.getElementById("difficultyOptions");
    this.questionsNumber = document.getElementById("questionsNumber");
    this.startQuizBtn = document.getElementById("startQuiz");
    this.questionsContainer = document.getElementById("questionsContainer");
    this.currentQuiz = null;
    this.lastSettings = null;

    this.startQuizBtn.addEventListener("click", () => this.startQuiz());
    this.questionsNumber.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        this.startQuiz();
      }
    });
  }

  // Bn3red loading screen
  showLoading() {
    this.questionsContainer.innerHTML = `<div class="loading-overlay"><div class="loading-spinner"></div><p class="loading-text">Loading Questions...</p></div>`;
  }

  // Bn5afy loading screen
  hideLoading() {
    const loading = this.questionsContainer.querySelector(".loading-overlay");
    if (loading) loading.remove();
  }

  // Bnshra7 el step da
  showError(message) {
    this.questionsContainer.innerHTML = `<div class="game-card error-card">
      <div class="error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${this.escapeHtml(message)}</p>
      <button class="btn-play retry-btn"><i class="fa-solid fa-rotate-right"></i> Try Again</button>
    </div>`;

    this.questionsContainer
      .querySelector(".retry-btn")
      .addEventListener("click", () => {
        this.startQuiz(this.lastSettings);
      });
  }

  // Bnshra7 el step da
  validateForm() {
    const playerName = this.playerNameInput.value.trim();
    if (playerName.length < 3) {
      return {
        isValid: false,
        error: "Please enter a name with at least 3 characters.",
      };
    }

    const rawValue = this.questionsNumber.value.trim();
    const amount = Number(rawValue);

    if (!rawValue)
      return { isValid: false, error: "Please enter the number of questions." };
    if (!Number.isInteger(amount) || amount < 1)
      return { isValid: false, error: "The minimum number of questions is 1." };
    if (amount > 50)
      return {
        isValid: false,
        error: "The maximum number of questions is 50.",
      };

    return { isValid: true, error: null };
  }

  // Bnshra7 el step da
  showFormError(message) {
    const oldError = this.quizOptionsForm.querySelector(".form-error");
    if (oldError) oldError.remove();

    const error = document.createElement("div");
    error.className = "form-error";
    error.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${this.escapeHtml(message)}`;
    this.startQuizBtn.before(error);

    setTimeout(() => error.remove(), 3000);
  }

  // Bnshra7 el step da
  async startQuiz(settings = null) {
    let options;

    if (settings) {
      options = settings;
    } else {
      const validation = this.validateForm();

      if (!validation.isValid) {
        this.showFormError(validation.error);
        return;
      }

      options = {
        playerName: this.playerNameInput.value.trim(),
        category: this.categoryInput.value,
        difficulty: this.difficultyInput.value,
        numberOfQuestions: Number(this.questionsNumber.value),
      };
    }

    this.lastSettings = options;
    playSound("start");
    this.quizOptionsForm.classList.add("hidden");
    this.showLoading();

    this.currentQuiz = new Quiz(
      options.category,
      options.difficulty,
      options.numberOfQuestions,
      options.playerName,
    );

    try {
      await this.currentQuiz.getQuestions();
      this.hideLoading();

      const firstQuestion = new Question(
        this.currentQuiz,
        this.questionsContainer,
        () => this.resetToStart(),
      );

      firstQuestion.displayQuestion();
    } catch (error) {
      this.showError(
        error.message || "Failed to load questions. Please try again.",
      );
    }
  }

  // Bnshra7 el step da
  resetToStart() {
    this.questionsContainer.innerHTML = "";
    this.currentQuiz = null;
    this.quizOptionsForm.classList.remove("hidden");
  }

  // Bnshra7 el step da
  escapeHtml(value) {
    return String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[char],
    );
  }
}

// Bnshra7 el step da
document.addEventListener("DOMContentLoaded", () => {
  initCustomSelects();
  initNumberInputs();
  initClickOutside();
  new App();
});
