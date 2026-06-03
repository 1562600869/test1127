(function() {
  'use strict';

  const EXAM_DURATION = 45 * 60;
  const QUESTIONS_PER_STAGE = 10;
  const TOTAL_QUESTIONS = 40;
  const PASS_SCORE = 90;
  const SCORE_PER_QUESTION = 2.5;
  const STORAGE_KEY = 'exam_records';

  const appState = {
    currentPage: 'home',
    currentQuestionIndex: 0,
    examQuestions: [],
    userAnswers: [],
    startTime: null,
    timerId: null,
    remainingTime: EXAM_DURATION,
    examResult: null,
    animatedTimeProgress: 0,
    animatedAnswerProgress: 0,
    animationFrameId: null
  };

  const elements = {};

  function initElements() {
    elements.homePage = document.getElementById('home-page');
    elements.examPage = document.getElementById('exam-page');
    elements.resultPage = document.getElementById('result-page');
    elements.startExamBtn = document.getElementById('start-exam');
    elements.prevBtn = document.getElementById('prev-btn');
    elements.nextBtn = document.getElementById('next-btn');
    elements.submitBtn = document.getElementById('submit-btn');
    elements.backHomeBtn = document.getElementById('back-home');
    elements.retryExamBtn = document.getElementById('retry-exam');
    elements.clearRecordsBtn = document.getElementById('clear-records');
    elements.recordsList = document.getElementById('records-list');
    elements.totalExams = document.getElementById('total-exams');
    elements.passRate = document.getElementById('pass-rate');
    elements.avgScore = document.getElementById('avg-score');
    elements.gaugeCanvas = document.getElementById('gauge-canvas');
    elements.currentStage = document.getElementById('current-stage');
    elements.currentNum = document.getElementById('current-num');
    elements.totalNum = document.getElementById('total-num');
    elements.questionType = document.getElementById('question-type');
    elements.questionContent = document.getElementById('question-content');
    elements.optionsContainer = document.getElementById('options-container');
    elements.resultBadge = document.getElementById('result-badge');
    elements.finalScore = document.getElementById('final-score');
    elements.correctCount = document.getElementById('correct-count');
    elements.wrongCount = document.getElementById('wrong-count');
    elements.usedTime = document.getElementById('used-time');
  }

  function bindEvents() {
    elements.startExamBtn.addEventListener('click', startExam);
    elements.prevBtn.addEventListener('click', showPrevQuestion);
    elements.nextBtn.addEventListener('click', showNextQuestion);
    elements.submitBtn.addEventListener('click', confirmSubmit);
    elements.backHomeBtn.addEventListener('click', showHomePage);
    elements.retryExamBtn.addEventListener('click', startExam);
    elements.clearRecordsBtn.addEventListener('click', clearRecords);
  }

  function showPage(pageName) {
    [elements.homePage, elements.examPage, elements.resultPage].forEach(page => {
      page.classList.remove('active');
    });
    if (pageName === 'home') {
      elements.homePage.classList.add('active');
      loadHomeData();
    } else if (pageName === 'exam') {
      elements.examPage.classList.add('active');
    } else if (pageName === 'result') {
      elements.resultPage.classList.add('active');
    }
    appState.currentPage = pageName;
  }

  function getQuestionsByStage(stage) {
    return QUESTIONS.filter(q => q.stage === stage);
  }

  function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function generateExamQuestions() {
    const stages = ['prepare', 'start', 'drive', 'park'];
    const examQuestions = [];
    stages.forEach(stage => {
      const stageQuestions = getQuestionsByStage(stage);
      const shuffled = shuffleArray(stageQuestions);
      const selected = shuffled.slice(0, QUESTIONS_PER_STAGE);
      examQuestions.push(...selected);
    });
    return examQuestions;
  }

  function startExam() {
    stopTimer();
    cancelAnimationFrame(appState.animationFrameId);
    
    appState.examQuestions = generateExamQuestions();
    appState.userAnswers = new Array(TOTAL_QUESTIONS).fill(null);
    appState.currentQuestionIndex = 0;
    appState.remainingTime = EXAM_DURATION;
    appState.startTime = Date.now();
    appState.animatedTimeProgress = 0;
    appState.animatedAnswerProgress = 0;
    appState.examResult = null;

    elements.totalNum.textContent = TOTAL_QUESTIONS;
    
    showPage('exam');
    showQuestion(0);
    startTimer();
    drawGauge();
  }

  function showQuestion(index) {
    if (index < 0 || index >= TOTAL_QUESTIONS) return;
    
    appState.currentQuestionIndex = index;
    const question = appState.examQuestions[index];
    const userAnswer = appState.userAnswers[index];
    
    elements.currentNum.textContent = index + 1;
    elements.currentStage.textContent = STAGES[question.stage].name;
    elements.currentStage.style.background = `linear-gradient(135deg, ${STAGES[question.stage].color} 0%, ${lightenColor(STAGES[question.stage].color, 20)} 100%)`;
    elements.questionType.textContent = question.type === 'judge' ? '判断题' : '单选题';
    elements.questionContent.textContent = question.question;
    
    renderOptions(question, userAnswer, index);
    updateNavButtons();
  }

  function renderOptions(question, userAnswer, questionIndex) {
    elements.optionsContainer.innerHTML = '';
    
    const optionLabels = question.type === 'judge' ? ['正确', '错误'] : ['A', 'B', 'C', 'D'];
    
    question.options.forEach((option, optIndex) => {
      const optionEl = document.createElement('div');
      optionEl.className = 'option-item';
      
      if (userAnswer !== null) {
        if (optIndex === userAnswer) {
          const isCorrect = userAnswer === question.answer;
          optionEl.classList.add(isCorrect ? 'correct' : 'wrong');
        }
      }
      
      optionEl.innerHTML = `
        <span class="option-index">${optionLabels[optIndex]}</span>
        <span class="option-text">${option}</span>
      `;
      
      if (userAnswer === null) {
        optionEl.addEventListener('click', () => selectOption(questionIndex, optIndex));
      }
      
      elements.optionsContainer.appendChild(optionEl);
    });
  }

  function selectOption(questionIndex, optionIndex) {
    if (appState.userAnswers[questionIndex] !== null) return;
    
    appState.userAnswers[questionIndex] = optionIndex;
    const question = appState.examQuestions[questionIndex];
    
    const isCorrect = optionIndex === question.answer;
    const optionEls = elements.optionsContainer.querySelectorAll('.option-item');
    optionEls.forEach((el, idx) => {
      if (idx === optionIndex) {
        el.classList.add(isCorrect ? 'correct' : 'wrong');
      }
      el.style.pointerEvents = 'none';
    });
    
    updateNavButtons();
    drawGauge();
    
    const allAnswered = appState.userAnswers.every(a => a !== null);
    if (allAnswered) {
      setTimeout(() => {
        if (confirm('所有题目已作答完毕，是否立即交卷？')) {
          finishExam();
        }
      }, 500);
    }
  }

  function showPrevQuestion() {
    if (appState.currentQuestionIndex > 0) {
      showQuestion(appState.currentQuestionIndex - 1);
    }
  }

  function showNextQuestion() {
    if (appState.currentQuestionIndex < TOTAL_QUESTIONS - 1) {
      showQuestion(appState.currentQuestionIndex + 1);
    }
  }

  function updateNavButtons() {
    elements.prevBtn.disabled = appState.currentQuestionIndex === 0;
    
    const isLastQuestion = appState.currentQuestionIndex === TOTAL_QUESTIONS - 1;
    const currentAnswered = appState.userAnswers[appState.currentQuestionIndex] !== null;
    
    if (isLastQuestion) {
      elements.nextBtn.style.display = 'none';
    } else {
      elements.nextBtn.style.display = 'inline-flex';
    }
  }

  function confirmSubmit() {
    const unansweredCount = appState.userAnswers.filter(a => a === null).length;
    let message = '确定要交卷吗？';
    if (unansweredCount > 0) {
      message = `您还有 ${unansweredCount} 道题未作答，确定要交卷吗？`;
    }
    if (confirm(message)) {
      finishExam();
    }
  }

  function startTimer() {
    appState.timerId = setInterval(() => {
      appState.remainingTime--;
      drawGauge();
      
      if (appState.remainingTime <= 0) {
        alert('考试时间已到，系统将自动交卷！');
        finishExam();
      }
    }, 1000);
  }

  function stopTimer() {
    if (appState.timerId) {
      clearInterval(appState.timerId);
      appState.timerId = null;
    }
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function drawGauge() {
    const canvas = elements.gaugeCanvas;
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    
    const timeProgress = appState.remainingTime / EXAM_DURATION;
    const answeredCount = appState.userAnswers.filter(a => a !== null).length;
    const answerProgress = answeredCount / TOTAL_QUESTIONS;
    
    appState.animatedTimeProgress += (timeProgress - appState.animatedTimeProgress) * 0.15;
    appState.animatedAnswerProgress += (answerProgress - appState.animatedAnswerProgress) * 0.15;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const outerRadius = 95;
    const innerRadius = 70;
    const lineWidth = 14;
    
    drawProgressRing(ctx, centerX, centerY, outerRadius, lineWidth, 1, '#E5E6EB');
    const timeColor = appState.remainingTime <= 300 ? '#F53F3F' : '#165DFF';
    drawProgressRing(ctx, centerX, centerY, outerRadius, lineWidth, appState.animatedTimeProgress, timeColor);
    
    drawProgressRing(ctx, centerX, centerY, innerRadius, lineWidth, 1, '#E5E6EB');
    drawProgressRing(ctx, centerX, centerY, innerRadius, lineWidth, appState.animatedAnswerProgress, '#00B42A');
    
    ctx.font = 'bold 32px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    if (appState.remainingTime <= 300) {
      ctx.fillStyle = '#F53F3F';
      const shouldBlink = Math.floor(Date.now() / 500) % 2 === 0;
      ctx.globalAlpha = shouldBlink ? 1 : 0.5;
    } else {
      ctx.fillStyle = '#1D2129';
      ctx.globalAlpha = 1;
    }
    ctx.fillText(formatTime(appState.remainingTime), centerX, centerY);
    ctx.globalAlpha = 1;
    
    ctx.font = '12px "Noto Sans SC", sans-serif';
    ctx.fillStyle = '#86909C';
    ctx.fillText('剩余时间', centerX, centerY + 25);
    
    if (appState.currentPage === 'exam') {
      appState.animationFrameId = requestAnimationFrame(drawGauge);
    }
  }

  function drawProgressRing(ctx, x, y, radius, lineWidth, progress, color) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * progress);
    
    ctx.beginPath();
    ctx.arc(x, y, radius, startAngle, endAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function finishExam() {
    stopTimer();
    cancelAnimationFrame(appState.animationFrameId);
    
    const duration = Math.round((Date.now() - appState.startTime) / 1000);
    
    let correctCount = 0;
    appState.examQuestions.forEach((q, idx) => {
      if (appState.userAnswers[idx] === q.answer) {
        correctCount++;
      }
    });
    
    const score = Math.round(correctCount * SCORE_PER_QUESTION * 10) / 10;
    const pass = score >= PASS_SCORE;
    
    appState.examResult = {
      id: Date.now().toString(),
      date: formatDate(new Date()),
      score: score,
      totalQuestions: TOTAL_QUESTIONS,
      correctCount: correctCount,
      pass: pass,
      duration: duration
    };
    
    saveExamRecord(appState.examResult);
    showResultPage();
  }

  function showResultPage() {
    const result = appState.examResult;
    
    elements.resultBadge.textContent = result.pass ? '🎉 恭喜及格！' : '😔 未能及格，继续加油！';
    elements.resultBadge.className = 'result-badge ' + (result.pass ? 'pass' : 'fail');
    
    elements.finalScore.textContent = result.score;
    elements.finalScore.className = 'score-value ' + (result.pass ? 'pass' : 'fail');
    
    elements.correctCount.textContent = result.correctCount;
    elements.wrongCount.textContent = result.totalQuestions - result.correctCount;
    elements.usedTime.textContent = Math.round(result.duration / 60 * 10) / 10;
    
    showPage('result');
  }

  function showHomePage() {
    stopTimer();
    cancelAnimationFrame(appState.animationFrameId);
    showPage('home');
  }

  function saveExamRecord(record) {
    const records = getExamRecords();
    records.unshift(record);
    if (records.length > 10) {
      records.splice(10);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function getExamRecords() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  function clearRecords() {
    if (confirm('确定要清空所有考试记录吗？此操作不可恢复。')) {
      localStorage.removeItem(STORAGE_KEY);
      loadHomeData();
    }
  }

  function calculatePassRate(records) {
    if (records.length === 0) return 0;
    const passCount = records.filter(r => r.pass).length;
    return Math.round(passCount / records.length * 100);
  }

  function calculateAvgScore(records) {
    if (records.length === 0) return 0;
    const total = records.reduce((sum, r) => sum + r.score, 0);
    return Math.round(total / records.length * 10) / 10;
  }

  function loadHomeData() {
    const records = getExamRecords();
    
    elements.totalExams.textContent = records.length;
    elements.passRate.textContent = calculatePassRate(records) + '%';
    elements.avgScore.textContent = calculateAvgScore(records);
    
    renderRecordsList(records);
  }

  function renderRecordsList(records) {
    if (records.length === 0) {
      elements.recordsList.innerHTML = '<p class="empty-tip">暂无考试记录，开始你的第一次模拟考试吧！</p>';
      return;
    }
    
    elements.recordsList.innerHTML = records.map(record => `
      <div class="record-item">
        <div class="record-info">
          <span class="record-date">${record.date}</span>
          <span class="record-score ${record.pass ? 'pass' : 'fail'}">${record.score} 分</span>
        </div>
        <span class="pass-badge ${record.pass ? 'pass' : 'fail'}">${record.pass ? '及格' : '不及格'}</span>
      </div>
    `).join('');
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  }

  function lightenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    ).toString(16).slice(1);
  }

  function init() {
    initElements();
    bindEvents();
    loadHomeData();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
