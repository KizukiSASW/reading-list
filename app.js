// Ключи для хранения данных
const BOOKS_KEY = "reading_list_books";//Массив книг
const FILTER_KEY = "reading_list_filter";//Выбранный фильтр
const DRAFT_KEY = "reading_list_draft";//Незавершённое название книги

// Получение элементов страницы
const form = document.getElementById("book-form");
const input = document.getElementById("book-input");
const bookList = document.getElementById("book-list");
const emptyMessage = document.getElementById("empty-message");
const warning = document.getElementById("warning");
const inputError = document.getElementById("input-error");
const statistics = document.getElementById("statistics");
const filterButtons = document.querySelectorAll(".filter");

// Массив книг и текущий фильтр
let books = [];
let currentFilter = "all";


// 1. Вывод предупреждений

function showWarning(message) {
    warning.hidden = false;
    warning.textContent = message;
}


// 2. Проверка корректности сохранённых данных

function isValidBooks(data) {
    if (!Array.isArray(data)) {
        return false;
    }

    const valid = data.every(book =>
        book !== null &&
        typeof book === "object" &&
        typeof book.id === "string" &&
        book.id.trim().length > 0 &&
        typeof book.title === "string" &&
        book.title.trim().length > 0 &&
        ["unread", "read"].includes(book.status)
    );

    if (!valid) {
        return false;
    }

    // Проверка уникальности идентификаторов
    const ids = data.map(book => book.id);

    return new Set(ids).size === ids.length;
}


// 3. Загрузка списка из localStorage

function loadBooks() {
    try {
        const savedBooks = localStorage.getItem(BOOKS_KEY);

        if (savedBooks === null) {
            books = [];
            return;
        }

        const parsedBooks = JSON.parse(savedBooks);

        if (!isValidBooks(parsedBooks)) {
            throw new Error("Некорректная структура данных");
        }

        books = parsedBooks;

    } catch (error) {
        books = [];

        showWarning(
            "Не удалось загрузить список книг. " +
            "Данные повреждены или хранилище недоступно. " +
            "Открыт пустой список."
        );

        console.error(error);
    }
}


// 4. Сохранение списка в localStorage

function saveBooks() {
    try {
        localStorage.setItem(
            BOOKS_KEY,
            JSON.stringify(books)
        );

    } catch (error) {
        showWarning(
            "Не удалось сохранить список. " +
            "Данные доступны только в памяти приложения."
        );

        console.error(error);
    }
}


// 5. Загрузка сохранённого фильтра

function loadFilter() {
    try {
        const savedFilter = localStorage.getItem(FILTER_KEY);

        if (["all", "unread", "read"].includes(savedFilter)) {
            currentFilter = savedFilter;
        } else {
            currentFilter = "all";
        }

    } catch (error) {
        currentFilter = "all";

        showWarning("Не удалось восстановить фильтр.");

        console.error(error);
    }
}


// 6. Сохранение фильтра

function saveFilter() {
    try {
        localStorage.setItem(FILTER_KEY, currentFilter);

    } catch (error) {
        showWarning(
            "Не удалось сохранить выбранный фильтр."
        );

        console.error(error);
    }
}


// 7. Восстановление черновика

function loadDraft() {
    try {
        const draft = sessionStorage.getItem(DRAFT_KEY);

        input.value = draft === null ? "" : draft;

    } catch (error) {
        showWarning("Не удалось восстановить черновик.");

        console.error(error);
    }
}


// 8. Сохранение черновика при вводе

input.addEventListener("input", function () {
    inputError.textContent = "";

    try {
        sessionStorage.setItem(DRAFT_KEY, input.value);

    } catch (error) {
        showWarning("Не удалось сохранить черновик.");

        console.error(error);
    }
});


// 9. Удаление черновика

function clearDraft() {
    input.value = "";

    try {
        sessionStorage.removeItem(DRAFT_KEY);

    } catch (error) {
        showWarning("Не удалось удалить черновик.");

        console.error(error);
    }
}


