// Éléments du modal
const modalOverlay = document.getElementById('uploadModal');
const openModalBtn = document.querySelector('.open-modal-btn');
const closeModalBtn = document.querySelector('.modal-close');

// Gestionnaires d'événements pour le modal
function openModal() {
    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modalOverlay.classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Événements du modal
openModalBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
        closeModal();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
        closeModal();
    }
});

// Éléments du DOM
const imageInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');
const startOCRButton = document.getElementById('startOCR');
const progressBar = document.getElementById('progress');
const statusText = document.getElementById('status');
const resultText = document.getElementById('result');
const copyTextButton = document.getElementById('copyText');
const saveTextButton = document.getElementById('saveText');
const dropZone = document.getElementById('dropZone');
const langSelect = document.getElementById('langSelect');
const qualitySelect = document.getElementById('qualitySelect');
const historyList = document.getElementById('historyList');

// Éléments de visualisation avancée
const textPreview = document.getElementById('textPreview');
const fontSizeInput = document.getElementById('fontSize');
const fontSizeValue = document.getElementById('fontSizeValue');
const confidenceThreshold = document.getElementById('confidenceThreshold');
const formatButtons = document.querySelectorAll('.format-button');

// Nouveaux éléments DOM pour les fonctionnalités avancées
const toggleStatistics = document.getElementById('toggleStatistics');
const toggleSearch = document.getElementById('toggleSearch');
const toggleChart = document.getElementById('toggleChart');
const spellCheck = document.getElementById('spellCheck');
const searchPanel = document.querySelector('.search-panel');
const searchInput = document.getElementById('searchInput');
const prevMatch = document.getElementById('prevMatch');
const nextMatch = document.getElementById('nextMatch');
const matchCount = document.getElementById('matchCount');
const statisticsPanel = document.querySelector('.statistics-panel');
const confidenceChart = document.getElementById('confidenceChart');
const exportStats = document.getElementById('exportStats');
const exportConfidence = document.getElementById('exportConfidence');

// Éléments du DOM pour l'amélioration d'image
const enhanceImageButton = document.getElementById('enhanceImage');
const restoreImageButton = document.getElementById('restoreImage');
const showComparisonButton = document.getElementById('showComparison');
const enhancementProgress = document.getElementById('enhancementProgress');
const enhancementStatus = document.getElementById('enhancementStatus');
const imageComparison = document.getElementById('imageComparison');
const originalImage = document.getElementById('originalImage');
const enhancedImage = document.getElementById('enhancedImage');
const closeComparisonButton = document.querySelector('.close-comparison');
const enhancementProgressContainer = document.querySelector('.enhancement-progress');

// Éléments de prévisualisation
const previewContainer = document.querySelector('.preview-container');
const rotateLeftBtn = document.getElementById('rotateLeft');
const rotateRightBtn = document.getElementById('rotateRight');
const zoomInBtn = document.getElementById('zoomIn');
const zoomOutBtn = document.getElementById('zoomOut');
const fullscreenBtn = document.getElementById('fullscreen');

// Variables pour le zoom et la rotation
let currentZoom = 1;
let currentRotation = 0;
const ZOOM_STEP = 0.2;
const ROTATION_STEP = 90;

// Création du worker Tesseract
let worker = null;

// Variable pour stocker l'image améliorée et l'image originale
let enhancedImageData = null;
let originalImageData = null;

// Gestion de l'historique
const history = {
    items: [],
    maxItems: 10,
    
    add(imageData, text) {
        try {
            // Vérifier si le stockage local est disponible
            if (!this.isStorageAvailable()) {
                console.warn('Le stockage local n\'est pas disponible');
                return;
            }

            this.items.unshift({
                id: Date.now(),
                date: new Date(),
                text,
                thumbnail: imageData,
                timestamp: Date.now()
            });
            
            if (this.items.length > this.maxItems) {
                this.items.pop();
            }
            
            this.save();
            this.updateUI();
            console.log('Élément ajouté à l\'historique avec succès');
        } catch (error) {
            console.error('Erreur lors de l\'ajout à l\'historique:', error);
        }
    },

    isStorageAvailable() {
        try {
            const storage = window.localStorage;
            const x = '__storage_test__';
            storage.setItem(x, x);
            storage.removeItem(x);
            return true;
        } catch(e) {
            return false;
        }
    },
    
    save() {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible de sauvegarder l\'historique: stockage local non disponible');
                return;
            }

            // Convertir les dates en chaînes de caractères
            const itemsToSave = this.items.map(item => ({
                ...item,
                date: item.date.toISOString(),
                timestamp: item.timestamp
            }));

            localStorage.setItem('ocrHistory', JSON.stringify(itemsToSave));
            console.log('Historique sauvegardé avec succès, nombre d\'éléments:', this.items.length);
        } catch (error) {
            console.error('Erreur lors de la sauvegarde de l\'historique:', error);
        }
    },
    
    load() {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible de charger l\'historique: stockage local non disponible');
                return;
            }

            const saved = localStorage.getItem('ocrHistory');
            if (saved) {
                const parsedItems = JSON.parse(saved);
                // Convertir les chaînes de dates en objets Date
                this.items = parsedItems.map(item => ({
                    ...item,
                    date: new Date(item.date)
                }));
                console.log('Historique chargé avec succès, nombre d\'éléments:', this.items.length);
                this.updateUI();
            }
        } catch (error) {
            console.error('Erreur lors du chargement de l\'historique:', error);
            this.items = [];
        }
    },

    delete(id) {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible de supprimer l\'élément: stockage local non disponible');
                return;
            }

            console.log('Suppression de l\'élément avec l\'ID:', id);
            this.items = this.items.filter(item => item.id !== id);
            
            // Si l'élément supprimé était actif, réinitialiser l'affichage
            if (resultText.value === this.items.find(item => item.id === id)?.text) {
                resultText.value = '';
                imagePreview.style.display = 'none';
            }
            
            this.save();
            this.updateUI();
            showNotification('Élément supprimé de l\'historique', 'success');
        } catch (error) {
            console.error('Erreur lors de la suppression:', error);
            showNotification('Erreur lors de la suppression', 'error');
        }
    },
    
    updateUI() {
        const historyList = document.getElementById('historyList');
        if (!historyList) {
            console.log('Liste d\'historique non trouvée');
            return;
        }

        console.log('Mise à jour de l\'UI, nombre d\'éléments:', this.items.length);
        historyList.innerHTML = '';
        
        this.items.forEach(item => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            historyItem.dataset.id = item.id;
            
            // Vérifier si l'élément est actuellement affiché
            const isActive = resultText.value === item.text;
            
            historyItem.innerHTML = `
                <div class="history-content ${isActive ? 'active' : ''}">
                    <img src="${item.thumbnail}" class="history-thumbnail" alt="Miniature">
                    <div class="history-info">
                        <div class="history-date">${new Date(item.date).toLocaleString()}</div>
                        <div class="history-preview">${item.text.substring(0, 50)}...</div>
                    </div>
                </div>
                <button class="delete-history-btn" title="Supprimer cet élément" data-id="${item.id}">
                    <i class="fas fa-trash"></i>
                </button>
            `;

            // Gérer le clic sur le contenu de l'historique
            const contentArea = historyItem.querySelector('.history-content');
            contentArea.addEventListener('click', () => {
                console.log('Chargement de l\'élément d\'historique');
                // Retirer la classe active de tous les éléments
                document.querySelectorAll('.history-content').forEach(el => el.classList.remove('active'));
                // Ajouter la classe active à l'élément cliqué
                contentArea.classList.add('active');
                
                imagePreview.src = item.thumbnail;
                imagePreview.style.display = 'block';
                resultText.value = item.text;
                updateTextPreview();
                closeModal();
            });

            // Gérer le clic sur le bouton de suppression
            const deleteBtn = historyItem.querySelector('.delete-history-btn');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = parseInt(e.currentTarget.dataset.id);
                console.log('Tentative de suppression de l\'élément avec l\'ID:', itemId);
                showConfirmDialog('Voulez-vous supprimer cet élément de l\'historique ?', () => {
                    this.delete(itemId);
                });
            });

            historyList.appendChild(historyItem);
        });
    }
};

// Configuration des paramètres
const settings = {
    theme: localStorage.getItem('theme') || 'auto',
    language: localStorage.getItem('language') || 'fra', 
    quality: localStorage.getItem('quality') || 'standard',

    save() {
        console.log('Sauvegarde des paramètres...');
        console.log('Thème à sauvegarder:', this.theme);
        localStorage.setItem('theme', this.theme);
        localStorage.setItem('language', this.language);
        localStorage.setItem('quality', this.quality);
        console.log('Paramètres sauvegardés avec succès');
    },

    async load() {
        console.log('Chargement des paramètres...');
        console.log('Thème actuel:', this.theme);
        
        // Charger et appliquer le thème
        this.applyTheme();
        
        // Charger la langue
        document.getElementById('langSelect').value = this.language;
        if (worker) {
            try {
                await worker.loadLanguage(this.language);
                await worker.initialize(this.language);
                showNotification('Langue changée avec succès');
            } catch (err) {
                showNotification('Erreur lors du changement de langue', 'error');
            }
        }
        
        // Charger la qualité
        document.getElementById('qualitySelect').value = this.quality;
    },

    applyTheme() {
        try {
            console.log('=== Début application du thème ===');
            console.log('Thème actuel:', this.theme);
            
            const theme = this.theme;
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            console.log('Préférence système dark mode:', prefersDark);
            
            // Déterminer le thème à appliquer
            let appliedTheme;
            if (theme === 'auto') {
                appliedTheme = prefersDark ? 'dark' : 'light';
                console.log('Mode auto - thème choisi:', appliedTheme);
            } else {
                appliedTheme = theme;
                console.log('Mode manuel - thème choisi:', appliedTheme);
            }

            // Supprimer toutes les classes de thème existantes
            console.log('Suppression des anciennes classes de thème');
            document.body.classList.remove('light-theme', 'dark-theme');
            
            // Appliquer le nouveau thème
            console.log('Application du nouveau thème:', appliedTheme);
            document.documentElement.setAttribute('data-theme', appliedTheme);
            document.body.classList.add(`${appliedTheme}-theme`);
            
            // Mettre à jour l'icône du thème
            const themeIcon = document.querySelector('.theme-icon');
            if (themeIcon) {
                console.log('Mise à jour de l\'icône du thème');
                themeIcon.className = `fas theme-icon ${appliedTheme === 'dark' ? 'fa-moon' : 'fa-sun'}`;
            } else {
                console.warn('Icône du thème non trouvée');
            }

            // Forcer le rafraîchissement des styles
            console.log('Forçage du rafraîchissement des styles');
            document.body.style.display = 'none';
            document.body.offsetHeight; // Force reflow
            document.body.style.display = '';
            
            console.log('Thème appliqué avec succès:', appliedTheme);
            console.log('=== Fin application du thème ===');
        } catch (error) {
            console.error('Erreur lors de l\'application du thème:', error);
        }
    }
};
function changeTheme(value) {
    console.log("Thème sélectionné :", value);
    // Ici, tu peux ajouter du code pour appliquer le thème
    // document.body.setAttribute("data-theme", value);
}

