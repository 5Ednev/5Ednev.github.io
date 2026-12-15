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

const defaultDiaryState = {
    title: '📚 Дневник — 5 «Е» класс',
    maxGrade: 10,
    subjects: [],
    schedule: { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [] }
};

let dbData = {
    users: {},
    diary: JSON.parse(JSON.stringify(defaultDiaryState))
};

let currentUserKey = localStorage.getItem(CURRENT_USER_KEY) || null;
let currentTab = 'q1';

const authScreen = document.getElementById('auth-screen');
const appContainer = document.getElementById('app-container');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginError = document.getElementById('login-error');
const regError = document.getElementById('reg-error');
const loginSubmitBtn = document.getElementById('login-submit-btn');
const regSubmitBtn = document.getElementById('reg-submit-btn');

const diaryTitleEl = document.getElementById('diary-title');
const currentUserBadge = document.getElementById('current-user-badge');
const roleBadge = document.getElementById('role-badge');
const syncBtn = document.getElementById('sync-btn');
const logoutBtn = document.getElementById('logout-btn');
const mainView = document.getElementById('main-view');
const settingsView = document.getElementById('settings-view');
const subjectsListEl = document.getElementById('subjects-list');
const overallStatsEl = document.getElementById('overall-stats');
const tabBtns = document.querySelectorAll('.tab-btn');

const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const adminPermissionsCard = document.getElementById('admin-permissions-card');
const usersPermissionsList = document.getElementById('users-permissions-list');
const adminDangerCard = document.getElementById('admin-danger-card');
const titleInput = document.getElementById('title-input');
const maxGradeSelect = document.getElementById('max-grade-select');
const newSubjectInput = document.getElementById('new-subject-input');
const addSubjectBtn = document.getElementById('add-subject-btn');
const settingsSubjectsList = document.getElementById('settings-subjects-list');
const resetAllBtn = document.getElementById('reset-all-btn');

async function loadFromDB() {
    const res = await fetch(`${FIREBASE_URL}/school5e.json`);
    if (!res.ok) {
        throw new Error(`Ошибка чтения базы (${res.status}). Проверь вкладку Rules в Firebase!`);
    }
    const json = await res.json();
    if (json) {
        dbData.users = json.users || {};
        dbData.diary = json.diary || JSON.parse(JSON.stringify(defaultDiaryState));
        if (!dbData.diary.subjects) dbData.diary.subjects = [];
        if (!dbData.diary.schedule) dbData.diary.schedule = { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [] };
    }
}

