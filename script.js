// Стандартные предметы для 5 класса (загружаются только при первом запуске)
const defaultSubjects = [
    { id: 1, name: 'Математика', grades: [9, 8, 10] },
    { id: 2, name: 'Русский язык', grades: [8, 9] },
    { id: 3, name: 'Русская литература', grades: [10] },
    { id: 4, name: 'Белорусский язык', grades: [8, 7] },
    { id: 5, name: 'Английский язык', grades: [9, 9] },
    { id: 6, name: 'История', grades: [10, 9] },
    { id: 7, name: 'Человек и мир', grades: [9] }
];

// Загружаем данные из памяти браузера или берем стандартные
let subjects = JSON.parse(localStorage.getItem('diary_5_grade')) || defaultSubjects;

const subjectsListEl = document.getElementById('subjects-list');
const newSubjectInput = document.getElementById('new-subject-input');
const addSubjectBtn = document.getElementById('add-subject-btn');

// Функция сохранения в localStorage
function saveData() {
    localStorage.setItem('diary_5_grade', JSON.stringify(subjects));
}

// Определение цвета оценки
function getGradeClass(grade) {
    if (grade >= 8) return 'grade-high';
    if (grade >= 6) return 'grade-good';
    if (grade >= 4) return 'grade-mid';
    return 'grade-low';
}

// Подсчет среднего балла
function calculateAverage(grades) {
    if (grades.length === 0) return 'Нет оценок';
    const sum = grades.reduce((acc, val) => acc + val, 0);
    return 'Средний: ' + (sum / grades.length).toFixed(2);
}

// Отрисовка всех предметов на экране
function render() {
    subjectsListEl.innerHTML = '';

    subjects.forEach(subject => {
        const card = document.createElement('div');
        card.className = 'subject-card';

        // Верхняя часть: название, средний балл и кнопка удаления
        const header = document.createElement('div');
        header.className = 'subject-header';

        const titleInput = document.createElement('input');
        titleInput.type = 'text';
        titleInput.className = 'subject-title';
        titleInput.value = subject.name;
        titleInput.title = 'Нажми, чтобы переименовать';
        
        // Сохранение нового названия при изменении
        titleInput.addEventListener('change', (e) => {
            const newName = e.target.value.trim();
            if (newName) {
                subject.name = newName;
                saveData();
            } else {
                e.target.value = subject.name;
            }
        });

        const avgBadge = document.createElement('span');
        avgBadge.className = 'average-badge';
        avgBadge.textContent = calculateAverage(subject.grades);

        const delBtn = document.createElement('button');
        delBtn.className = 'delete-subject-btn';
        delBtn.textContent = '✕';
        delBtn.title = 'Удалить предмет';
        delBtn.onclick = () => {
            if (confirm(`Удалить предмет "${subject.name}"?`)) {
                subjects = subjects.filter(s => s.id !== subject.id);
                saveData();
                render();
            }
        };

        header.appendChild(titleInput);
        header.appendChild(avgBadge);
        header.appendChild(delBtn);

        // Блок с выставленными оценками
        const gradesContainer = document.createElement('div');
        gradesContainer.className = 'grades-container';

        if (subject.grades.length === 0) {
            gradesContainer.innerHTML = '<span style="color:#94a3b8; font-size:14px;">Оценок пока нет</span>';
        } else {
            subject.grades.forEach((grade, index) => {
                const badge = document.createElement('div');
                badge.className = `grade-badge ${getGradeClass(grade)}`;
                badge.textContent = grade;
                badge.title = 'Нажми, чтобы изменить или удалить оценку';

                // Изменение или удаление конкретной оценки при клике
                badge.onclick = () => {
                    const action = prompt(
                        `Введи новую оценку (от 1 до 10) для замены "${grade}"\nИли оставь поле пустым и нажми ОК, чтобы удалить её:`,
                        grade
                    );
                    
                    if (action === null) return; // Нажали "Отмена"
                    
                    if (action.trim() === '') {
                        subject.grades.splice(index, 1); // Удаляем оценку
                    } else {
                        const num = parseInt(action);
                        if (!isNaN(num) && num >= 1 && num <= 10) {
                            subject.grades[index] = num; // Меняем оценку
                        } else {
                            alert('Пожалуйста, введи число от 1 до 10.');
                            return;
                        }
                    }
                    saveData();
                    render();
                };

                gradesContainer.appendChild(badge);
            });
        }

        // Панель кнопок для быстрого добавления оценок (1 - 10)
        const addPanel = document.createElement('div');
        addPanel.className = 'add-grade-panel';

        for (let i = 1; i <= 10; i++) {
            const btn = document.createElement('button');
            btn.className = 'add-grade-btn';
            btn.textContent = i;
            btn.onclick = () => {
                subject.grades.push(i);
                saveData();
                render();
            };
            addPanel.appendChild(btn);
        }

        card.appendChild(header);
        card.appendChild(gradesContainer);
        card.appendChild(addPanel);
        subjectsListEl.appendChild(card);
    });
}

// Добавление нового предмета
function addSubject() {
    const name = newSubjectInput.value.trim();
    if (!name) return;

    subjects.push({
        id: Date.now(),
        name: name,
        grades: []
    });

    newSubjectInput.value = '';
    saveData();
    render();
}

addSubjectBtn.addEventListener('click', addSubject);
newSubjectInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addSubject();
});

// Первый запуск
render();