// Gestionnaire pour le changement de thème
document.querySelector('#themeSelect').addEventListener('change', (e) => {
    console.log('Changement de thème détecté:', e.target.value);
    
    // try {
    //     console.log('=== Début du changement de thème ===');
    //     console.log('Valeur sélectionnée:', e.target.value);
    //     console.log('Thème actuel avant changement:', settings.theme);
        
    //     settings.theme = e.target.value;
    //     console.log('Nouveau thème défini:', settings.theme);
        
    //     settings.save();
    //     console.log('Paramètres sauvegardés');
        
    //     settings.applyTheme();
    //     console.log('Thème appliqué');
        
    //     showNotification('Thème appliqué');
    //     console.log('=== Fin du changement de thème ===');
    // } catch (error) {
    //     console.error('Erreur lors du changement de thème:', error);
    //     showNotification('Erreur lors du changement de thème', 'error');
    // }
});

// Écouteur pour les changements de préférence système
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    console.log('Changement de préférence système détecté:', e.matches);
    if (settings.theme === 'auto') {
        console.log('Mode auto activé, application du nouveau thème');
        settings.applyTheme();
    }
});



// État de la visualisation
const viewState = {
    mode: 'paragraph',
    fontSize: 16,
    confidenceThreshold: 50,
    currentText: '',
    words: [], // Stocke les mots avec leur niveau de confiance
};

// État de la recherche
const searchState = {
    matches: [],
    currentMatch: -1
};

// Fonction pour afficher les notifications
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 500);
    }, 3000);
}

// Fonction d'initialisation principale
async function init() {
    try {
        console.log('Démarrage de l\'initialisation...');
        
        // Vérifier que Tesseract est disponible
        if (typeof Tesseract === 'undefined') {
            throw new Error('Tesseract.js n\'est pas chargé. Veuillez vérifier votre connexion internet.');
        }
        
        // Initialiser le worker Tesseract
        worker = await Tesseract.createWorker();
        console.log('Worker créé');
        
        // Configuration du logger après la création
        worker.logger = m => {
            console.log('Progress:', m);
            updateStatus(m.status);
            if (m.status === 'recognizing text') {
                updateProgress(m.progress * 100);
            }
        };
        
        // Charger la langue
        await worker.loadLanguage(settings.language);
        console.log('Langue chargée:', settings.language);
        
        // Initialiser le worker
        await worker.initialize(settings.language);
        console.log('Worker initialisé');
        
        updateStatus('Prêt à analyser');
        startOCRButton.disabled = false;
        showNotification('OCR initialisé avec succès');
        
        // Charger les paramètres sauvegardés
        settings.load();
        
        // Charger l'historique et les favoris
        history.load();
        updateFavoritesUI();
        
        // Initialiser les fonctionnalités avancées
        initializeSearch();
        initializeSpellCheck();
        initializeAutoComplete();
        
    } catch (err) {
        console.error('Erreur d\'initialisation:', err);
        updateStatus('Erreur d\'initialisation');
        showNotification('Erreur d\'initialisation de l\'OCR: ' + err.message, 'error');
    }
}

// Attendre que le DOM soit chargé
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM chargé, démarrage de l\'initialisation...');
    init();
});

// Fonction pour mettre à jour la barre de progression
function updateProgress(progress) {
    progressBar.style.width = `${progress}%`;
}

// Fonction pour mettre à jour le statut
function updateStatus(message) {
    statusText.textContent = message;
    console.log('Status:', message);
}

// Fonction pour mettre à jour les statistiques
function updateStatistics(words) {
    const stats = {
        totalWords: words.length,
        highConfidence: words.filter(w => w.confidence >= 0.8).length,
        mediumConfidence: words.filter(w => w.confidence >= 0.5 && w.confidence < 0.8).length,
        lowConfidence: words.filter(w => w.confidence < 0.5).length,
        averageConfidence: words.reduce((acc, w) => acc + w.confidence, 0) / words.length
    };

    const statsHtml = `
        <div class="stat-item total">
            <i class="fas fa-font stat-icon"></i>
            <div class="stat-value">${stats.totalWords}</div>
            <div class="stat-label">Total des mots</div>
        </div>
        <div class="stat-item high">
            <i class="fas fa-check-circle stat-icon"></i>
            <div class="stat-value">${stats.highConfidence}</div>
            <div class="stat-label">Confiance élevée (≥80%)</div>
        </div>
        <div class="stat-item medium">
            <i class="fas fa-exclamation-circle stat-icon"></i>
            <div class="stat-value">${stats.mediumConfidence}</div>
            <div class="stat-label">Confiance moyenne (50-80%)</div>
        </div>
        <div class="stat-item low">
            <i class="fas fa-times-circle stat-icon"></i>
            <div class="stat-value">${stats.lowConfidence}</div>
            <div class="stat-label">Confiance faible (<50%)</div>
        </div>
        <div class="stat-item average">
            <i class="fas fa-chart-line stat-icon"></i>
            <div class="stat-value">${Math.round(stats.averageConfidence * 100)}%</div>
            <div class="stat-label">Confiance moyenne globale</div>
        </div>
    `;

    const statsPanel = document.querySelector('.statistics-panel');
    if (statsPanel) {
        statsPanel.innerHTML = statsHtml;
    }

    return stats;
}

// Fonction pour exporter les statistiques
function exportStatistics(stats) {
    const content = `
Statistiques OCR
===============
Total des mots: ${stats.totalWords}
Confiance élevée (≥80%): ${stats.highConfidence}
Confiance moyenne (50-80%): ${stats.mediumConfidence}
Confiance faible (<50%): ${stats.lowConfidence}
Confiance moyenne globale: ${Math.round(stats.averageConfidence * 100)}%
    `;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OCR_Statistiques_${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
}

// Fonction pour appliquer les styles de confiance aux mots
function applyConfidenceStyles(text, confidenceData) {
    const words = text.split(/\s+/);
    const confidenceThreshold = document.getElementById('confidenceThreshold').value / 100;
    
    return words.map((word, index) => {
        const confidence = confidenceData[index] || 0;
        let confidenceClass = 'high';
        
        // Mots avec une confiance très élevée (>90%) en noir
        if (confidence >= 0.9) {
            confidenceClass = 'high';
        }
        // Mots avec une confiance moyenne (entre le seuil et 90%) en orange
        else if (confidence >= confidenceThreshold) {
            confidenceClass = 'medium';
        }
        // Mots avec une faible confiance (< seuil) en rouge
        else {
            confidenceClass = 'low';
        }
        
        return `<span class="word-confidence ${confidenceClass}" data-confidence="${Math.round(confidence * 100)}%">${word}</span>`;
    }).join(' ');
}

// Mise à jour de la fonction updateTextPreview
function updateTextPreview() {
    const text = document.getElementById('result').value;
    const mode = document.querySelector('.format-button.active').dataset.mode;
    const confidenceThreshold = document.getElementById('confidenceThreshold').value / 100;
    
    let previewText = text;
    
    // Si nous avons des données de confiance, appliquer les styles
    if (window.currentConfidenceData) {
        if (mode === 'line') {
            // Pour le mode ligne, on préserve les sauts de ligne
            const lines = text.split('\n');
            previewText = lines.map(line => {
                const words = line.split(/\s+/);
                return words.map((word, index) => {
                    const confidence = window.currentConfidenceData[index] || 0;
                    let confidenceClass = 'high';
                    
                    if (confidence >= 0.9) {
                        confidenceClass = 'high';
                    } else if (confidence >= confidenceThreshold) {
                        confidenceClass = 'medium';
                    } else {
                        confidenceClass = 'low';
                    }
                    
                    return `<span class="word-confidence ${confidenceClass}" data-confidence="${Math.round(confidence * 100)}%">${word}</span>`;
                }).join(' ');
            }).join('\n');
        } else {
            previewText = applyConfidenceStyles(text, window.currentConfidenceData);
        }
    }
    
    const preview = document.getElementById('textPreview');
    preview.innerHTML = previewText;
    preview.className = `text-preview ${mode}-mode`;
}

// Fonction pour mettre à jour l'historique
function updateHistoryUI() {
    const historyList = document.getElementById('historyList');
    if (!historyList) return;

    historyList.innerHTML = '';
    history.items.forEach((item, index) => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <img src="${item.thumbnail}" class="history-thumbnail" alt="Miniature">
            <div class="history-info">
                <div class="history-date">${new Date(item.date).toLocaleString()}</div>
                <div class="history-preview">${item.text.substring(0, 100)}...</div>
            </div>
        `;
        historyItem.addEventListener('click', () => {
            resultText.value = item.text;
            updateTextPreview();
            showNotification('Texte historique chargé');
        });
        historyList.appendChild(historyItem);
    });
}

// Fonction pour améliorer le contraste de l'image
async function enhanceImage(imageData) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = img.width;
            canvas.height = img.height;
            
            // Dessiner l'image originale
            ctx.drawImage(img, 0, 0);
            
            // Obtenir les données de l'image
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            
            // Calculer l'histogramme
            const histogram = new Array(256).fill(0);
            for (let i = 0; i < data.length; i += 4) {
                histogram[data[i]]++;
            }
            
            // Trouver les seuils pour l'étirement du contraste
            let min = 0;
            let max = 255;
            const threshold = 0.01; // 1% des pixels
            
            let sum = 0;
            for (let i = 0; i < 256; i++) {
                sum += histogram[i];
                if (sum > threshold * canvas.width * canvas.height) {
                    min = i;
                    break;
                }
            }
            
            sum = 0;
            for (let i = 255; i >= 0; i--) {
                sum += histogram[i];
                if (sum > threshold * canvas.width * canvas.height) {
                    max = i;
                    break;
                }
            }
            
            // Obtenir l'intensité de l'amélioration
            const intensity = document.getElementById('enhancementIntensity').value / 100;
            
            // Appliquer l'étirement du contraste avec l'intensité
            for (let i = 0; i < data.length; i += 4) {
                // Rouge
                data[i] = ((data[i] - min) * 255) / (max - min) * intensity + data[i] * (1 - intensity);
                // Vert
                data[i + 1] = ((data[i + 1] - min) * 255) / (max - min) * intensity + data[i + 1] * (1 - intensity);
                // Bleu
                data[i + 2] = ((data[i + 2] - min) * 255) / (max - min) * intensity + data[i + 2] * (1 - intensity);
            }
            
            // Appliquer un filtre de netteté avec l'intensité
            const sharpenMatrix = [
                0, -1, 0,
                -1, 5, -1,
                0, -1, 0
            ];
            
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            tempCanvas.width = canvas.width;
            tempCanvas.height = canvas.height;
            tempCtx.putImageData(imageData, 0, 0);
            
            ctx.filter = `contrast(${100 + 50 * intensity}%) brightness(${100 + 10 * intensity}%)`;
            ctx.drawImage(tempCanvas, 0, 0);
            
            // Convertir en noir et blanc avec l'intensité
            const bwData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const bw = bwData.data;
            
            for (let i = 0; i < bw.length; i += 4) {
                const avg = (bw[i] + bw[i + 1] + bw[i + 2]) / 3;
                const threshold = 128;
                const color = avg > threshold ? 255 : 0;
                bw[i] = bw[i + 1] = bw[i + 2] = color * intensity + avg * (1 - intensity);
            }
            
            ctx.putImageData(bwData, 0, 0);
            
            resolve(canvas.toDataURL('image/png'));
        };
        img.src = imageData;
    });
}

// Modifier la fonction processImage pour utiliser l'amélioration
async function processImage(imageData) {
    if (!worker) {
        showNotification('Le système OCR n\'est pas encore initialisé', 'error');
        return;
    }

    startOCRButton.disabled = true;
    resultText.value = '';
    updateStatus('Amélioration de l\'image...');
    updateProgress(0);

    try {
        // Améliorer l'image avant l'OCR
        const enhancedImage = await enhanceImage(imageData.src || imageData);
        updateStatus('Analyse en cours...');
        updateProgress(20);

        const engineMode = {
            'fast': 3,
            'standard': 2,
            'best': 1
        }[settings.quality];

        const result = await worker.recognize(enhancedImage, {
            lang: settings.language,
            tessedit_ocr_engine_mode: engineMode
        });
        
        if (!result || !result.data || !result.data.text) {
            throw new Error('Aucun texte n\'a été détecté dans l\'image');
        }

        // Stocker le texte et les données de confiance
        viewState.currentText = result.data.text;
        viewState.words = result.data.words || [];

        // Mettre à jour l'interface
        resultText.value = result.data.text;
        updateTextPreview();
        
        // Mettre à jour les statistiques
        const stats = updateStatistics(viewState.words);
        
        updateStatus('Terminé !');
        updateProgress(100);
        history.add(imageData.src || imageData, result.data.text);
        updateHistoryUI();
        showNotification('Texte extrait avec succès', 'success');

        // Afficher un résumé des statistiques
        showNotification(`Texte extrait : ${stats.totalWords} mots, ${Math.round(stats.averageConfiance * 100)}% de confiance moyenne`, 'info');

        // Stocker les données de confiance
        window.currentConfidenceData = result.data.words.map(word => word.confidence);
    } catch (error) {
        console.error('Erreur détaillée:', error);
        updateStatus(`Erreur: ${error.message}`);
        showNotification(error.message, 'error');
    } finally {
        startOCRButton.disabled = false;
    }
}

// Fonction pour traiter plusieurs images
async function processBatchImages(files) {
    const results = [];
    showNotification(`Traitement de ${files.length} images...`);
    
    for (let i = 0; i < files.length; i++) {
        updateStatus(`Traitement de l'image ${i + 1}/${files.length}`);
        try {
            const imageData = await readFileAsDataURL(files[i]);
            const result = await processImage(imageData);
            results.push({
                filename: files[i].name,
                text: result
            });
        } catch (error) {
            results.push({
                filename: files[i].name,
                error: error.message
            });
        }
    }
    
    // Créer un fichier texte combiné
    const combinedText = results.map(result => 
        `=== ${result.filename} ===\n${result.text || 'Erreur: ' + result.error}\n\n`
    ).join('\n');
    
    const blob = new Blob([combinedText], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OCR_Resultats_${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    showNotification('Traitement par lots terminé');
}

// Fonction pour lire un fichier comme URL de données
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Gestionnaire pour le changement de langue
langSelect.addEventListener('change', async () => {
    updateStatus('Changement de langue...');
    try {
        await worker.loadLanguage(langSelect.value);
        await worker.initialize(langSelect.value);
        updateStatus('Prêt à analyser');
        showNotification('Langue changée avec succès');
    } catch (error) {
        console.error('Erreur de changement de langue:', error);
        showNotification('Erreur lors du changement de langue', 'error');
    }
});

// Gestionnaire pour le glisser-déposer
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleImageFile(file);
    } else {
        alert('Veuillez déposer une image valide.');
    }
});

