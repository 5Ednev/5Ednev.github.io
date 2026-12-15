const FIREBASE_URL = "https://ednev-4d72e-default-rtdb.firebaseio.com";

const CURRENT_USER_KEY = 'diary_5e_online_user';

const daysOfWeek = [
    { key: 'mon', name: 'Понедельник' },
    { key: 'tue', name: 'Вторник' },
    { key: 'wed', name: 'Среда' },
    { key: 'thu', name: 'Четверг' },
    { key: 'fri', name: 'Пятница' },
    { key: 'sat', name: 'Суббота' }
];

function createEmptyUserData(userName) {
    return {
        studentName: userName,
        title: '📚 Дневник — 5 «Е» класс',
        maxGrade: 10,
        subjects: [],
        schedule: { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [] }
    };
}

let usersDB = JSON.parse(localStorage.getItem(USERS_KEY)) || {};
let currentUsername = localStorage.getItem(CURRENT_USER_KEY) || null;
let state = null;
let currentTab = 'q1';

// Элементы авторизации
const authScreen = document.getElementById('auth-screen');
const appContainer = document.getElementById('app-container');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginError = document.getElementById('login-error');
const regError = document.getElementById('reg-error');

// Элементы основного экрана
const diaryTitleEl = document.getElementById('diary-title');
const currentUserBadge = document.getElementById('current-user-badge');
const logoutBtn = document.getElementById('logout-btn');
const mainView = document.getElementById('main-view');
const settingsView = document.getElementById('settings-view');
const subjectsListEl = document.getElementById('subjects-list');
const overallStatsEl = document.getElementById('overall-stats');
const tabBtns = document.querySelectorAll('.tab-btn');

// Элементы настроек
const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const profileNameInput = document.getElementById('profile-name-input');
const titleInput = document.getElementById('title-input');
const maxGradeSelect = document.getElementById('max-grade-select');
const newSubjectInput = document.getElementById('new-subject-input');
const addSubjectBtn = document.getElementById('add-subject-btn');
const settingsSubjectsList = document.getElementById('settings-subjects-list');
const resetAllBtn = document.getElementById('reset-all-btn');

function saveUsersDB() {
    localStorage.setItem(USERS_KEY, JSON.stringify(usersDB));
}

function saveData() {
    if (!currentUsername || !usersDB[currentUsername]) return;
    usersDB[currentUsername].data = state;
    saveUsersDB();
}

// Переключение вкладок Вход / Регистрация
tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    loginError.classList.add('hidden');
});

tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    regError.classList.add('hidden');
});

// Регистрация нового ученика
registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const pass = document.getElementById('reg-pass').value.trim();

    if (name.length < 2) {
        regError.textContent = 'Имя должно быть не короче 2 букв.';
        regError.classList.remove('hidden');
        return;
    }
    if (pass.length < 3) {
        regError.textContent = 'Пароль должен быть не короче 3 символов.';
        regError.classList.remove('hidden');
        return;
    }

    const key = name.toLowerCase();
    if (usersDB[key]) {
        regError.textContent = 'Ученик с таким именем уже зарегистрирован! Перейди во вкладку «Вход».';
        regError.classList.remove('hidden');
        return;
    }

    usersDB[key] = {
        password: pass,
        data: createEmptyUserData(name)
    };
    saveUsersDB();
    loginUser(key);
});

// Вход в аккаунт
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('login-name').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    const key = name.toLowerCase();

    if (!usersDB[key]) {
        loginError.textContent = 'Такой ученик не найден. Сначала зарегистрируйся!';
        loginError.classList.remove('hidden');
        return;
    }
    if (usersDB[key].password !== pass) {
        loginError.textContent = 'Неверный пароль!';
        loginError.classList.remove('hidden');
        return;
    }

    loginUser(key);
});

function loginUser(userKey) {
    currentUsername = userKey;
    localStorage.setItem(CURRENT_USER_KEY, userKey);
    state = usersDB[userKey].data;
    if (!state.schedule) state.schedule = { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [] };

    authScreen.classList.add('hidden');
    appContainer.classList.remove('hidden');
    loginForm.reset();
    registerForm.reset();
    renderMain();
}

logoutBtn.addEventListener('click', () => {
    currentUsername = null;
    state = null;
    localStorage.removeItem(CURRENT_USER_KEY);
    appContainer.classList.add('hidden');
    authScreen.classList.remove('hidden');
});

