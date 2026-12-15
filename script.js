const defaultState = {
    title: '📚 Дневник — 5 класс',
    maxGrade: 10,
    subjects: []
};

let state = JSON.parse(localStorage.getItem('dark_diary_v3')) || defaultState;
let currentTab = 'q1';

const diaryTitleEl = document.getElementById('diary-title');
const mainView = document.getElementById('main-view');
const settingsView = document.getElementById('settings-view');
const subjectsListEl = document.getElementById('subjects-list');
const overallStatsEl = document.getElementById('overall-stats');
const tabBtns = document.querySelectorAll('.tab-btn');

const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const titleInput = document.getElementById('title-input');
const maxGradeSelect = document.getElementById('max-grade-select');
const newSubjectInput = document.getElementById('new-subject-input');
const addSubjectBtn = document.getElementById('add-subject-btn');
const settingsSubjectsList = document.getElementById('settings-subjects-list');
const resetAllBtn = document.getElementById('reset-all-btn');

function saveData() {
    localStorage.setItem('dark_diary_v3', JSON.stringify(state));
}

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
    if (state.subjects.length === 0) {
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
    subjectsListEl.innerHTML = '';
    renderOverallStats();

    if (state.subjects.length === 0) {
        subjectsListEl.innerHTML = `
            <div class="empty-state">
                <p>Список предметов пуст.</p>
                <p style="font-size: 14px; margin-top: 5px;">Открой настройки и добавь свои школьные предметы.</p>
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
                const gradeObj = typeof item === 'object' ? item : { val: item, date: '', note: '' };
                const badge = document.createElement('div');
                badge.className = `grade-badge ${getGradeClass(gradeObj.val)}`;
                badge.title = gradeObj.note ? `${gradeObj.date} — ${gradeObj.note}` : `Дата: ${gradeObj.date || 'не указана'} (нажми для изменения)`;

                badge.innerHTML = `
                    <span class="grade-val">${gradeObj.val}</span>
                    <span class="grade-date">${gradeObj.date || ''}</span>
                `;

                badge.onclick = () => {
                    const newVal = prompt(
                        `Оценка: ${gradeObj.val} (дата: ${gradeObj.date || 'нет'})\nВведи новую оценку от 1 до ${state.maxGrade} (или оставь пустым для удаления):`,
                        gradeObj.val
                    );
                    if (newVal === null) return;

                    if (newVal.trim() === '') {
                        qGrades.splice(idx, 1);
                    } else {
                        const num = parseInt(newVal);
                        if (!isNaN(num) && num >= 1 && num <= state.maxGrade) {
                            const newDate = prompt('Дата оценки (например, 15.12):', gradeObj.date || getTodayDate());
                            const newNote = prompt('Заметка (например: Контрольная, Стих):', gradeObj.note || '');
                            qGrades[idx] = {
                                val: num,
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
                    date: getTodayDate(),
                    note: ''
                });
                saveData();
                renderMain();
            };
            addPanel.appendChild(btn);
        }
        // Блок домашнего задания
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

titleInput.addEventListener('input', (e) => {
    state.title = e.target.value || '📚 Дневник';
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
    if (confirm('Точно удалить ВСЕ предметы, оценки и ДЗ? Это действие нельзя отменить.')) {
        state = JSON.parse(JSON.stringify(defaultState));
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

renderMain();