// Gestionnaire pour le collage d'images
document.addEventListener('paste', (e) => {
    const items = e.clipboardData.items;
    for (let item of items) {
        if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            handleImageFile(file);
            break;
        }
    }
});

// Gestion des filtres et améliorations
let currentFilters = {
    contrast: 100,
    brightness: 100,
    saturation: 100,
    sharpness: 100
};

const filterPresets = {
    vivid: {
        contrast: 120,
        brightness: 110,
        saturation: 130,
        sharpness: 110
    },
    muted: {
        contrast: 90,
        brightness: 90,
        saturation: 70,
        sharpness: 100
    },
    'high-contrast': {
        contrast: 150,
        brightness: 100,
        saturation: 100,
        sharpness: 120
    }
};

function applyAdvancedFilters() {
    if (!imagePreview.src) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = imagePreview.naturalWidth;
    canvas.height = imagePreview.naturalHeight;
    
    ctx.drawImage(imagePreview, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Appliquer les filtres
    for (let i = 0; i < data.length; i += 4) {
        // Contraste
        data[i] = ((data[i] - 128) * (currentFilters.contrast / 100)) + 128;
        data[i + 1] = ((data[i + 1] - 128) * (currentFilters.contrast / 100)) + 128;
        data[i + 2] = ((data[i + 2] - 128) * (currentFilters.contrast / 100)) + 128;
        
        // Luminosité
        data[i] = Math.min(255, Math.max(0, data[i] * (currentFilters.brightness / 100)));
        data[i + 1] = Math.min(255, Math.max(0, data[i + 1] * (currentFilters.brightness / 100)));
        data[i + 2] = Math.min(255, Math.max(0, data[i + 2] * (currentFilters.brightness / 100)));
        
        // Saturation
        const gray = 0.2989 * data[i] + 0.5870 * data[i + 1] + 0.1140 * data[i + 2];
        data[i] = gray + (data[i] - gray) * (currentFilters.saturation / 100);
        data[i + 1] = gray + (data[i + 1] - gray) * (currentFilters.saturation / 100);
        data[i + 2] = gray + (data[i + 2] - gray) * (currentFilters.saturation / 100);
    }
    
    // Netteté (simplifiée)
    if (currentFilters.sharpness !== 100) {
        const sharpen = (currentFilters.sharpness - 100) / 100;
        ctx.putImageData(imageData, 0, 0);
        ctx.filter = `blur(${Math.abs(sharpen)}px)`;
        ctx.drawImage(canvas, 0, 0);
        ctx.filter = 'none';
        ctx.globalCompositeOperation = sharpen > 0 ? 'overlay' : 'multiply';
        ctx.drawImage(canvas, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
    } else {
        ctx.putImageData(imageData, 0, 0);
    }
    
    imagePreview.src = canvas.toDataURL();
}

function updateFilterControls() {
    Object.keys(currentFilters).forEach(filter => {
        const input = document.getElementById(filter);
        const value = document.getElementById(`${filter}Value`);
        if (input && value) {
            input.value = currentFilters[filter];
            value.textContent = `${currentFilters[filter]}%`;
        }
    });
}

// Gestionnaires d'événements pour les filtres
document.querySelectorAll('.filter-control input[type="range"]').forEach(input => {
    input.addEventListener('input', (e) => {
        const filter = e.target.id;
        currentFilters[filter] = parseInt(e.target.value);
        document.getElementById(`${filter}Value`).textContent = `${currentFilters[filter]}%`;
        applyAdvancedFilters();
    });
});

// Gestion des préréglages
document.querySelectorAll('.preset-button').forEach(button => {
    button.addEventListener('click', () => {
        const preset = button.dataset.preset;
        if (preset === 'save') {
            const name = prompt('Nom du préréglage:');
            if (name) {
                filterPresets[name] = { ...currentFilters };
                localStorage.setItem('filterPresets', JSON.stringify(filterPresets));
                showNotification('Préréglage sauvegardé avec succès', 'success');
            }
        } else if (filterPresets[preset]) {
            currentFilters = { ...filterPresets[preset] };
            updateFilterControls();
            applyAdvancedFilters();
            showNotification(`Préréglage "${preset}" appliqué`, 'success');
        }
    });
});

// Charger les préréglages sauvegardés
const savedPresets = localStorage.getItem('filterPresets');
if (savedPresets) {
    Object.assign(filterPresets, JSON.parse(savedPresets));
}

// Réinitialiser les filtres lors du chargement d'une nouvelle image
function resetFilters() {
    currentFilters = {
        contrast: 100,
        brightness: 100,
        saturation: 100,
        sharpness: 100
    };
    updateFilterControls();
}

// Mise à jour de la fonction handleImageFile pour réinitialiser les filtres
function handleImageFile(file) {
    if (!file.type.startsWith('image/')) {
        showNotification('Erreur: Veuillez sélectionner un fichier image valide (jpg, png, etc.)', 'error');
        return;
    }

    if (file.size > 25 * 1024 * 1024) {
        showNotification('Erreur: La taille de l\'image ne doit pas dépasser 25MB', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        // Réinitialiser tous les états
        imagePreview.src = e.target.result;
        imagePreview.style.display = 'block';
        
        // Réinitialiser les transformations
        currentZoom = 1;
        currentRotation = 0;
        updateImageTransform();
        
        // Réinitialiser les variables d'état
        enhancedImageData = null;
        originalImageData = null;
        
        // Réinitialiser les contrôles
        startOCRButton.disabled = false;
        enhanceImageButton.disabled = false;
        showComparisonButton.disabled = true;
        restoreImageButton.disabled = true;
        
        // Réinitialiser la barre de progression
        enhancementProgress.style.width = '0%';
        enhancementStatus.textContent = 'En attente...';
        enhancementProgressContainer.style.display = 'none';
        
        // Réinitialiser l'intensité
        document.getElementById('enhancementIntensity').value = 100;
        document.getElementById('intensityValue').textContent = '100%';
        
        // Réinitialiser les filtres
        currentFilters = {
            contrast: 100,
            brightness: 100,
            saturation: 100,
            sharpness: 100
        };
        updateFilterControls();
        
        showNotification('Image chargée avec succès', 'success');
    }
    reader.onerror = function() {
        showNotification('Erreur lors de la lecture du fichier', 'error');
    }
    reader.readAsDataURL(file);
}

// Gestionnaire pour l'input file
imageInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        handleImageFile(file);
    }
});

// Gestionnaire pour le bouton de démarrage OCR
startOCRButton.addEventListener('click', async function() {
    if (imagePreview.src === '#' || !imagePreview.src) {
        alert('Veuillez sélectionner une image d\'abord.');
        return;
    }

    await processImage(imagePreview);
});

// Gestionnaire pour le bouton de copie
copyTextButton.addEventListener('click', function() {
    const textToCopy = viewState.mode === 'word' ?
        Array.from(textPreview.querySelectorAll('.word-item'))
            .map(word => word.textContent.trim())
            .join(' ') :
        resultText.value;

    if (!textToCopy) {
        alert('Aucun texte à copier.');
        return;
    }

    try {
        navigator.clipboard.writeText(textToCopy).then(() => {
            const originalText = copyTextButton.textContent;
            copyTextButton.textContent = 'Copié !';
            setTimeout(() => {
                copyTextButton.textContent = originalText;
            }, 2000);
        }).catch(err => {
            console.error('Erreur lors de la copie:', err);
            resultText.select();
            document.execCommand('copy');
            alert('Texte copié dans le presse-papiers !');
        });
    } catch (error) {
        console.error('Erreur lors de la copie:', error);
        alert('Impossible de copier le texte');
    }
});