function getTodayDate() {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}.${month}`;
}

function getGradeClass(grade) {
    const num = Number(grade);
    if (state.maxGrade === 10) {
        if (num >= 8) return 'grade-high';
        if (num >= 6) return 'grade-good';
        if (num >= 4) return 'grade-mid';
        return 'grade-low';
    } else {
        if (num === 5) return 'grade-high';
        if (num === 4) return 'grade-good';
        if (num === 3) return 'grade-mid';
        return 'grade-low';
    }
}

function getAverage(arr) {
    if (!arr || arr.length === 0) return null;
    const sum = arr.reduce((a, b) => a + Number(b), 0);
    return (sum / arr.length).toFixed(2);
}

function createMarkSelect(currentValue, onChangeCallback) {
    const select = document.createElement('select');
    select.className = 'quarter-mark-select';

    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '—';
    select.appendChild(emptyOpt);

    for (let i = 1; i <= state.maxGrade; i++) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = i;
        if (String(currentValue) === String(i)) {
            opt.selected = true;
        }
        select.appendChild(opt);
    }

    select.addEventListener('change', (e) => {
        onChangeCallback(e.target.value);
    });

    return select;
}

function renderOverallStats() {
    if (state.subjects.length === 0 || currentTab === 'schedule') {
        overallStatsEl.classList.add('hidden');
        return;
    }

    overallStatsEl.classList.remove('hidden');

    if (currentTab === 'year') {
        const qAll = [];
        const yearAll = [];

        state.subjects.forEach(s => {
            ['q1', 'q2', 'q3', 'q4'].forEach(q => {
                if (s.quarterMarks[q]) qAll.push(Number(s.quarterMarks[q]));
            });
            if (s.quarterMarks.year) yearAll.push(Number(s.quarterMarks.year));
        });

        const avgQ = getAverage(qAll) || '—';
        const avgY = getAverage(yearAll) || '—';
        overallStatsEl.innerHTML = `
            <span>📊 Средний по всем четвертным: <strong>${avgQ}</strong></span>
            <span>🏆 Средний по всем годовым: <strong>${avgY}</strong></span>
        `;
    } else {
        const allCurrentGrades = [];
        const allQuarterMarks = [];

        state.subjects.forEach(s => {
            const list = s.grades[currentTab] || [];
            list.forEach(item => {
                const val = typeof item === 'object' ? item.val : item;
                allCurrentGrades.push(Number(val));
            });
            if (s.quarterMarks[currentTab]) {
                allQuarterMarks.push(Number(s.quarterMarks[currentTab]));
            }
        });

        const avgCurr = getAverage(allCurrentGrades) || '—';
        const avgQMark = getAverage(allQuarterMarks) || '—';
        overallStatsEl.innerHTML = `
            <span>📈 Общий средний балл в четверти: <strong>${avgCurr}</strong></span>
            <span>📝 Средний по итоговым за четверть: <strong>${avgQMark}</strong></span>
        `;
    }
}
function renderMain() {
    diaryTitleEl.textContent = state.title;
    currentUserBadge.textContent = `👤 ${state.studentName}`;
    subjectsListEl.innerHTML = '';
    renderOverallStats();

    if (currentTab === 'schedule') {
        renderSchedule();
        return;
    }

    if (state.subjects.length === 0) {
        subjectsListEl.innerHTML = `
            <div class="empty-state">
                <p>Список предметов пуст.</p>
                <p style="font-size: 14px; margin-top: 5px;">Открой настройки и добавь предметы 5 «Е» класса.</p>
                <button onclick="openSettings()">⚙️ Перейти в настройки</button>
            </div>
        `;
        return;
    }

    if (currentTab === 'year') {
        renderYearSummary();
        return;
    }

    state.subjects.forEach(subject => {
        if (!subject.homework) subject.homework = { text: '', done: false };
        const qGrades = subject.grades[currentTab] || [];
        const qMark = subject.quarterMarks[currentTab] || '';

        const card = document.createElement('div');
        card.className = 'subject-card';

        const header = document.createElement('div');
        header.className = 'subject-header';

        const nameEl = document.createElement('div');
        nameEl.className = 'subject-name';
        nameEl.textContent = subject.name;

        const statsBox = document.createElement('div');
        statsBox.className = 'stats-box';

        const numericGrades = qGrades.map(g => typeof g === 'object' ? g.val : g);
        const avg = getAverage(numericGrades);
        const avgBadge = document.createElement('span');
        avgBadge.className = 'average-badge';
        avgBadge.textContent = avg ? `Средний: ${avg}` : 'Нет оценок';

        const qMarkBox = document.createElement('div');
        qMarkBox.className = 'quarter-mark-box';
        qMarkBox.innerHTML = '<span>За четверть:</span>';
        
        const qSelect = createMarkSelect(qMark, (val) => {
            subject.quarterMarks[currentTab] = val;
            saveData();
            renderOverallStats();
        });
        qMarkBox.appendChild(qSelect);

        statsBox.appendChild(avgBadge);
        statsBox.appendChild(qMarkBox);
        header.appendChild(nameEl);
        header.appendChild(statsBox);

        const gradesContainer = document.createElement('div');
        gradesContainer.className = 'grades-container';

        if (qGrades.length === 0) {
            gradesContainer.innerHTML = '<span style="color:#64748b; font-size:14px;">Оценок в этой четверти пока нет</span>';
        } else {
            qGrades.forEach((item, idx) => {
                const gradeObj = typeof item === 'object'
                    ? item
                    : { val: item, date: '', author: state.studentName, note: '' };

                const authorName = gradeObj.author || state.studentName;
                const badge = document.createElement('div');
                badge.className = `grade-badge ${getGradeClass(gradeObj.val)}`;
                badge.title = `${authorName} | Дата: ${gradeObj.date || 'нет'}${gradeObj.note ? ' | ' + gradeObj.note : ''} (нажми для изменения)`;

                badge.innerHTML = `
                    <span class="grade-val">${gradeObj.val}</span>
                    <span class="grade-meta">${authorName}<br>${gradeObj.date || ''}</span>
                `;

                badge.onclick = () => {
                    const newVal = prompt(
                        `Оценка: ${gradeObj.val} (${authorName}, ${gradeObj.date || 'без даты'})\nВведи новую оценку от 1 до ${state.maxGrade} (или сотри всё для удаления):`,
                        gradeObj.val
                    );
                    if (newVal === null) return;

                    if (newVal.trim() === '') {
                        qGrades.splice(idx, 1);
                    } else {
                        const num = parseInt(newVal);
                        if (!isNaN(num) && num >= 1 && num <= state.maxGrade) {
                            const newAuthor = prompt('Укажи имя для этой оценки:', authorName);
                            const newDate = prompt('Дата оценки (например, 15.12):', gradeObj.date || getTodayDate());
                            const newNote = prompt('Заметка (Контрольная, Стих и т.д.):', gradeObj.note || '');
                            qGrades[idx] = {
                                val: num,
                                author: (newAuthor !== null && newAuthor.trim() !== '') ? newAuthor.trim() : authorName,
                                date: newDate !== null ? newDate.trim() : gradeObj.date,
                                note: newNote !== null ? newNote.trim() : gradeObj.note
                            };
                        } else {
                            alert(`Нужно ввести число от 1 до ${state.maxGrade}`);
                            return;
                        }
                    }
                    saveData();
                    renderMain();
                };

                gradesContainer.appendChild(badge);
            });
        }

        const addPanel = document.createElement('div');
        addPanel.className = 'add-grade-panel';

        for (let i = 1; i <= state.maxGrade; i++) {
            const btn = document.createElement('button');
            btn.className = 'add-grade-btn';
            btn.textContent = i;
            btn.onclick = () => {
                subject.grades[currentTab].push({
                    val: i,
                    author: state.studentName,
                    date: getTodayDate(),
                    note: ''
                });
                saveData();
                renderMain();
            };
            addPanel.appendChild(btn);
        }
        const hwBox = document.createElement('div');
        hwBox.className = 'homework-box';

        const hwLabel = document.createElement('span');
        hwLabel.className = 'hw-label';
        hwLabel.textContent = '📖 ДЗ:';

        const hwInput = document.createElement('input');
        hwInput.type = 'text';
        hwInput.className = 'hw-input' + (subject.homework.done ? ' done' : '');
        hwInput.placeholder = 'Записать домашнее задание...';
        hwInput.value = subject.homework.text || '';

        hwInput.addEventListener('input', (e) => {
            subject.homework.text = e.target.value;
            saveData();
        });

        const hwDoneBtn = document.createElement('button');
        hwDoneBtn.className = 'hw-done-btn' + (subject.homework.done ? ' active' : '');
        hwDoneBtn.textContent = subject.homework.done ? '✓ Сделано' : 'Готово';

        hwDoneBtn.onclick = () => {
            subject.homework.done = !subject.homework.done;
            saveData();
            renderMain();
        };

        hwBox.appendChild(hwLabel);
        hwBox.appendChild(hwInput);
        hwBox.appendChild(hwDoneBtn);

        card.appendChild(header);
        card.appendChild(gradesContainer);
        card.appendChild(addPanel);
        card.appendChild(hwBox);
        subjectsListEl.appendChild(card);
    });
}

function renderSchedule() {
    if (state.subjects.length === 0) {
        subjectsListEl.innerHTML = `
            <div class="empty-state">
                <p>Чтобы составить расписание 5 «Е», сначала добавь школьные предметы в настройках.</p>
                <button onclick="openSettings()">⚙️ Перейти в настройки</button>
            </div>
        `;
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'schedule-grid';

    daysOfWeek.forEach(day => {
        const dayCard = document.createElement('div');
        dayCard.className = 'day-card';

        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';

        const dayTitle = document.createElement('span');
        dayTitle.className = 'day-title';
        dayTitle.textContent = day.name;

        const addBtn = document.createElement('button');
        addBtn.className = 'add-lesson-btn';
        addBtn.textContent = '+ Урок';
        addBtn.onclick = () => {
            state.schedule[day.key].push({
                subjectId: state.subjects[0].id,
                note: ''
            });
            saveData();
            renderSchedule();
        };

        dayHeader.appendChild(dayTitle);
        dayHeader.appendChild(addBtn);

        const lessonsList = document.createElement('div');
        lessonsList.className = 'lessons-list';

        const lessons = state.schedule[day.key] || [];
        if (lessons.length === 0) {
            lessonsList.innerHTML = '<span style="color:#64748b; font-size:13px;">Уроков нет</span>';
        } else {
            lessons.forEach((lesson, idx) => {
                const row = document.createElement('div');
                row.className = 'lesson-row';

                const top = document.createElement('div');
                top.className = 'lesson-top';

                const numSpan = document.createElement('span');
                numSpan.className = 'lesson-num';
                numSpan.textContent = `${idx + 1}.`;

                const select = document.createElement('select');
                select.className = 'lesson-select';

                state.subjects.forEach(sub => {
                    const opt = document.createElement('option');
                    opt.value = sub.id;
                    opt.textContent = sub.name;
                    if (String(sub.id) === String(lesson.subjectId)) {
                        opt.selected = true;
                    }
                    select.appendChild(opt);
                });

                select.addEventListener('change', (e) => {
                    lesson.subjectId = Number(e.target.value);
                    saveData();
                    renderSchedule();
                });

                const noteInput = document.createElement('input');
                noteInput.type = 'text';
                noteInput.className = 'lesson-note-input';
                noteInput.placeholder = 'Каб / время';
                noteInput.value = lesson.note || '';
                noteInput.addEventListener('input', (e) => {
                    lesson.note = e.target.value;
                    saveData();
                });

                const delBtn = document.createElement('button');
                delBtn.className = 'lesson-del-btn';
                delBtn.textContent = '✕';
                delBtn.title = 'Убрать урок';
                delBtn.onclick = () => {
                    lessons.splice(idx, 1);
                    saveData();
                    renderSchedule();
                };

                top.appendChild(numSpan);
                top.appendChild(select);
                top.appendChild(noteInput);
                top.appendChild(delBtn);
                row.appendChild(top);

                const foundSub = state.subjects.find(s => String(s.id) === String(lesson.subjectId));
                if (foundSub && foundSub.homework && foundSub.homework.text.trim() !== '') {
                    const hwPrev = document.createElement('div');
                    hwPrev.className = 'lesson-hw-preview' + (foundSub.homework.done ? ' done' : '');
                    hwPrev.textContent = `ДЗ: ${foundSub.homework.text}`;
                    row.appendChild(hwPrev);
                }

                lessonsList.appendChild(row);
            });
        }

        dayCard.appendChild(dayHeader);
        dayCard.appendChild(lessonsList);
        grid.appendChild(dayCard);
    });

    subjectsListEl.appendChild(grid);
}

function renderYearSummary() {
    const wrapper = document.createElement('div');
    wrapper.className = 'summary-table-wrapper';

    const table = document.createElement('table');
    table.innerHTML = `
        <thead>
            <tr>
                <th>Предмет</th>
                <th>1 четв.</th>
                <th>2 четв.</th>
                <th>3 четв.</th>
                <th>4 четв.</th>
                <th>Годовая</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;

    const tbody = table.querySelector('tbody');

    state.subjects.forEach(subject => {
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.textContent = subject.name;
        tr.appendChild(tdName);

        const qKeys = ['q1', 'q2', 'q3', 'q4'];
        const numericMarks = [];

        qKeys.forEach(qKey => {
            const td = document.createElement('td');
            const val = subject.quarterMarks[qKey] || '';
            if (val) numericMarks.push(Number(val));

            const select = createMarkSelect(val, (newVal) => {
                subject.quarterMarks[qKey] = newVal;
                saveData();
                renderOverallStats();
                renderMain();
            });
            td.appendChild(select);
            tr.appendChild(td);
        });

        const tdYear = document.createElement('td');
        const yearSelect = createMarkSelect(subject.quarterMarks.year || '', (newVal) => {
            subject.quarterMarks.year = newVal;
            saveData();
            renderOverallStats();
        });
        tdYear.appendChild(yearSelect);

        if (numericMarks.length > 0) {
            const avgQuarter = getAverage(numericMarks);
            const hint = document.createElement('span');
            hint.className = 'auto-year-hint';
            hint.textContent = `Ср: ${avgQuarter} (≈${Math.round(avgQuarter)})`;
            tdYear.appendChild(hint);
        }

        tr.appendChild(tdYear);
        tbody.appendChild(tr);
    });

    wrapper.appendChild(table);
    subjectsListEl.appendChild(wrapper);
}