// 10. Добавление новой книги

form.addEventListener("submit", function (event) {
    event.preventDefault();

    // Удаление пробелов по краям
    const title = input.value.trim();

    // Проверка пустого ввода
    if (title === "") {
        inputError.textContent = "Введите название книги.";
        input.focus();
        return;
    }

    // Создание объекта книги
    const newBook = {
        id: crypto.randomUUID(),//создание уникального индификатора
        title: title,
        status: "unread"
    };

    // Добавление объекта в массив
    books.push(newBook);

    saveBooks();
    clearDraft();

    inputError.textContent = "";

    renderBooks();
    input.focus();
});


// 11. Изменение статуса книги

function toggleStatus(id) {
    const book = books.find(book => book.id === id);

    if (!book) {
        return;
    }

    book.status = book.status === "read"
        ? "unread"
        : "read";

    saveBooks();
    renderBooks();
}


// 12. Удаление книги

function deleteBook(id) {
    books = books.filter(book => book.id !== id);

    saveBooks();
    renderBooks();
}


// 13. Обработка кнопок фильтрации

filterButtons.forEach(button => {
    button.addEventListener("click", function () {
        currentFilter = button.dataset.filter;

        saveFilter();
        renderBooks();
    });
});


// 14. Получение отфильтрованного списка

function getFilteredBooks() {//выборка
    if (currentFilter === "all") {
        return books;
    }

    return books.filter(book =>
        book.status === currentFilter
    );
}


// 15. Выделение активного фильтра

function updateFilters() {
    filterButtons.forEach(button => {
        const isActive =
            button.dataset.filter === currentFilter;

        button.classList.toggle("active", isActive);

        button.setAttribute(
            "aria-pressed",
            String(isActive)
        );
    });
}


// 16. Создание элемента списка

function createBookElement(book) {
    const li = document.createElement("li");

    li.classList.add("book-item");

    if (book.status === "read") {
        li.classList.add("completed");
    }

    // Кнопка изменения статуса
    const statusButton = document.createElement("button");

    statusButton.type = "button";
    statusButton.className = "status-button";

    statusButton.textContent =
        book.status === "read" ? "✓" : "○";

    statusButton.setAttribute(
        "aria-label",
        "Изменить статус книги"
    );

    statusButton.addEventListener("click", function () {
        toggleStatus(book.id);
    });

    // Информация о книге
    const bookInfo = document.createElement("div");
    bookInfo.className = "book-info";

    const title = document.createElement("span");
    title.className = "book-title";

    // Безопасный вывод пользовательского текста
    title.textContent = book.title;

    const status = document.createElement("span");
    status.className = "book-status";

    status.textContent =
        book.status === "read"
            ? "Прочитано"
            : "К прочтению";

    bookInfo.append(title, status);

    // Кнопка удаления
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Удалить";

    deleteButton.addEventListener("click", function () {
        deleteBook(book.id);
    });

    li.append(statusButton, bookInfo, deleteButton);

    return li;
}


// 17. Обновление статистики

function updateStatistics() {
    const readCount = books.filter(
        book => book.status === "read"
    ).length;

    const unreadCount = books.length - readCount;

    statistics.textContent =
        `Всего книг: ${books.length} · ` +
        `Прочитано: ${readCount} · ` +
        `К прочтению: ${unreadCount}`;
}


// 18. Отображение списка книг

function renderBooks() {
    // Очистка предыдущего отображения
    bookList.replaceChildren();

    const filteredBooks = getFilteredBooks();

    // Создание элементов по данным массива
    filteredBooks.forEach(book => {
        const element = createBookElement(book);

        bookList.appendChild(element);
    });

    // Сообщение при отсутствии книг
    emptyMessage.hidden = filteredBooks.length !== 0;

    updateFilters();
    updateStatistics();
}


// 19. Запуск приложения

loadBooks();
loadFilter();
loadDraft();
renderBooks();