// Gestionnaire pour le bouton de sauvegarde
saveTextButton.addEventListener('click', function() {
    if (!resultText.value) {
        alert('Aucun texte à sauvegarder.');
        return;
    }

    const blob = new Blob([resultText.value], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OCR_Texte_${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
});

// Gestionnaires d'événements pour les paramètres
document.getElementById('themeSelect').addEventListener('change', (e) => {
    settings.theme = e.target.value;
    settings.applyTheme();
    settings.save();
    showNotification('Thème appliqué');
});

document.getElementById('langSelect').addEventListener('change', async (e) => {
    settings.language = e.target.value;
    settings.save();
    updateStatus('Changement de langue...');
    
    try {
        await worker.loadLanguage(settings.language);
        await worker.initialize(settings.language);
        updateStatus('Prêt à analyser');
        showNotification('Langue changée avec succès');
    } catch (error) {
        console.error('Erreur de changement de langue:', error);
        showNotification('Erreur lors du changement de langue', 'error');
    }
});

document.getElementById('qualitySelect').addEventListener('change', (e) => {
    settings.quality = e.target.value;
    settings.save();
    showNotification('Qualité de reconnaissance mise à jour');
});

// Gestionnaires d'événements pour les contrôles de visualisation
fontSizeInput.addEventListener('input', (e) => {
    viewState.fontSize = parseInt(e.target.value);
    fontSizeValue.textContent = `${viewState.fontSize}px`;
    textPreview.style.fontSize = `${viewState.fontSize}px`;
    updateTextPreview();
});

confidenceThreshold.addEventListener('input', (e) => {
    viewState.confidenceThreshold = parseInt(e.target.value);
    updateTextPreview();
});

formatButtons.forEach(button => {
    button.addEventListener('click', () => {
        formatButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        viewState.mode = button.dataset.mode;
        updateTextPreview();
    });
});

// Fonction pour la recherche dans le texte
function initializeSearch() {
    const searchInput = document.getElementById('searchInput');
    const prevMatch = document.getElementById('prevMatch');
    const nextMatch = document.getElementById('nextMatch');
    const matchCount = document.getElementById('matchCount');
    const textPreview = document.getElementById('textPreview');
    let currentMatches = [];
    let currentMatchIndex = -1;

    function updateMatchHighlights() {
        const text = textPreview.innerHTML;
        const searchTerm = searchInput.value;
        if (!searchTerm) {
            textPreview.innerHTML = text.replace(/<mark class="highlight">(.*?)<\/mark>/g, '$1');
            matchCount.textContent = '0/0';
            return;
        }

        const regex = new RegExp(searchTerm, 'gi');
        const newText = text.replace(/<mark class="highlight">(.*?)<\/mark>/g, '$1')
            .replace(regex, match => `<mark class="highlight">${match}</mark>`);
        
        textPreview.innerHTML = newText;
        currentMatches = textPreview.getElementsByClassName('highlight');
        currentMatchIndex = currentMatches.length > 0 ? 0 : -1;
        
        if (currentMatches.length > 0) {
            currentMatches[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
            currentMatches[0].classList.add('current');
        }
        
        matchCount.textContent = `${currentMatchIndex + 1}/${currentMatches.length}`;
    }

    searchInput.addEventListener('input', updateMatchHighlights);
    
    prevMatch.addEventListener('click', () => {
        if (currentMatches.length === 0) return;
        if (currentMatchIndex > 0) {
            currentMatches[currentMatchIndex].classList.remove('current');
            currentMatchIndex--;
            currentMatches[currentMatchIndex].classList.add('current');
            currentMatches[currentMatchIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
            matchCount.textContent = `${currentMatchIndex + 1}/${currentMatches.length}`;
        }
    });

    nextMatch.addEventListener('click', () => {
        if (currentMatches.length === 0) return;
        if (currentMatchIndex < currentMatches.length - 1) {
            currentMatches[currentMatchIndex].classList.remove('current');
            currentMatchIndex++;
            currentMatches[currentMatchIndex].classList.add('current');
            currentMatches[currentMatchIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
            matchCount.textContent = `${currentMatchIndex + 1}/${currentMatches.length}`;
        }
    });
}

// Fonction pour la vérification orthographique
function initializeSpellCheck() {
    const spellCheckButton = document.getElementById('spellCheck');
    let isSpellCheckActive = false;

    spellCheckButton.addEventListener('click', async () => {
        const textPreview = document.getElementById('textPreview');
        const text = textPreview.textContent;

        if (!isSpellCheckActive) {
            spellCheckButton.classList.add('active');
            isSpellCheckActive = true;

            try {
                // Utilisation de l'API de correction orthographique du navigateur
                const words = text.split(/\s+/);
                const misspelledWords = [];
                
                for (const word of words) {
                    if (word.length > 0) {
                        const range = new Range();
                        const temp = document.createElement('div');
                        temp.textContent = word;
                        document.body.appendChild(temp);
                        range.selectNodeContents(temp);
                        
                        const spellCheckResult = await document.execCommand('styleWithCSS', false, true);
                        if (!spellCheckResult) {
                            misspelledWords.push(word);
                        }
                        
                        document.body.removeChild(temp);
                    }
                }

                // Mise en évidence des mots mal orthographiés
                let newHtml = text;
                misspelledWords.forEach(word => {
                    const regex = new RegExp(`\\b${word}\\b`, 'g');
                    newHtml = newHtml.replace(regex, `<span class="misspelled">${word}</span>`);
                });
                textPreview.innerHTML = newHtml;

                showNotification(`${misspelledWords.length} mots potentiellement mal orthographiés trouvés`);
            } catch (error) {
                console.error('Erreur lors de la vérification orthographique:', error);
                showNotification('Erreur lors de la vérification orthographique', 'error');
            }
        } else {
            spellCheckButton.classList.remove('active');
            isSpellCheckActive = false;
            textPreview.innerHTML = text;
        }
    });
}

// Fonction pour afficher le graphique de confiance
function updateConfidenceChart(words) {
    const chart = document.getElementById('confidenceChart');
    chart.innerHTML = '';
    
    // Créer des tranches de confiance (0-20%, 20-40%, etc.)
    const confidenceRanges = Array(5).fill(0);
    words.forEach(word => {
        const confidence = word.confidence * 100;
        const rangeIndex = Math.min(Math.floor(confidence / 20), 4);
        confidenceRanges[rangeIndex]++;
    });

    // Trouver la valeur maximale pour l'échelle
    const maxCount = Math.max(...confidenceRanges);

    // Créer les barres
    confidenceRanges.forEach((count, index) => {
        const bar = document.createElement('div');
        bar.className = 'chart-bar';
        const height = (count / maxCount) * 80; // 80% de la hauteur du conteneur
        
        bar.style.height = `${height}px`;
        bar.style.left = `${(index * 20) + 10}%`;
        
        const label = document.createElement('div');
        label.className = 'chart-label';
        label.textContent = `${index * 20}-${(index + 1) * 20}%`;
        label.style.left = `${(index * 20) + 10}%`;
        
        const tooltip = document.createElement('div');
        tooltip.className = 'chart-tooltip';
        tooltip.textContent = `${count} mots`;
        
        bar.appendChild(tooltip);
        chart.appendChild(bar);
        chart.appendChild(label);
    });
}

// Mise à jour des gestionnaires d'événements
document.getElementById('toggleSearch').addEventListener('click', function() {
    const searchPanel = document.querySelector('.search-panel');
    const isVisible = searchPanel.style.display !== 'none';
    searchPanel.style.display = isVisible ? 'none' : 'flex';
    this.classList.toggle('active');
    if (!isVisible) {
        document.getElementById('searchInput').focus();
    }
});

document.getElementById('toggleChart').addEventListener('click', function() {
    const chart = document.getElementById('confidenceChart');
    const isVisible = chart.style.display !== 'none';
    chart.style.display = isVisible ? 'none' : 'block';
    this.classList.toggle('active');
    if (!isVisible && viewState.words.length > 0) {
        updateConfidenceChart(viewState.words);
    }
});

// Fonction pour l'auto-complétion et la correction
function initializeAutoComplete() {
    const commonPhrases = {
        'fra': {
            'bonjour': ['bonjour à tous', 'bonjour et bienvenue'],
            'merci': ['merci beaucoup', 'merci de votre attention'],
            'veuillez': ['veuillez trouver ci-joint', 'veuillez noter que'],
            'cordialement': ['cordialement vôtre', 'cordialement'],
            'suite': ['suite à notre conversation', 'suite à votre demande']
        },
        'eng': {
            'hello': ['hello everyone', 'hello and welcome'],
            'thank': ['thank you very much', 'thank you for your attention'],
            'please': ['please find attached', 'please note that'],
            'sincerely': ['sincerely yours', 'best regards'],
            'regarding': ['regarding our conversation', 'regarding your request']
        }
    };

    const commonCorrections = {
        'fra': {
            'sil vous plait': 's\'il vous plaît',
            'daccord': 'd\'accord',
            'aujourdhui': 'aujourd\'hui',
            'parceque': 'parce que',
            'malheureusment': 'malheureusement'
        },
        'eng': {
            'recieve': 'receive',
            'seperate': 'separate',
            'occured': 'occurred',
            'refered': 'referred',
            'tommorow': 'tomorrow'
        }
    };

    function suggestCompletion(text, lang) {
        const phrases = commonPhrases[lang] || commonPhrases['fra'];
        let suggestions = [];
        
        Object.entries(phrases).forEach(([key, completions]) => {
            if (text.toLowerCase().includes(key)) {
                suggestions = suggestions.concat(completions);
            }
        });
        
        return suggestions;
    }

    function autoCorrectText(text, lang) {
        const corrections = commonCorrections[lang] || commonCorrections['fra'];
        let correctedText = text;
        
        Object.entries(corrections).forEach(([incorrect, correct]) => {
            const regex = new RegExp(`\\b${incorrect}\\b`, 'gi');
            correctedText = correctedText.replace(regex, correct);
        });
        
        return correctedText;
    }

    // Créer l'interface pour les suggestions
    const suggestionPanel = document.createElement('div');
    suggestionPanel.className = 'suggestion-panel';
    document.querySelector('.advanced-view').appendChild(suggestionPanel);

    // Ajouter le bouton d'auto-correction
    const autoCorrectButton = document.createElement('button');
    autoCorrectButton.className = 'tool-button';
    autoCorrectButton.innerHTML = '<i class="fas fa-magic"></i> Auto-correction';
    autoCorrectButton.id = 'autoCorrect';
    document.querySelector('.advanced-tools').appendChild(autoCorrectButton);

    // Gestionnaire pour l'auto-correction
    autoCorrectButton.addEventListener('click', () => {
        const text = resultText.value;
        const lang = settings.language.substring(0, 3);
        const correctedText = autoCorrectText(text, lang);
        
        if (text !== correctedText) {
            resultText.value = correctedText;
            showNotification('Texte auto-corrigé');
            updateTextPreview();
        }
    });

    // Gestionnaire pour les suggestions en temps réel
    resultText.addEventListener('input', debounce(() => {
        const text = resultText.value;
        const lang = settings.language.substring(0, 3);
        const suggestions = suggestCompletion(text, lang);
        
        if (suggestions.length > 0) {
            suggestionPanel.innerHTML = `
                <div class="suggestions-header">Suggestions :</div>
                ${suggestions.map(suggestion => `
                    <div class="suggestion-item" title="Cliquer pour compléter">
                        ${suggestion}
                    </div>
                `).join('')}
            `;
            suggestionPanel.style.display = 'block';
        } else {
            suggestionPanel.style.display = 'none';
        }
    }, 300));

    // Gestionnaire pour l'application des suggestions
    suggestionPanel.addEventListener('click', (e) => {
        if (e.target.classList.contains('suggestion-item')) {
            const suggestion = e.target.textContent.trim();
            resultText.value = resultText.value.replace(/[^\s]+$/, suggestion);
            suggestionPanel.style.display = 'none';
            updateTextPreview();
        }
    });
}

// Fonction utilitaire pour debounce
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Gestion de l'accordéon des statistiques
document.getElementById('toggleStatistics').addEventListener('click', function() {
    const statisticsPanel = document.querySelector('.statistics-panel');
    statisticsPanel.classList.toggle('visible');
    this.classList.toggle('active');
});

document.getElementById('exportStats').addEventListener('click', function() {
    if (viewState.words.length > 0) {
        const stats = updateStatistics(viewState.words);
        exportStatistics(stats);
        showNotification('Statistiques exportées avec succès');
    } else {
        showNotification('Aucune statistique disponible à exporter', 'error');
    }
});

// Système de raccourcis clavier
const shortcuts = {
    'ctrl+o': () => imageInput.click(),
    'ctrl+s': () => saveTextButton.click(),
    'ctrl+c': () => copyTextButton.click(),
    'ctrl+f': () => {
        const searchPanel = document.querySelector('.search-panel');
        searchPanel.style.display = 'flex';
        document.getElementById('searchInput').focus();
    },
    'ctrl+1': () => document.querySelector('[data-mode="paragraph"]').click(),
    'ctrl+2': () => document.querySelector('[data-mode="line"]').click(),
    'ctrl+3': () => document.querySelector('[data-mode="word"]').click(),
    'ctrl+d': () => toggleFavorite(),
    'ctrl+t': () => toggleTranslation()
};

document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const ctrl = e.ctrlKey;
    
    if (ctrl && shortcuts[`ctrl+${key}`]) {
        e.preventDefault();
        shortcuts[`ctrl+${key}`]();
    }
});

// Système de favoris amélioré
const favorites = {
    items: [],
    selectedItems: new Set(),
    
    init() {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Le stockage local n\'est pas disponible pour les favoris');
                return;
            }

            const saved = localStorage.getItem('favorites');
            if (saved) {
                const parsedItems = JSON.parse(saved);
                // Convertir les chaînes de dates en objets Date
                this.items = parsedItems.map(item => ({
                    ...item,
                    date: new Date(item.date)
                }));
                console.log('Favoris chargés avec succès, nombre d\'éléments:', this.items.length);
            }
        } catch (error) {
            console.error('Erreur lors du chargement des favoris:', error);
            this.items = [];
        }
        this.updateUI();
    },

    isStorageAvailable() {
        try {
            const storage = window.localStorage;
            const x = '__storage_test__';
            storage.setItem(x, x);
            storage.removeItem(x);
            return true;
        } catch(e) {
            return false;
        }
    },

    add(text, thumbnail) {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible d\'ajouter aux favoris: stockage local non disponible');
                return;
            }

            const newFavorite = {
                id: Date.now(),
                date: new Date(),
                text,
                thumbnail
            };
            this.items.unshift(newFavorite);
            this.save();
            this.updateUI();
            showNotification('Ajouté aux favoris', 'success');
            console.log('Favori ajouté avec succès');
        } catch (error) {
            console.error('Erreur lors de l\'ajout aux favoris:', error);
            showNotification('Erreur lors de l\'ajout aux favoris', 'error');
        }
    },

    remove(id) {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible de supprimer le favori: stockage local non disponible');
                return;
            }

            console.log('Suppression du favori avec l\'ID:', id);
            this.items = this.items.filter(item => item.id !== id);
            this.selectedItems.delete(id);
            this.save();
            this.updateUI();
            showNotification('Favori supprimé', 'success');
        } catch (error) {
            console.error('Erreur lors de la suppression du favori:', error);
            showNotification('Erreur lors de la suppression du favori', 'error');
        }
    },

    removeSelected() {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible de supprimer les favoris sélectionnés: stockage local non disponible');
                return;
            }

            if (this.selectedItems.size === 0) {
                showNotification('Aucun favori sélectionné', 'error');
                return;
            }
            
            showConfirmDialog(`Voulez-vous supprimer ${this.selectedItems.size} favori(s) ?`, () => {
                // Sauvegarder le texte actuel pour vérifier si un élément supprimé était actif
                const currentText = resultText.value;
                
                // Supprimer les éléments sélectionnés
                this.items = this.items.filter(item => !this.selectedItems.has(item.id));
                
                // Si l'élément actif a été supprimé, réinitialiser l'affichage
                if (this.selectedItems.has(this.items.find(item => item.text === currentText)?.id)) {
                    resultText.value = '';
                    imagePreview.style.display = 'none';
                }
                
                this.selectedItems.clear();
                this.save();
                this.updateUI();
                showNotification('Favoris supprimés avec succès', 'success');
            });
        } catch (error) {
            console.error('Erreur lors de la suppression des favoris sélectionnés:', error);
            showNotification('Erreur lors de la suppression des favoris', 'error');
        }
    },

    save() {
        try {
            if (!this.isStorageAvailable()) {
                console.warn('Impossible de sauvegarder les favoris: stockage local non disponible');
                return;
            }

            // Convertir les dates en chaînes de caractères
            const itemsToSave = this.items.map(item => ({
                ...item,
                date: item.date.toISOString()
            }));

            localStorage.setItem('favorites', JSON.stringify(itemsToSave));
            console.log('Favoris sauvegardés avec succès, nombre d\'éléments:', this.items.length);
        } catch (error) {
            console.error('Erreur lors de la sauvegarde des favoris:', error);
        }
    },

    toggleSelect(id) {
        if (this.selectedItems.has(id)) {
            this.selectedItems.delete(id);
        } else {
            this.selectedItems.add(id);
        }
        this.updateUI();
    },

    selectAll() {
        if (this.selectedItems.size === this.items.length) {
            this.selectedItems.clear();
        } else {
            this.selectedItems = new Set(this.items.map(item => item.id));
        }
        this.updateUI();
    },

    updateUI() {
        const favoritesList = document.getElementById('favoritesList');
        if (!favoritesList) {
            console.log('Liste des favoris non trouvée');
            return;
        }

        console.log('Mise à jour des favoris, nombre d\'éléments:', this.items.length);
        favoritesList.innerHTML = '';

        // Ajouter les boutons de gestion en haut de la liste
        const managementButtons = document.createElement('div');
        managementButtons.className = 'favorites-management';
        managementButtons.innerHTML = `
            <button class="select-all-btn" title="Sélectionner/Désélectionner tout">
                <i class="fas fa-check-square"></i>
            </button>
            <button class="delete-selected-btn" title="Supprimer la sélection" ${this.selectedItems.size === 0 ? 'disabled' : ''}>
                <i class="fas fa-trash"></i> (${this.selectedItems.size})
            </button>
        `;
        favoritesList.appendChild(managementButtons);

        // Gestionnaires d'événements pour les boutons de gestion
        managementButtons.querySelector('.select-all-btn').addEventListener('click', () => this.selectAll());
        managementButtons.querySelector('.delete-selected-btn').addEventListener('click', () => this.removeSelected());

        this.items.forEach(item => {
            const favoriteItem = document.createElement('div');
            favoriteItem.className = 'favorite-item';
            favoriteItem.dataset.id = item.id;
            
            // Vérifier si l'élément est sélectionné et/ou actuellement affiché
            const isSelected = this.selectedItems.has(item.id);
            const isActive = resultText.value === item.text;
            
            favoriteItem.innerHTML = `
                <div class="favorite-star">
                    <i class="fas fa-star"></i>
                </div>
                <div class="favorite-checkbox">
                    <input type="checkbox" ${isSelected ? 'checked' : ''}>
                </div>
                <div class="favorite-content ${isActive ? 'active' : ''}">
                    <img src="${item.thumbnail}" class="history-thumbnail" alt="Miniature">
                    <div class="history-info">
                        <div class="history-date">${new Date(item.date).toLocaleString()}</div>
                        <div class="history-preview">${item.text.substring(0, 50)}...</div>
                    </div>
                </div>
                <button class="delete-favorite-btn" title="Supprimer des favoris" data-id="${item.id}">
                    <i class="fas fa-trash"></i>
                </button>
            `;

            // Gestionnaire pour la case à cocher
            const checkbox = favoriteItem.querySelector('input[type="checkbox"]');
            checkbox.addEventListener('change', (e) => {
                e.stopPropagation();
                this.toggleSelect(item.id);
            });

            // Gestionnaire pour le contenu du favori
            const contentArea = favoriteItem.querySelector('.favorite-content');
            contentArea.addEventListener('click', () => {
                console.log('Chargement du favori');
                // Retirer la classe active de tous les éléments
                document.querySelectorAll('.favorite-content').forEach(el => el.classList.remove('active'));
                // Ajouter la classe active à l'élément cliqué
                contentArea.classList.add('active');
                
                this.displayInResultContainer(item);
            });

            // Gestionnaire pour le bouton de suppression
            const deleteBtn = favoriteItem.querySelector('.delete-favorite-btn');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = parseInt(e.currentTarget.dataset.id);
                console.log('Tentative de suppression du favori avec l\'ID:', itemId);
                showConfirmDialog('Voulez-vous supprimer ce favori ?', () => {
                    this.remove(itemId);
                });
            });

            favoritesList.appendChild(favoriteItem);
        });
    },

    displayInResultContainer(item) {
        const imagePreview = document.getElementById('imagePreview');
        if (imagePreview) {
            imagePreview.src = item.thumbnail;
            imagePreview.style.display = 'block';
        }

        const resultText = document.getElementById('result');
        if (resultText) {
            resultText.value = item.text;
        }

        updateTextPreview();
        closeModal();
        showNotification('Favori chargé avec succès', 'success');
    }
};