function renderSettings() {
    profileNameInput.value = state.studentName;
    titleInput.value = state.title;
    maxGradeSelect.value = state.maxGrade;
    settingsSubjectsList.innerHTML = '';

    if (state.subjects.length === 0) {
        settingsSubjectsList.innerHTML = '<p style="color:#64748b; font-size:14px;">Пока не добавлено ни одного предмета.</p>';
        return;
    }

    state.subjects.forEach(subject => {
        const row = document.createElement('div');
        row.className = 'settings-subject-item';

        const input = document.createElement('input');
        input.type = 'text';
        input.value = subject.name;
        input.addEventListener('change', (e) => {
            const val = e.target.value.trim();
            if (val) {
                subject.name = val;
                saveData();
            } else {
                e.target.value = subject.name;
            }
        });

        const delBtn = document.createElement('button');
        delBtn.className = 'del-btn';
        delBtn.textContent = 'Удалить';
        delBtn.onclick = () => {
            if (confirm(`Удалить предмет "${subject.name}" и все его оценки?`)) {
                state.subjects = state.subjects.filter(s => s.id !== subject.id);
                Object.keys(state.schedule).forEach(dayKey => {
                    state.schedule[dayKey] = state.schedule[dayKey].filter(l => l.subjectId !== subject.id);
                });
                saveData();
                renderSettings();
            }
        };

        row.appendChild(input);
        row.appendChild(delBtn);
        settingsSubjectsList.appendChild(row);
    });
}