async function saveToDB() {
    const res = await fetch(`${FIREBASE_URL}/school5e.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbData)
    });
    if (!res.ok) {
        throw new Error(`Ошибка записи в базу (${res.status}). Поставь ".write": true во вкладке Rules в Firebase!`);
    }
}

function getUserRole() {
    if (!currentUserKey || !dbData.users[currentUserKey]) return 'viewer';
    return dbData.users[currentUserKey].role || 'viewer';
}

function canEdit() {
    const role = getUserRole();
    return role === 'admin' || role === 'editor';
}

function isAdmin() {
    return getUserRole() === 'admin';
}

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
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    regError.classList.add('hidden');
    const name = document.getElementById('reg-name').value.trim();
    const pass = document.getElementById('reg-pass').value.trim();

    if (name.length < 2 || pass.length < 3) {
        regError.textContent = 'Имя от 2 букв, пароль от 3 символов.';
        regError.classList.remove('hidden');
        return;
    }

    regSubmitBtn.disabled = true;
    regSubmitBtn.textContent = '⏳ Подключение к базе...';

    try {
        await loadFromDB();
        const key = name.toLowerCase().replace(/[.#$\[\]\/]/g, '_');

        if (dbData.users[key]) {
            regError.textContent = 'Ученик с таким именем уже есть! Нажми «Вход».';
            regError.classList.remove('hidden');
            return;
        }

        const isFirstUser = Object.keys(dbData.users).length === 0;
        dbData.users[key] = {
            name: name,
            password: pass,
            role: isFirstUser ? 'admin' : 'viewer'
        };

        await saveToDB();
        enterDiary(key);
    } catch (err) {
        regError.textContent = err.message;
        regError.classList.remove('hidden');
    } finally {
        regSubmitBtn.disabled = false;
        regSubmitBtn.textContent = 'Зарегистрироваться';
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');
    const name = document.getElementById('login-name').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    const key = name.toLowerCase().replace(/[.#$\[\]\/]/g, '_');

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = '⏳ Вход...';

    try {
        await loadFromDB();

        if (!dbData.users[key]) {
            loginError.textContent = 'Ученик не найден. Сначала зарегистрируйся!';
            loginError.classList.remove('hidden');
            return;
        }

        if (dbData.users[key].password !== pass) {
            loginError.textContent = 'Неверный пароль!';
            loginError.classList.remove('hidden');
            return;
        }

        enterDiary(key);
    } catch (err) {
        loginError.textContent = err.message;
        loginError.classList.remove('hidden');
    } finally {
        loginSubmitBtn.disabled = false;
        loginSubmitBtn.textContent = 'Войти в дневник';
    }
});

function enterDiary(userKey) {
    currentUserKey = userKey;
    localStorage.setItem(CURRENT_USER_KEY, userKey);
    authScreen.classList.add('hidden');
    appContainer.classList.remove('hidden');
    loginForm.reset();
    registerForm.reset();
    renderMain();
}

logoutBtn.addEventListener('click', () => {
    currentUserKey = null;
    localStorage.removeItem(CURRENT_USER_KEY);
    appContainer.classList.add('hidden');
    authScreen.classList.remove('hidden');
});

syncBtn.addEventListener('click', async () => {
    syncBtn.textContent = '⏳ Загрузка...';
    try {
        await loadFromDB();
        if (!settingsView.classList.contains('hidden')) {
            renderSettings();
        } else {
            renderMain();
        }
    } catch (err) {
        alert(err.message);
    } finally {
        syncBtn.textContent = '🔄 Обновить';
    }
});

function getTodayDate() {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}.${month}`;
}

function getGradeClass(grade) {
    const num = Number(grade);
    if (dbData.diary.maxGrade === 10) {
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
    select.disabled = !canEdit();

    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '—';
    select.appendChild(emptyOpt);

    for (let i = 1; i <= dbData.diary.maxGrade; i++) {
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

function updateHeaderBadges() {
    const user = dbData.users[currentUserKey];
    const role = getUserRole();
    diaryTitleEl.textContent = dbData.diary.title;
    currentUserBadge.textContent = `👤 ${user ? user.name : 'Ученик'}`;

    const roleNames = {
        admin: '👑 Админ (полный доступ)',
        editor: '✏️ Редактор (ставит оценки)',
        viewer: '👀 Только просмотр'
    };
    roleBadge.textContent = roleNames[role] || '👀 Только просмотр';

    if (canEdit()) {
        openSettingsBtn.classList.remove('hidden');
    } else {
        openSettingsBtn.classList.add('hidden');
    }
}

function renderOverallStats() {
    const state = dbData.diary;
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
                if (s.quarterMarks && s.quarterMarks[q]) qAll.push(Number(s.quarterMarks[q]));
            });
            if (s.quarterMarks && s.quarterMarks.year) yearAll.push(Number(s.quarterMarks.year));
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
            const list = (s.grades && s.grades[currentTab]) || [];
            list.forEach(item => {
                const val = typeof item === 'object' ? item.val : item;
                allCurrentGrades.push(Number(val));
            });
            if (s.quarterMarks && s.quarterMarks[currentTab]) {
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
    updateHeaderBadges();
    const state = dbData.diary;
    const editable = canEdit();
    subjectsListEl.innerHTML = '';
    renderOverallStats();

    if (currentTab === 'schedule') {
        renderSchedule();
        return;
    }

    if (state.subjects.length === 0) {
        subjectsListEl.innerHTML = `
            <div class="empty-state">
                <p>Список предметов 5 «Е» класса пока пуст.</p>
                ${editable ? '<button onclick="openSettings()">⚙️ Добавить предметы в настройках</button>' : '<p style="font-size:13px; margin-top:6px;">Ожидай, пока администратор добавит предметы.</p>'}
            </div>
        `;
        return;
    }

    if (currentTab === 'year') {
        renderYearSummary();
        return;
    }
    state.subjects.forEach(subject => {
        if (!subject.grades) subject.grades = { q1: [], q2: [], q3: [], q4: [] };
        if (!subject.quarterMarks) subject.quarterMarks = { q1: '', q2: '', q3: '', q4: '', year: '' };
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
        
        const qSelect = createMarkSelect(qMark, async (val) => {
            subject.quarterMarks[currentTab] = val;
            await saveToDB();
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
                    : { val: item, date: '', author: 'Ученик', note: '' };

                const authorName = gradeObj.author || 'Ученик';
                const badge = document.createElement('div');
                badge.className = `grade-badge ${getGradeClass(gradeObj.val)}` + (editable ? ' editable' : '');
                badge.title = `${authorName} | Дата: ${gradeObj.date || 'нет'}${gradeObj.note ? ' | ' + gradeObj.note : ''}`;

                badge.innerHTML = `
                    <span class="grade-val">${gradeObj.val}</span>
                    <span class="grade-meta">${authorName}<br>${gradeObj.date || ''}</span>
                `;

                if (editable) {
                    badge.onclick = async () => {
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
                        await saveToDB();
                        renderMain();
                    };
                }

                gradesContainer.appendChild(badge);
            });
        }

        card.appendChild(header);
        card.appendChild(gradesContainer);

        if (editable) {
            const addPanel = document.createElement('div');
            addPanel.className = 'add-grade-panel';
            const currentUserName = dbData.users[currentUserKey].name;

            for (let i = 1; i <= state.maxGrade; i++) {
                const btn = document.createElement('button');
                btn.className = 'add-grade-btn';
                btn.textContent = i;
                btn.onclick = async () => {
                    const who = prompt(`Ставим оценку ${i}. Укажи имя:`, currentUserName);
                    if (who === null) return;

                    if (!subject.grades[currentTab]) subject.grades[currentTab] = [];
                    subject.grades[currentTab].push({
                        val: i,
                        author: who.trim() || currentUserName,
                        date: getTodayDate(),
                        note: ''
                    });
                    await saveToDB();
                    renderMain();
                };
                addPanel.appendChild(btn);
            }
            card.appendChild(addPanel);
        }
        const hwBox = document.createElement('div');
        hwBox.className = 'homework-box';

        const hwLabel = document.createElement('span');
        hwLabel.className = 'hw-label';
        hwLabel.textContent = '📖 ДЗ:';

        const hwInput = document.createElement('input');
        hwInput.type = 'text';
        hwInput.className = 'hw-input' + (subject.homework.done ? ' done' : '');
        hwInput.placeholder = editable ? 'Записать домашнее задание...' : 'Домашнее задание не записано';
        hwInput.value = subject.homework.text || '';
        hwInput.disabled = !editable;

        if (editable) {
            hwInput.addEventListener('change', async (e) => {
                subject.homework.text = e.target.value;
                await saveToDB();
            });
        }

        hwBox.appendChild(hwLabel);
        hwBox.appendChild(hwInput);

        if (editable) {
            const hwDoneBtn = document.createElement('button');
            hwDoneBtn.className = 'hw-done-btn' + (subject.homework.done ? ' active' : '');
            hwDoneBtn.textContent = subject.homework.done ? '✓ Сделано' : 'Готово';
            hwDoneBtn.onclick = async () => {
                subject.homework.done = !subject.homework.done;
                await saveToDB();
                renderMain();
            };
            hwBox.appendChild(hwDoneBtn);
        }

        card.appendChild(hwBox);
        subjectsListEl.appendChild(card);
    });
}

function renderSchedule() {
    const state = dbData.diary;
    const editable = canEdit();

    if (state.subjects.length === 0) {
        subjectsListEl.innerHTML = `
            <div class="empty-state">
                <p>Расписание 5 «Е» пока пустое.</p>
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
        dayHeader.appendChild(dayTitle);

        if (editable) {
            const addBtn = document.createElement('button');
            addBtn.className = 'add-lesson-btn';
            addBtn.textContent = '+ Урок';
            addBtn.onclick = async () => {
                if (!state.schedule[day.key]) state.schedule[day.key] = [];
                state.schedule[day.key].push({
                    subjectId: state.subjects[0].id,
                    note: ''
                });
                await saveToDB();
                renderSchedule();
            };
            dayHeader.appendChild(addBtn);
        }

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
                select.disabled = !editable;

                state.subjects.forEach(sub => {
                    const opt = document.createElement('option');
                    opt.value = sub.id;
                    opt.textContent = sub.name;
                    if (String(sub.id) === String(lesson.subjectId)) {
                        opt.selected = true;
                    }
                    select.appendChild(opt);
                });

                if (editable) {
                    select.addEventListener('change', async (e) => {
                        lesson.subjectId = Number(e.target.value);
                        await saveToDB();
                        renderSchedule();
                    });
                }

                const noteInput = document.createElement('input');
                noteInput.type = 'text';
                noteInput.className = 'lesson-note-input';
                noteInput.placeholder = 'Каб / время';
                noteInput.value = lesson.note || '';
                noteInput.disabled = !editable;
                if (editable) {
                    noteInput.addEventListener('change', async (e) => {
                        lesson.note = e.target.value;
                        await saveToDB();
                    });
                }

                top.appendChild(numSpan);
                top.appendChild(select);
                top.appendChild(noteInput);

                if (editable) {
                    const delBtn = document.createElement('button');
                    delBtn.className = 'lesson-del-btn';
                    delBtn.textContent = '✕';
                    delBtn.onclick = async () => {
                        lessons.splice(idx, 1);
                        await saveToDB();
                        renderSchedule();
                    };
                    top.appendChild(delBtn);
                }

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
    const state = dbData.diary;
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
        if (!subject.quarterMarks) subject.quarterMarks = { q1: '', q2: '', q3: '', q4: '', year: '' };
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

            const select = createMarkSelect(val, async (newVal) => {
                subject.quarterMarks[qKey] = newVal;
                await saveToDB();
                renderOverallStats();
                renderMain();
            });
            td.appendChild(select);
            tr.appendChild(td);
        });

        const tdYear = document.createElement('td');
        const yearSelect = createMarkSelect(subject.quarterMarks.year || '', async (newVal) => {
            subject.quarterMarks.year = newVal;
            await saveToDB();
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
    const state = dbData.diary;
    titleInput.value = state.title;
    maxGradeSelect.value = state.maxGrade;

    if (isAdmin()) {
        adminPermissionsCard.classList.remove('hidden');
        adminDangerCard.classList.remove('hidden');
        usersPermissionsList.innerHTML = '';

        Object.keys(dbData.users).forEach(uKey => {
            const u = dbData.users[uKey];
            const row = document.createElement('div');
            row.className = 'settings-subject-item';

            const nameSpan = document.createElement('span');
            nameSpan.className = 'perm-user-name';
            nameSpan.textContent = `👤 ${u.name}`;

            const roleSelect = document.createElement('select');
            roleSelect.innerHTML = `
                <option value="viewer">👀 Только просмотр</option>
                <option value="editor">✏️ Редактор (ставит оценки)</option>
                <option value="admin">👑 Админ (всё + права)</option>
            `;
            roleSelect.value = u.role || 'viewer';

            roleSelect.addEventListener('change', async (e) => {
                u.role = e.target.value;
                await saveToDB();
                updateHeaderBadges();
            });

            row.appendChild(nameSpan);
            row.appendChild(roleSelect);
            usersPermissionsList.appendChild(row);
        });
    } else {
        adminPermissionsCard.classList.add('hidden');
        adminDangerCard.classList.add('hidden');
    }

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
        input.addEventListener('change', async (e) => {
            const val = e.target.value.trim();
            if (val) {
                subject.name = val;
                await saveToDB();
            } else {
                e.target.value = subject.name;
            }
        });

        const delBtn = document.createElement('button');
        delBtn.className = 'del-btn';
        delBtn.textContent = 'Удалить';
        delBtn.onclick = async () => {
            if (confirm(`Удалить предмет "${subject.name}" и все его оценки?`)) {
                state.subjects = state.subjects.filter(s => s.id !== subject.id);
                Object.keys(state.schedule).forEach(dayKey => {
                    state.schedule[dayKey] = state.schedule[dayKey].filter(l => l.subjectId !== subject.id);
                });
                await saveToDB();
                renderSettings();
            }
        };

        row.appendChild(input);
        row.appendChild(delBtn);
        settingsSubjectsList.appendChild(row);
    });
}

function openSettings() {
    if (!canEdit()) return;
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

titleInput.addEventListener('change', async (e) => {
    dbData.diary.title = e.target.value || '📚 Дневник — 5 «Е» класс';
    await saveToDB();
});

maxGradeSelect.addEventListener('change', async (e) => {
    dbData.diary.maxGrade = Number(e.target.value);
    await saveToDB();
});

async function addSubject() {
    const name = newSubjectInput.value.trim();
    if (!name) return;

    dbData.diary.subjects.push({
        id: Date.now(),
        name: name,
        grades: { q1: [], q2: [], q3: [], q4: [] },
        quarterMarks: { q1: '', q2: '', q3: '', q4: '', year: '' },
        homework: { text: '', done: false }
    });

    newSubjectInput.value = '';
    await saveToDB();
    renderSettings();
}

addSubjectBtn.addEventListener('click', addSubject);
newSubjectInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addSubject();
});

resetAllBtn.addEventListener('click', async () => {
    if (!isAdmin()) return;
    if (confirm('Точно удалить ВСЕ предметы, оценки, расписание и ДЗ класса?')) {
        dbData.diary = JSON.parse(JSON.stringify(defaultDiaryState));
        await saveToDB();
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

(async function init() {
    if (currentUserKey) {
        try {
            await loadFromDB();
            if (dbData.users[currentUserKey]) {
                enterDiary(currentUserKey);
            } else {
                localStorage.removeItem(CURRENT_USER_KEY);
            }
        } catch (err) {
            console.error(err);
        }
    }
})();