// Fonction pour basculer l'état favori
function toggleFavorite() {
    const text = resultText.value;
    const thumbnail = imagePreview.src;
    
    if (!text || !thumbnail) {
        showNotification('Aucun contenu à ajouter aux favoris', 'error');
        return;
    }

    const existingFavorite = favorites.items.find(item => item.text === text);
    if (existingFavorite) {
        favorites.remove(existingFavorite.id);
    } else {
        favorites.add(text, thumbnail);
    }
}

// Initialiser les favoris au chargement de la page
document.addEventListener('DOMContentLoaded', () => {
    favorites.init();
    
    // Ajouter le bouton de favori dans la barre d'outils si ce n'est pas déjà fait
    const toolsContainer = document.querySelector('.button-group');
    if (toolsContainer) {
        const favoriteButton = document.createElement('button');
        favoriteButton.className = 'tool-button';
        favoriteButton.innerHTML = '<i class="fas fa-star"></i>';
        favoriteButton.title = 'Ajouter/Retirer des favoris';
        favoriteButton.onclick = toggleFavorite;
        toolsContainer.appendChild(favoriteButton);
    }
});

// Système de tags amélioré
const tags = {
    items: new Map(),
    suggestions: ['Document', 'Facture', 'Reçu', 'Important', 'À traiter', 'Personnel', 'Professionnel'],
    
    init() {
        try {
            const savedTags = localStorage.getItem('tags');
            if (savedTags) {
                // Convertir les données sauvegardées en Map avec des Sets
                const parsedData = JSON.parse(savedTags);
                this.items = new Map(
                    parsedData.map(([text, tags]) => [text, new Set(tags)])
                );
            }
            this.updateUI();
            this.initializeEventListeners();
        } catch (error) {
            console.error('Erreur lors de l\'initialisation des tags:', error);
            this.items = new Map();
        }
    },

    initializeEventListeners() {
        // Gestionnaire pour la recherche de tags
        const searchInput = document.getElementById('tagSearch');
        const searchButton = document.querySelector('.search-tag-btn');
        
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchTags(e.target.value);
            });
        }
        
        if (searchButton) {
            searchButton.addEventListener('click', () => {
                const searchInput = document.getElementById('tagSearch');
                if (searchInput) {
                    this.searchTags(searchInput.value);
                }
            });
        }
    },

    searchTags(query) {
        query = query.toLowerCase().trim();
        const results = [];
        
        this.items.forEach((tags, text) => {
            const matchingTags = Array.from(tags).filter(tag => 
                tag.toLowerCase().includes(query)
            );
            
            if (matchingTags.length > 0) {
                results.push({
                    text,
                    tags: Array.from(tags),
                    matchingTags
                });
            }
        });

        this.updateSearchResults(results);
    },

    updateSearchResults(results) {
        const container = document.getElementById('tagSearchResults');
        if (!container) return;

        if (results.length === 0) {
            container.innerHTML = '<div class="no-results">Aucun résultat trouvé</div>';
            return;
        }

        container.innerHTML = results.map(result => `
            <div class="tag-search-result" onclick="tags.displayResult('${result.text}')">
                <div class="result-preview">${result.text.substring(0, 100)}...</div>
                <div class="result-tags">
                    ${result.tags.map(tag => `
                        <span class="tag ${result.matchingTags.includes(tag) ? 'matching' : ''}">${tag}</span>
                    `).join('')}
                </div>
            </div>
        `).join('');
    },

    showAddDialog() {
        if (!resultText || !resultText.value) {
            showNotification('Veuillez d\'abord sélectionner un document', 'error');
            return;
        }

        // Fermer le dialogue existant s'il y en a un
        this.closeDialog();

        const dialog = document.createElement('div');
        dialog.className = 'tag-dialog';
        dialog.innerHTML = `
            <div class="tag-dialog-content">
                <h3><i class="fas fa-tag"></i> Ajouter un tag</h3>
                <div class="input-wrapper">
                    <i class="fas fa-search input-icon"></i>
                    <input type="text" id="newTagInput" placeholder="Saisissez un nouveau tag..." autocomplete="off">
                </div>
                <div class="tag-suggestions">
                    <div class="suggestions-header">
                        <i class="fas fa-lightbulb"></i>
                        <span>Suggestions</span>
                    </div>
                    ${this.suggestions.map(tag => `
                        <button class="tag-suggestion" data-tag="${tag}">
                            <i class="fas fa-plus-circle"></i>
                            <span>${tag}</span>
                        </button>
                    `).join('')}
                </div>
                <div class="dialog-buttons">
                    <button class="cancel-btn">
                        <i class="fas fa-times"></i>
                        <span>Annuler</span>
                    </button>
                    <button class="confirm-btn">
                        <i class="fas fa-check"></i>
                        <span>Ajouter</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(dialog);

        const input = dialog.querySelector('#newTagInput');
        input.focus();

        const addTag = () => {
            const newTag = input.value.trim();
            if (newTag) {
                this.add(resultText.value, newTag);
                if (!this.suggestions.includes(newTag)) {
                    this.suggestions.push(newTag);
                }
                dialog.remove();
                showNotification('Tag ajouté avec succès', 'success');
            } else {
                showNotification('Veuillez entrer un tag valide', 'error');
            }
        };

        // Gestionnaire pour les suggestions
        dialog.querySelectorAll('.tag-suggestion').forEach(button => {
            button.addEventListener('click', () => {
                input.value = button.dataset.tag;
            });
        });

        // Gestionnaire pour le bouton Annuler
        dialog.querySelector('.cancel-btn').addEventListener('click', () => {
            dialog.remove();
        });

        // Gestionnaire pour le bouton Ajouter
        dialog.querySelector('.confirm-btn').addEventListener('click', addTag);

        // Gestionnaire pour la touche Entrée
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addTag();
            }
        });

        // Gestionnaire pour la touche Entrée
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const newTag = input.value.trim();
                if (newTag) {
                    this.add(resultText.value, newTag);
                    if (!this.suggestions.includes(newTag)) {
                        this.suggestions.push(newTag);
                    }
                    dialog.remove();
                    showNotification('Tag ajouté avec succès', 'success');
                } else {
                    showNotification('Veuillez entrer un tag valide', 'error');
                }
            }
        });
    },

    add(text, tag) {
        if (!this.items.has(text)) {
            this.items.set(text, new Set());
        }
        this.items.get(text).add(tag);
        this.save();
        this.updateUI();
    },

    closeDialog() {
        const dialog = document.querySelector('.tag-dialog');
        if (dialog) {
            dialog.remove();
        }
    },

    remove(text, tag) {
        if (!this.items.has(text)) return;
        
        const tagsSet = this.items.get(text);
        if (tagsSet.has(tag)) {
            tagsSet.delete(tag);
            
            // Si le Set est vide, supprimer l'entrée
            if (tagsSet.size === 0) {
                this.items.delete(text);
            }
            
            this.save();
            this.updateUI();
            showNotification('Tag supprimé avec succès', 'success');
        }
    },

    edit(text, oldTag, newTag) {
        if (this.items.has(text)) {
            this.items.get(text).delete(oldTag);
            this.items.get(text).add(newTag);
            this.save();
            this.updateUI();
        }
    },

    getTagsForText(text) {
        return this.items.has(text) ? Array.from(this.items.get(text)) : [];
    },

    save() {
        localStorage.setItem('tags', JSON.stringify(Array.from(this.items.entries())));
    },

    updateUI() {
        const tagsCloud = document.querySelector('.tags-cloud');
        const tagsList = document.getElementById('tagsList');
        
        // Mise à jour du nuage de tags avec compteurs
        tagsCloud.innerHTML = '';
        const tagCount = new Map();
        this.items.forEach(tags => {
            tags.forEach(tag => {
                tagCount.set(tag, (tagCount.get(tag) || 0) + 1);
            });
        });
        
        // Créer une barre de gestion des tags
        const managementBar = document.createElement('div');
        managementBar.className = 'tags-management';
        managementBar.innerHTML = `
            <button class="select-all-tags-btn" title="Sélectionner/Désélectionner tous les tags">
                <i class="fas fa-check-square"></i>
            </button>
            <button class="delete-selected-tags-btn" title="Supprimer les tags sélectionnés" disabled>
                <i class="fas fa-trash"></i> <span class="selected-count">(0)</span>
            </button>
        `;
        tagsCloud.appendChild(managementBar);

        // Créer le conteneur des tags
        const tagsContainer = document.createElement('div');
        tagsContainer.className = 'tags-container';
        
        Array.from(tagCount.entries())
            .sort((a, b) => b[1] - a[1])
            .forEach(([tag, count]) => {
                const tagElement = document.createElement('div');
                tagElement.className = 'tag-item';
                tagElement.innerHTML = `
                    <div class="tag-checkbox">
                        <input type="checkbox" title="Sélectionner ce tag">
                    </div>
                    <div class="tag-content" onclick="tags.filterByTag('${tag}')">
                        <span class="tag-text">${tag}</span>
                        <span class="tag-count">${count}</span>
                    </div>
                    <div class="tag-actions">
                        <button class="edit-tag-btn" title="Modifier ce tag">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="delete-tag-btn" title="Supprimer ce tag">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
                tagsContainer.appendChild(tagElement);

                // Gestionnaires d'événements pour les actions
                const checkbox = tagElement.querySelector('input[type="checkbox"]');
                checkbox.addEventListener('change', () => {
                    tagElement.classList.toggle('selected', checkbox.checked);
                    this.updateSelectedCount();
                });

                const editBtn = tagElement.querySelector('.edit-tag-btn');
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.showEditDialog(resultText.value, tag);
                });

                const deleteBtn = tagElement.querySelector('.delete-tag-btn');
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    // Supprimer le tag de tous les textes associés
                    this.items.forEach((tagsSet, text) => {
                        if (tagsSet.has(tag)) {
                            this.remove(text, tag);
                        }
                    });
                });
            });

        tagsCloud.appendChild(tagsContainer);

        // Mise à jour des tags du document actuel
        if (resultText && resultText.value) {
            const currentTags = this.getTagsForText(resultText.value);
            tagsList.innerHTML = '';
            currentTags.forEach(tag => {
                const tagElement = document.createElement('div');
                tagElement.className = 'current-tag-item';
                tagElement.innerHTML = `
                    <span class="tag-text">${tag}</span>
                    <div class="tag-actions">
                        <button class="edit-tag-btn" onclick="tags.showEditDialog('${resultText.value}', '${tag}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="delete-tag-btn" onclick="tags.remove('${resultText.value}', '${tag}')">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `;
                tagsList.appendChild(tagElement);
            });
        }
    },

    updateSelectedCount() {
        const selectedCount = document.querySelectorAll('.tag-item.selected').length;
        const deleteSelectedBtn = document.querySelector('.delete-selected-tags-btn');
        const countSpan = deleteSelectedBtn.querySelector('.selected-count');
        
        deleteSelectedBtn.disabled = selectedCount === 0;
        countSpan.textContent = `(${selectedCount})`;
    },

    showEditDialog(text, oldTag) {
        const dialog = document.createElement('div');
        dialog.className = 'tag-dialog';
        dialog.innerHTML = `
            <div class="tag-dialog-content">
                <h3>Modifier le tag</h3>
                <input type="text" id="editTagInput" value="${oldTag}">
                <div class="tag-suggestions">
                    ${this.suggestions.map(tag => `
                        <button class="tag-suggestion" onclick="tags.selectSuggestion('${tag}', true)">${tag}</button>
                    `).join('')}
                </div>
                <div class="dialog-buttons">
                    <button onclick="tags.closeDialog()">Annuler</button>
                    <button onclick="tags.confirmEdit('${text}', '${oldTag}')">Modifier</button>
                </div>
            </div>
        `;
        document.body.appendChild(dialog);
    },

    selectSuggestion(tag, isEdit = false) {
        const input = document.getElementById(isEdit ? 'editTagInput' : 'newTagInput');
        input.value = tag;
    },

    confirmEdit(text, oldTag) {
        const input = document.getElementById('editTagInput');
        const newTag = input.value.trim();
        if (newTag && newTag !== oldTag) {
            this.edit(text, oldTag, newTag);
            if (!this.suggestions.includes(newTag)) {
                this.suggestions.push(newTag);
            }
        }
        this.closeDialog();
    },

    filterByTag(tag) {
        const results = [];
        this.items.forEach((tags, text) => {
            if (tags.has(tag)) {
                results.push({ text, tags: Array.from(tags) });
            }
        });

        const resultsContainer = document.getElementById('tagSearchResults');
        resultsContainer.innerHTML = results.length ? results.map(result => `
            <div class="tag-search-result" onclick="displayResult('${result.text}')">
                <div class="result-preview">${result.text.substring(0, 100)}...</div>
                <div class="result-tags">
                    ${result.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                </div>
            </div>
        `).join('') : '<div class="no-results">Aucun résultat trouvé</div>';
    },

    clearAll() {
        if (resultText && resultText.value) {
            const confirmMessage = 'Êtes-vous sûr de vouloir supprimer tous les tags de ce document ?';
            showConfirmDialog(confirmMessage, () => {
                if (this.items.has(resultText.value)) {
                    this.items.delete(resultText.value);
                    this.save();
                    this.updateUI();
                    showNotification('Tous les tags ont été supprimés', 'success');
                }
            });
        }
    },

    displayResult(text) {
        if (resultText) {
            resultText.value = text;
            tags.updateUI();
        }
    },
};