function openSettings() {
    mainView.classList.add('hidden');
    overallStatsEl.classList.add('hidden');
    settingsView.classList.remove('hidden');
    renderSettings();
}

function closeSettings() {
    settingsView.classList.add('hidden');
    mainView.classList.remove('hidden');
    renderMain();
}

openSettingsBtn.addEventListener('click', openSettings);
closeSettingsBtn.addEventListener('click', closeSettings);

profileNameInput.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (val) {
        state.studentName = val;
        saveData();
    }
});

titleInput.addEventListener('input', (e) => {
    state.title = e.target.value || '📚 Дневник — 5 «Е» класс';
    saveData();
});

maxGradeSelect.addEventListener('change', (e) => {
    state.maxGrade = Number(e.target.value);
    saveData();
});

function addSubject() {
    const name = newSubjectInput.value.trim();
    if (!name) return;

    state.subjects.push({
        id: Date.now(),
        name: name,
        grades: { q1: [], q2: [], q3: [], q4: [] },
        quarterMarks: { q1: '', q2: '', q3: '', q4: '', year: '' },
        homework: { text: '', done: false }
    });

    newSubjectInput.value = '';
    saveData();
    renderSettings();
}

addSubjectBtn.addEventListener('click', addSubject);
newSubjectInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addSubject();
});

resetAllBtn.addEventListener('click', () => {
    if (confirm('Точно удалить ВСЕ твои предметы, оценки, расписание и ДЗ?')) {
        state = createEmptyUserData(state.studentName);
        saveData();
        renderSettings();
    }
});

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (!settingsView.classList.contains('hidden')) {
            closeSettings();
        }
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTab = btn.dataset.tab;
        renderMain();
    });
});

// Проверка активной сессии при открытии страницы
if (currentUsername && usersDB[currentUsername]) {
    loginUser(currentUsername);
}
