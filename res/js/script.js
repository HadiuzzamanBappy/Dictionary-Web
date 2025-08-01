document.addEventListener('DOMContentLoaded', () => {
    // ----------------- DOM ELEMENT SELECTIONS -----------------
    const themeToggler = document.getElementById('theme-toggler');
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const speechBtn = document.getElementById('speech-btn');
    const resultsContainer = document.getElementById('results-container');
    const wordOfTheDayContainer = document.getElementById('word-of-the-day-content');
    const refreshWordBtn = document.getElementById('refresh-word-btn');
    const historyBtn = document.getElementById('history-btn');
    const bookmarksBtn = document.getElementById('bookmarks-btn');
    const historyModal = document.getElementById('history-modal');
    const bookmarksModal = document.getElementById('bookmarks-modal');
    const historyList = document.getElementById('history-list');
    const bookmarksList = document.getElementById('bookmarks-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const clearBookmarksBtn = document.getElementById('clear-bookmarks-btn');

    // ----------------- API & STATE VARIABLES -----------------
    const DICTIONARY_API_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
    const RANDOM_WORD_API_URL = 'https://random-word-api.herokuapp.com/word?number=1';

    let searchHistory = JSON.parse(localStorage.getItem('dictionaryHistory')) || [];
    let bookmarkedWords = JSON.parse(localStorage.getItem('dictionaryBookmarks')) || [];

    // ----------------- SPEECH RECOGNITION SETUP -----------------
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;
    } else {
        speechBtn.style.display = 'none'; // Hide button if API not supported
    }

    // ----------------- API & RENDERING FUNCTIONS -----------------
    const fetchWordData = async (word) => {
        resultsContainer.innerHTML = `<div class="card"><p>Loading...</p></div>`;
        try {
            const response = await fetch(`${DICTIONARY_API_URL}${word}`);
            if (!response.ok) {
                throw new Error('Word not found. Please try another word.');
            }
            const data = await response.json();
            renderResults(data);
            addToHistory(word);
        } catch (error) {
            resultsContainer.innerHTML = `<div class="card error"><p>${error.message}</p></div>`;
        }
    };

    const renderResults = (data) => {
        resultsContainer.innerHTML = ''; // Clear previous results
        const entry = data[0];
        const isBookmarked = bookmarkedWords.includes(entry.word);
        const audioSrc = entry.phonetics.find(p => p.audio)?.audio;

        const resultCard = document.createElement('div');
        resultCard.className = 'card result-card';

        resultCard.innerHTML = `
            <div class="card-header">
                <div>
                    <h3>${entry.word}</h3>
                    <span class="phonetic">${entry.phonetic || ''}</span>
                </div>
                <div class="controls">
                    ${audioSrc ? `<button class="control-btn audio-btn" data-audio="${audioSrc}"><i class="bi bi-volume-up-fill"></i></button>` : ''}
                    <button class="control-btn bookmark-btn" data-word="${entry.word}">
                        <i class="bi ${isBookmarked ? 'bi-bookmark-star-fill' : 'bi-bookmark-star'}"></i>
                    </button>
                </div>
            </div>
            <div class="card-content">
                ${entry.origin ? `<p class="origin"><strong>Origin:</strong> ${entry.origin}</p>` : ''}
                ${entry.meanings.map(meaning => `
                    <div class="part-of-speech">
                        <h4>${meaning.partOfSpeech}</h4>
                        ${meaning.definitions.map((def, index) => `
                            <div class="definition-item">
                                <p><strong>${index + 1}.</strong> ${def.definition}</p>
                                ${def.example ? `<p class="example"><em>"${def.example}"</em></p>` : ''}
                            </div>
                        `).join('')}
                        ${meaning.synonyms && meaning.synonyms.length > 0 ? `<p><strong>Synonyms:</strong> ${meaning.synonyms.join(', ')}</p>` : ''}
                        ${meaning.antonyms && meaning.antonyms.length > 0 ? `<p><strong>Antonyms:</strong> ${meaning.antonyms.join(', ')}</p>` : ''}
                    </div>
                `).join('')}
            </div>
        `;
        resultsContainer.appendChild(resultCard);
    };

    const fetchAndDisplayWordOfTheDay = async () => {
        wordOfTheDayContainer.innerHTML = '<p>Fetching a new word...</p>';
        try {
            const randomWordRes = await fetch(RANDOM_WORD_API_URL);
            const [word] = await randomWordRes.json();
            const wordDataRes = await fetch(`${DICTIONARY_API_URL}${word}`);
            if (!wordDataRes.ok) throw new Error();
            const [wordData] = await wordDataRes.json();
            
            wordOfTheDayContainer.innerHTML = `
                <h4>${wordData.word}</h4>
                <p>${wordData.meanings[0].definitions[0].definition}</p>
            `;
        } catch (error) {
            wordOfTheDayContainer.innerHTML = '<p>Could not fetch a word. Please try refreshing.</p>';
        }
    };
    
    // ----------------- HELPER FUNCTIONS (HISTORY, BOOKMARKS, THEME) -----------------
    const updateLocalStorage = (key, value) => localStorage.setItem(key, JSON.stringify(value));

    const addToHistory = (word) => {
        if (!searchHistory.includes(word)) {
            searchHistory.unshift(word);
            searchHistory = searchHistory.slice(0, 20); // Keep last 20 searches
            updateLocalStorage('dictionaryHistory', searchHistory);
            renderHistoryList();
        }
    };

    const toggleBookmark = (word) => {
        const wordIndex = bookmarkedWords.indexOf(word);
        if (wordIndex > -1) {
            bookmarkedWords.splice(wordIndex, 1);
        } else {
            bookmarkedWords.unshift(word);
        }
        updateLocalStorage('dictionaryBookmarks', bookmarkedWords);
        renderBookmarksList();
    };

    const toggleTheme = () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('dictionaryTheme', newTheme);
        themeToggler.innerHTML = `<i class="bi ${newTheme === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill'}"></i>`;
    };

    const applyInitialTheme = () => {
        const savedTheme = localStorage.getItem('dictionaryTheme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        themeToggler.innerHTML = `<i class="bi ${savedTheme === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill'}"></i>`;
    };

    // ----------------- MODAL & LIST RENDERING FUNCTIONS -----------------
    const openModal = (modal) => modal.style.display = 'block';
    const closeModal = (modal) => modal.style.display = 'none';

    const renderHistoryList = () => {
        historyList.innerHTML = searchHistory.length ? '' : '<li>No history yet.</li>';
        searchHistory.forEach(word => {
            const item = document.createElement('li');
            item.textContent = word;
            item.dataset.word = word;
            historyList.appendChild(item);
        });
    };

    const renderBookmarksList = () => {
        bookmarksList.innerHTML = bookmarkedWords.length ? '' : '<li>No bookmarks yet.</li>';
        bookmarkedWords.forEach(word => {
            const item = document.createElement('li');
            item.textContent = word;
            item.dataset.word = word;
            bookmarksList.appendChild(item);
        });
    };
    
    // ----------------- EVENT LISTENERS -----------------
    searchBtn.addEventListener('click', () => {
        const word = searchInput.value.trim();
        if (word) fetchWordData(word);
    });

    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') searchBtn.click();
    });

    if (recognition) {
        speechBtn.addEventListener('click', () => {
            recognition.start();
            speechBtn.classList.add('listening');
        });
        recognition.onresult = (event) => searchInput.value = event.results[0][0].transcript;
        recognition.onend = () => {
            speechBtn.classList.remove('listening');
            searchBtn.click();
        };
    }
    
    themeToggler.addEventListener('click', toggleTheme);
    refreshWordBtn.addEventListener('click', fetchAndDisplayWordOfTheDay);
    
    // Modal Open/Close Listeners
    historyBtn.addEventListener('click', () => openModal(historyModal));
    bookmarksBtn.addEventListener('click', () => openModal(bookmarksModal));
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => closeModal(e.target.closest('.modal')));
    });
    window.addEventListener('click', (e) => {
        if (e.target === historyModal) closeModal(historyModal);
        if (e.target === bookmarksModal) closeModal(bookmarksModal);
    });

    // Event Delegation for dynamic content
    resultsContainer.addEventListener('click', (e) => {
        const audioBtn = e.target.closest('.audio-btn');
        const bookmarkBtn = e.target.closest('.bookmark-btn');

        if (audioBtn) {
            const audio = new Audio(audioBtn.dataset.audio);
            audio.play().catch(err => alert("Could not play audio."));
        }
        if (bookmarkBtn) {
            const word = bookmarkBtn.dataset.word;
            toggleBookmark(word);
            // Update icon immediately
            const icon = bookmarkBtn.querySelector('i');
            icon.className = bookmarkedWords.includes(word) ? 'bi bi-bookmark-star-fill' : 'bi bi-bookmark-star';
        }
    });

    historyList.addEventListener('click', (e) => {
        if (e.target.tagName === 'LI' && e.target.dataset.word) {
            searchInput.value = e.target.dataset.word;
            fetchWordData(e.target.dataset.word);
            closeModal(historyModal);
        }
    });

    bookmarksList.addEventListener('click', (e) => {
        if (e.target.tagName === 'LI' && e.target.dataset.word) {
            searchInput.value = e.target.dataset.word;
            fetchWordData(e.target.dataset.word);
            closeModal(bookmarksModal);
        }
    });
    
    clearHistoryBtn.addEventListener('click', () => {
        searchHistory = [];
        updateLocalStorage('dictionaryHistory', searchHistory);
        renderHistoryList();
    });

    clearBookmarksBtn.addEventListener('click', () => {
        bookmarkedWords = [];
        updateLocalStorage('dictionaryBookmarks', bookmarkedWords);
        renderBookmarksList();
        resultsContainer.innerHTML = ''; // Clear results to remove outdated bookmark icons
    });

    // ----------------- INITIALIZATION -----------------
    applyInitialTheme();
    fetchAndDisplayWordOfTheDay();
    renderHistoryList();
    renderBookmarksList();
});