function displayResult(text) {
    if (resultText) {
        resultText.value = text;
        tags.updateUI();
    }
}

// Initialiser les tags au chargement
document.addEventListener('DOMContentLoaded', () => {
    tags.init();
    
    // Configurer le bouton d'ajout de tag
    const addTagButton = document.querySelector('.add-tag-btn');
    if (addTagButton) {
        addTagButton.addEventListener('click', () => {
            tags.showAddDialog();
        });
    }
});

// ... existing code ...

function updateTagsUI() {
    const tagsList = document.getElementById('tagsList');
    const tagsSection = document.querySelector('.tags-section');
    if (!tagsList || !tagsSection) return;
    
    // Afficher les tags du texte actuel
    const currentTags = tags.get(resultText.value);
    tagsList.innerHTML = currentTags.map(tag => `
        <span class="tag">
            ${tag}
            <span class="remove-tag" onclick="removeTag('${tag}')">×</span>
        </span>
    `).join('');
    
    // Mettre à jour la section des tags avec la recherche
    const allTags = tags.getAllTags();
    tagsSection.innerHTML = `
        <div class="tags-header">
            <h3>Tags</h3>
            <input type="text" id="tagSearch" placeholder="Rechercher par tag">
        </div>
        <div class="tags-cloud">
            ${allTags.map(tag => `
                <span class="tag clickable" onclick="filterByTag('${tag}')">
                    ${tag}
                    <span class="tag-count">${tags.search(tag).length}</span>
                </span>
            `).join('')}
        </div>
        <div id="tagSearchResults" class="tag-search-results"></div>
    `;
    
    // Ajouter l'écouteur de recherche
    const tagSearch = document.getElementById('tagSearch');
    if (tagSearch) {
        tagSearch.addEventListener('input', debounce(() => {
            const searchTerm = tagSearch.value.trim().toLowerCase();
            const results = tags.search(searchTerm);
            updateTagSearchResults(results);
        }, 300));
    }
}

function filterByTag(tag) {
    const results = tags.search(tag);
    updateTagSearchResults(results);
}

function updateTagSearchResults(results) {
    const resultsContainer = document.getElementById('tagSearchResults');
    if (!resultsContainer) return;
    
    if (results.length === 0) {
        resultsContainer.innerHTML = '<p class="no-results">Aucun résultat trouvé</p>';
        return;
    }
    
    resultsContainer.innerHTML = results.map(result => `
        <div class="tag-result" onclick="loadTaggedText('${encodeURIComponent(result.text)}')">
            <div class="tag-result-preview">${result.text.substring(0, 100)}...</div>
            <div class="tag-result-tags">
                ${result.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
            <div class="tag-result-date">${new Date(result.date).toLocaleString()}</div>
        </div>
    `).join('');
}

function loadTaggedText(encodedText) {
    const text = decodeURIComponent(encodedText);
    resultText.value = text;
    updateTextPreview();
    showNotification('Texte chargé avec succès', 'success');
}

// Système de traduction rapide
let translationPopup = null;

function toggleTranslation() {
    if (translationPopup) {
        translationPopup.remove();
        translationPopup = null;
        return;
    }
    
    const selectedText = window.getSelection().toString();
    if (!selectedText) {
        showNotification('Sélectionnez d\'abord un texte à traduire', 'error');
        return;
    }
    
    // Créer la popup de traduction
    translationPopup = document.createElement('div');
    translationPopup.className = 'translation-popup';
    translationPopup.innerHTML = `
        <div class="translation-content">
            <div class="loading">Traduction en cours...</div>
        </div>
    `;
    
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    translationPopup.style.top = `${rect.bottom + window.scrollY + 10}px`;
    translationPopup.style.left = `${rect.left + window.scrollX}px`;
    
    document.body.appendChild(translationPopup);
    
    // Simuler une traduction (à remplacer par une vraie API de traduction)
    setTimeout(() => {
        translationPopup.innerHTML = `
            <div class="translation-content">
                <div class="translated-text">Traduction de "${selectedText}"</div>
                <div class="translation-actions">
                    <button onclick="copyTranslation()">Copier</button>
                    <button onclick="replaceWithTranslation()">Remplacer</button>
                </div>
            </div>
        `;
    }, 1000);
}

function copyTranslation() {
    const translatedText = translationPopup.querySelector('.translated-text').textContent;
    navigator.clipboard.writeText(translatedText);
    showNotification('Traduction copiée');
}

function replaceWithTranslation() {
    const translatedText = translationPopup.querySelector('.translated-text').textContent;
    const selection = window.getSelection();
    const range = selection.getRangeAt(0);
    range.deleteContents();
    range.insertNode(document.createTextNode(translatedText));
    showNotification('Texte remplacé par la traduction');
}

// Initialisation des nouvelles fonctionnalités
document.addEventListener('DOMContentLoaded', () => {
    // Gestion des accordéons
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const section = header.parentElement;
            const isActive = section.classList.contains('active');
            
            // Fermer tous les autres accordéons
            document.querySelectorAll('.accordion-section').forEach(s => {
                s.classList.remove('active');
            });
            
            // Ouvrir/fermer l'accordéon cliqué
            if (!isActive) {
                section.classList.add('active');
            }
        });
    });

    // Gestion du bouton de menu
    const toggleMenuBtn = document.getElementById('toggleMenu');
    if (toggleMenuBtn) {
        toggleMenuBtn.addEventListener('click', () => {
            const settingsPanel = document.querySelector('.settings-panel');
            settingsPanel.classList.toggle('collapsed');
        });
    }

    // Mettre à jour les interfaces
    updateFavoritesUI();
    updateTagsUI();
    history.load();

    // Ajouter l'icône du thème dans le menu
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        const themeIcon = document.createElement('i');
        themeIcon.className = `fas theme-icon ${settings.theme === 'dark' ? 'fa-moon' : 'fa-sun'}`;
        themeSelect.parentElement.insertBefore(themeIcon, themeSelect);
    }
});

// Gestionnaire pour le changement de thème
document.getElementById('themeSelect').addEventListener('change', (e) => {
    try {
        console.log('=== Début du changement de thème ===');
        console.log('Valeur sélectionnée:', e.target.value);
        console.log('Thème actuel avant changement:', settings.theme);
        
        settings.theme = e.target.value;
        console.log('Nouveau thème défini:', settings.theme);
        
        settings.save();
        console.log('Paramètres sauvegardés');
        
        settings.applyTheme();
        console.log('Thème appliqué');
        
        showNotification('Thème appliqué');
        console.log('=== Fin du changement de thème ===');
    } catch (error) {
        console.error('Erreur lors du changement de thème:', error);
        showNotification('Erreur lors du changement de thème', 'error');
    }
});

// Fonction pour mettre à jour la progression de l'amélioration
function updateEnhancementProgress(progress) {
    enhancementProgress.style.width = `${progress}%`;
}

// Fonction pour afficher le statut de l'amélioration
function updateEnhancementStatus(message) {
    enhancementStatus.textContent = message;
}

// Gestionnaire pour le bouton d'amélioration d'image
enhanceImageButton.addEventListener('click', async () => {
    if (!imagePreview.src || imagePreview.src === '#') {
        showNotification('Veuillez d\'abord sélectionner une image', 'error');
        return;
    }

    enhanceImageButton.disabled = true;
    enhancementProgressContainer.style.display = 'block';
    updateEnhancementStatus('Amélioration en cours...');
    updateEnhancementProgress(0);

    try {
        // Sauvegarder l'image originale si ce n'est pas déjà fait
        if (!originalImageData) {
            originalImageData = imagePreview.src;
            originalImage.src = originalImageData;
        }

        // Simuler la progression de l'amélioration
        for (let i = 0; i <= 100; i += 10) {
            await new Promise(resolve => setTimeout(resolve, 200));
            updateEnhancementProgress(i);
            updateEnhancementStatus(`Amélioration en cours... ${i}%`);
        }

        // Améliorer l'image
        enhancedImageData = await enhanceImage(imagePreview.src);
        enhancedImage.src = enhancedImageData;

        // Mettre à jour l'aperçu principal avec l'image améliorée
        imagePreview.src = enhancedImageData;

        updateEnhancementStatus('Amélioration terminée');
        showNotification('Image améliorée avec succès', 'success');
        showComparisonButton.disabled = false;
        restoreImageButton.disabled = false;
    } catch (error) {
        console.error('Erreur lors de l\'amélioration:', error);
        updateEnhancementStatus('Erreur lors de l\'amélioration');
        showNotification('Erreur lors de l\'amélioration de l\'image', 'error');
    } finally {
        enhanceImageButton.disabled = false;
    }
});

// Gestionnaire pour le bouton de restauration
restoreImageButton.addEventListener('click', () => {
    if (!originalImageData) {
        showNotification('Aucune image originale à restaurer', 'error');
        return;
    }

    try {
        // Restaurer l'image originale
        imagePreview.src = originalImageData;
        
        // Réinitialiser les états
        enhancedImageData = null;
        showComparisonButton.disabled = true;
        restoreImageButton.disabled = true;
        
        // Réinitialiser la barre de progression
        enhancementProgress.style.width = '0%';
        enhancementStatus.textContent = 'En attente...';
        enhancementProgressContainer.style.display = 'none';
        
        // Réinitialiser l'intensité
        document.getElementById('enhancementIntensity').value = 100;
        document.getElementById('intensityValue').textContent = '100%';
        
        showNotification('Image restaurée à son état original', 'success');
    } catch (error) {
        console.error('Erreur lors de la restauration:', error);
        showNotification('Erreur lors de la restauration de l\'image', 'error');
    }
});

// Gestionnaire pour le bouton d'aperçu avant/après
showComparisonButton.addEventListener('click', () => {
    if (!enhancedImageData) {
        showNotification('Veuillez d\'abord améliorer l\'image', 'error');
        return;
    }

    imageComparison.style.display = 'flex';
    document.body.style.overflow = 'hidden';
});

// Gestionnaire pour fermer l'aperçu avant/après
closeComparisonButton.addEventListener('click', () => {
    imageComparison.style.display = 'none';
    document.body.style.overflow = 'auto';
});

// Gestionnaire pour fermer l'aperçu avec la touche Échap
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && imageComparison.style.display === 'flex') {
        imageComparison.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
});

// Ajouter l'écouteur d'événement pour l'intensité
document.getElementById('enhancementIntensity').addEventListener('input', function(e) {
    document.getElementById('intensityValue').textContent = e.target.value + '%';
});

// Gestionnaires pour la rotation
rotateLeftBtn.addEventListener('click', () => {
    currentRotation = (currentRotation - ROTATION_STEP) % 360;
    updateImageTransform();
});

rotateRightBtn.addEventListener('click', () => {
    currentRotation = (currentRotation + ROTATION_STEP) % 360;
    updateImageTransform();
});

// Gestionnaires pour le zoom
zoomInBtn.addEventListener('click', () => {
    currentZoom = Math.min(currentZoom + ZOOM_STEP, 3);
    updateImageTransform();
});

zoomOutBtn.addEventListener('click', () => {
    currentZoom = Math.max(currentZoom - ZOOM_STEP, 0.5);
    updateImageTransform();
});

// Gestionnaire pour le plein écran
fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        previewContainer.requestFullscreen();
        previewContainer.classList.add('fullscreen');
        fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
    } else {
        document.exitFullscreen();
        previewContainer.classList.remove('fullscreen');
        fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
    }
});

// Gestionnaire pour la sortie du plein écran
document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
        previewContainer.classList.remove('fullscreen');
        fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
    }
});

// Fonction pour mettre à jour la transformation de l'image
function updateImageTransform() {
    imagePreview.style.transform = `rotate(${currentRotation}deg) scale(${currentZoom})`;
}

// Ajouter les raccourcis clavier
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
        rotateLeftBtn.click();
    } else if (e.key === 'ArrowRight') {
        rotateRightBtn.click();
    } else if (e.key === '+' || e.key === '=') {
        zoomInBtn.click();
    } else if (e.key === '-') {
        zoomOutBtn.click();
    } else if (e.key === 'f') {
        fullscreenBtn.click();
    }
});

// Variables pour la comparaison
let isDragging = false;
let comparisonPosition = 50;

// Gestionnaire pour le glissement de la comparaison
function initComparisonDrag() {
    const comparisonContainer = document.querySelector('.comparison-container');
    const beforeSection = document.querySelector('.comparison-before');
    const afterSection = document.querySelector('.comparison-after');
    
    comparisonContainer.addEventListener('mousedown', (e) => {
        isDragging = true;
        updateComparisonPosition(e);
    });
    
    document.addEventListener('mousemove', (e) => {
        if (isDragging) {
            updateComparisonPosition(e);
        }
    });
    
    document.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    function updateComparisonPosition(e) {
        const rect = comparisonContainer.getBoundingClientRect();
        const x = e.clientX - rect.left;
        comparisonPosition = (x / rect.width) * 100;
        comparisonPosition = Math.max(0, Math.min(100, comparisonPosition));
        
        beforeSection.style.clipPath = `polygon(0 0, ${comparisonPosition}% 0, ${comparisonPosition}% 100%, 0 100%)`;
        afterSection.style.clipPath = `polygon(${comparisonPosition}% 0, 100% 0, 100% 100%, ${comparisonPosition}% 100%)`;
    }
}

// Fonction pour appliquer des filtres prédéfinis
function applyImageFilter(filter) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = document.getElementById('imagePreview');
    
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    switch(filter) {
        case 'grayscale':
            for (let i = 0; i < data.length; i += 4) {
                const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
                data[i] = data[i + 1] = data[i + 2] = avg;
            }
            break;
            
        case 'sepia':
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                
                data[i] = (r * 0.393) + (g * 0.769) + (b * 0.189);
                data[i + 1] = (r * 0.349) + (g * 0.686) + (b * 0.168);
                data[i + 2] = (r * 0.272) + (g * 0.534) + (b * 0.131);
            }
            break;
            
        case 'invert':
            for (let i = 0; i < data.length; i += 4) {
                data[i] = 255 - data[i];
                data[i + 1] = 255 - data[i + 1];
                data[i + 2] = 255 - data[i + 2];
            }
            break;
            
        case 'blur':
            ctx.filter = 'blur(5px)';
            ctx.drawImage(img, 0, 0);
            break;
    }
    
    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL();
}

// Initialisation des filtres
function initFilters() {
    const filters = ['grayscale', 'sepia', 'invert', 'blur'];
    const filterContainer = document.createElement('div');
    filterContainer.className = 'filter-controls';
    
    filters.forEach(filter => {
        const button = document.createElement('button');
        button.className = 'filter-button';
        button.innerHTML = `<i class="fas fa-filter"></i> ${filter}`;
        button.onclick = () => {
            const filteredImage = applyImageFilter(filter);
            document.getElementById('imagePreview').src = filteredImage;
            showNotification(`Filtre ${filter} appliqué`, 'success');
        };
        filterContainer.appendChild(button);
    });
    
    document.querySelector('.image-enhancement-controls').appendChild(filterContainer);
}

// Initialisation au chargement de la page
document.addEventListener('DOMContentLoaded', () => {
    initComparisonDrag();
    initFilters();
});

// Gestion des effets spéciaux
const specialEffects = {
    grayscale: (ctx, imageData) => {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const gray = 0.2989 * data[i] + 0.5870 * data[i + 1] + 0.1140 * data[i + 2];
            data[i] = data[i + 1] = data[i + 2] = gray;
        }
    },
    
    sepia: (ctx, imageData) => {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            data[i] = (r * 0.393) + (g * 0.769) + (b * 0.189);
            data[i + 1] = (r * 0.349) + (g * 0.686) + (b * 0.168);
            data[i + 2] = (r * 0.272) + (g * 0.534) + (b * 0.131);
        }
    },
    
    vintage: (ctx, imageData) => {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = data[i] * 0.9; // Réduire le rouge
            data[i + 1] = data[i + 1] * 0.85; // Réduire le vert
            data[i + 2] = data[i + 2] * 0.8; // Réduire le bleu
        }
    },
    
    invert: (ctx, imageData) => {
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = 255 - data[i];
            data[i + 1] = 255 - data[i + 1];
            data[i + 2] = 255 - data[i + 2];
        }
    },
    
    blur: (ctx, imageData) => {
        ctx.filter = 'blur(2px)';
        ctx.drawImage(ctx.canvas, 0, 0);
        ctx.filter = 'none';
    },
    
    emboss: (ctx, imageData) => {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = (y * width + x) * 4;
                const diff = 128;
                
                data[idx] = tempData[idx] - tempData[idx - 4] + diff;
                data[idx + 1] = tempData[idx + 1] - tempData[idx - 3] + diff;
                data[idx + 2] = tempData[idx + 2] - tempData[idx - 2] + diff;
            }
        }
    }
};

function applySpecialEffect(effect) {
    if (!imagePreview.src) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = imagePreview.naturalWidth;
    canvas.height = imagePreview.naturalHeight;
    
    ctx.drawImage(imagePreview, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    if (specialEffects[effect]) {
        specialEffects[effect](ctx, imageData);
        ctx.putImageData(imageData, 0, 0);
        imagePreview.src = canvas.toDataURL();
        
        // Mettre à jour l'état du bouton
        document.querySelectorAll('.effect-button').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.effect === effect) {
                btn.classList.add('active');
            }
        });
        
        showNotification(`Effet "${effect}" appliqué`, 'success');
    }
}

// Initialisation des effets spéciaux
document.querySelectorAll('.effect-button').forEach(button => {
    button.addEventListener('click', () => {
        const effect = button.dataset.effect;
        applySpecialEffect(effect);
    });
});

// Gestion du menu
document.addEventListener('DOMContentLoaded', function() {
    const settingsPanel = document.querySelector('.settings-panel');
    const toggleMenu = document.getElementById('toggleMenu');
    
    // Fonction pour basculer le menu
    function toggleSettingsPanel() {
        settingsPanel.classList.toggle('collapsed');
        toggleMenu.classList.toggle('collapsed');
        
        // Mettre à jour l'icône du bouton
        const icon = toggleMenu.querySelector('i');
        if (settingsPanel.classList.contains('collapsed')) {
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        } else {
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-times');
        }
    }
    
    // Initialiser l'état du menu et de l'icône
    const icon = toggleMenu.querySelector('i') || document.createElement('i');
    icon.className = 'fas fa-times';
    if (!toggleMenu.querySelector('i')) {
        toggleMenu.appendChild(icon);
    }
    
    // Écouteur d'événement pour le bouton
    toggleMenu.addEventListener('click', toggleSettingsPanel);
});

// Fonction pour afficher une boîte de dialogue de confirmation
function showConfirmDialog(message, callback) {
    const dialog = document.createElement('div');
    dialog.className = 'confirm-dialog';
    dialog.innerHTML = `
        <div class="confirm-content">
            <p>${message}</p>
            <div class="confirm-buttons">
                <button class="cancel-btn">Annuler</button>
                <button class="confirm-btn">Confirmer</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    
    // Empêcher la propagation des clics sur le contenu
    dialog.querySelector('.confirm-content').addEventListener('click', (e) => {
        e.stopPropagation();
    });
    
    // Fermer la boîte de dialogue en cliquant en dehors
    dialog.addEventListener('click', () => {
        dialog.remove();
    });
    
    // Gestionnaire pour le bouton Annuler
    dialog.querySelector('.cancel-btn').addEventListener('click', () => {
        dialog.remove();
    });
    
    // Gestionnaire pour le bouton Confirmer
    dialog.querySelector('.confirm-btn').addEventListener('click', () => {
        if (typeof callback === 'function') {
            callback();
        }
        dialog.remove();
    });
}

// Mise à jour de la fonction delete dans l'historique
history.delete = function(id) {
    console.log('Suppression de l\'élément avec l\'ID:', id);
    this.items = this.items.filter(item => item.id !== id);
    this.save();
    this.updateUI();
    showNotification('Élément supprimé de l\'historique', 'success');
};

// Mise à jour de la fonction remove dans les favoris
favorites.remove = function(id) {
    console.log('Suppression du favori avec l\'ID:', id);
    this.items = this.items.filter(item => item.id !== id);
    this.selectedItems.delete(id);
    this.save();
    this.updateUI();
    showNotification('Favori supprimé', 'success');
};

// Mise à jour de la fonction removeSelected dans les favoris
favorites.removeSelected = function() {
    if (this.selectedItems.size === 0) {
        showNotification('Aucun favori sélectionné', 'error');
        return;
    }
    
    showConfirmDialog(`Voulez-vous supprimer ${this.selectedItems.size} favori(s) ?`, () => {
        // Sauvegarder le texte actuel pour vérifier si un élément supprimé était actif
        const currentText = resultText.value;
        
        // Supprimer les éléments sélectionnés
        this.items = this.items.filter(item => !this.selectedItems.has(item.id));
        
        // Si l'élément actif a été supprimé, réinitialiser l'affichage
        if (this.selectedItems.has(this.items.find(item => item.text === currentText)?.id)) {
            resultText.value = '';
            imagePreview.style.display = 'none';
        }
        
        this.selectedItems.clear();
        this.save();
        this.updateUI();
        showNotification('Favoris supprimés avec succès', 'success');
    });
}; 