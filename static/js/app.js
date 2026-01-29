const { createApp, ref, computed, onMounted, nextTick } = Vue;

createApp({
    setup() {
        const view = ref('dashboard'); // dashboard, scan, edit
        const cards = ref([]);
        const searchQuery = ref('');
        const currentCard = ref({});
        const isProcessing = ref(false);
        const processingStatus = ref('');
        const showScanner = ref(false);
        const videoRef = ref(null);
        const canvasRef = ref(null);
        let stream = null;

        // Tesseract worker
        let worker = null;

        onMounted(async () => {
            // Load cards
            await fetchCards();

            // Init Tesseract
            worker = await Tesseract.createWorker('eng');
        });

        const fetchCards = async () => {
            const res = await fetch('/api/cards');
            cards.value = await res.json();
        };

        const filteredCards = computed(() => {
            if (!searchQuery.value) return cards.value;
            const q = searchQuery.value.toLowerCase();
            return cards.value.filter(c =>
                (c.full_name && c.full_name.toLowerCase().includes(q)) ||
                (c.company && c.company.toLowerCase().includes(q)) ||
                (c.email && c.email.toLowerCase().includes(q))
            );
        });

        // --- Camera Logic ---
        const startCamera = async () => {
            showScanner.value = true;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                nextTick(() => {
                    if (videoRef.value) videoRef.value.srcObject = stream;
                });
            } catch (err) {
                console.error("Camera error", err);
                alert("Could not access camera");
                showScanner.value = false;
            }
        };

        const stopCamera = () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
                stream = null;
            }
            showScanner.value = false;
        };

        const captureImage = () => {
            const video = videoRef.value;
            const canvas = canvasRef.value;
            if (video && canvas) {
                const context = canvas.getContext('2d');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                context.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imageData = canvas.toDataURL('image/png');
                stopCamera();
                processImage(imageData);
            }
        };

        // --- File Handling ---
        const handleFileUpload = async (event) => {
            const files = event.target.files;
            if (!files.length) return;

            isProcessing.value = true;
            processingStatus.value = "Processing files...";

            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (file.type === 'application/pdf') {
                    await processPDF(file);
                } else if (file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onload = (e) => processImage(e.target.result);
                    reader.readAsDataURL(file);
                }
            }
            isProcessing.value = false;
        };

        const processPDF = async (file) => {
            processingStatus.value = "Reading PDF...";
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;

            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                processingStatus.value = `Processing PDF page ${pageNum}/${pdf.numPages}...`;
                const page = await pdf.getPage(pageNum);
                const viewport = page.getViewport({ scale: 2.0 }); // High scale for better OCR
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                await page.render({ canvasContext: context, viewport: viewport }).promise;
                const imageData = canvas.toDataURL('image/png');
                await processImage(imageData, true); // true = batch mode, don't open editor yet
            }
        };

        const processImage = async (imageData, batchMode = false) => {
            processingStatus.value = "Performing OCR...";
            const ret = await worker.recognize(imageData);
            const text = ret.data.text;

            const extracted = parseContactInfo(text);
            extracted.image_data = imageData;
            extracted.raw_text = text;

            if (batchMode) {
                // In batch, automatically save mostly-confident data or default
                // For this MVP, let's just save raw and let user filter, or maybe add to a "Drafts" list?
                // To keep it simple: Add to DB immediately, View = Dashboard
                await saveToDb(extracted);
                await fetchCards();
            } else {
                // Interactive mode
                currentCard.value = extracted;
                view.value = 'edit';
                isProcessing.value = false;
            }
        };

        // --- Parsing Logic ---
        const parseContactInfo = (text) => {
            const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

            // Simple heuristics
            let email = '';
            let phone = '';
            let website = '';
            let possibleNames = [];

            // Regexes
            const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/;
            const phoneRegex = /(\+?\d[\d -]{8,}\d)/; // Very basic phone matcher
            const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/;

            lines.forEach(line => {
                if (!email && emailRegex.test(line)) email = line.match(emailRegex)[0];
                else if (!phone && phoneRegex.test(line) && line.replace(/\D/g, '').length > 6) phone = line.match(phoneRegex)[0];
                else if (!website && urlRegex.test(line)) website = line.match(urlRegex)[0];
                else if (line.length > 3 && !line.includes('@') && !line.includes('http')) possibleNames.push(line);
            });

            return {
                full_name: possibleNames[0] || '',
                title: possibleNames[1] || '',
                company: possibleNames[2] || '',
                email: email,
                phone: phone,
                website: website,
                address: '',
                notes: text // Keep full text for reference
            };
        };

        // --- Actions ---
        const saveCurrentCard = async () => {
            await saveToDb(currentCard.value);
            view.value = 'dashboard';
            await fetchCards();
        };

        const saveToDb = async (cardData) => {
            // Check if ID exists (update) or new
            if (cardData.id) {
                await fetch(`/api/cards/${cardData.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(cardData)
                });
            } else {
                await fetch('/api/cards', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(cardData)
                });
            }
        };

        const deleteCard = async (id) => {
            if (!confirm("Are you sure?")) return;
            await fetch(`/api/cards/${id}`, { method: 'DELETE' });
            await fetchCards();
        };

        const editCard = (card) => {
            currentCard.value = { ...card };
            view.value = 'edit';
        };

        // --- Exports ---
        const generateVCard = (card) => {
            // Simple VCF generator
            const vcard = [
                'BEGIN:VCARD',
                'VERSION:3.0',
                `FN:${card.full_name}`,
                `ORG:${card.company}`,
                `TITLE:${card.title}`,
                `TEL;TYPE=WORK,VOICE:${card.phone}`,
                `EMAIL:${card.email}`,
                `URL:${card.website}`,
                'END:VCARD'
            ].join('\n');
            const blob = new Blob([vcard], { type: 'text/vcard' });
            const url = URL.createObjectURL(blob);
            // Open in new window or download
            const a = document.createElement('a');
            a.href = url;
            a.download = `${card.full_name || 'contact'}.vcf`;
            a.click();
        };

        const generateQRCode = (card) => {
            // We can use a library or just an API if offline is not strictly required for QR
            // Let's use qrcode.js library which we will include
            const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${card.full_name}\nTEL:${card.phone}\nEMAIL:${card.email}\nEND:VCARD`;
            // Show a modal with QR
            document.getElementById('qr-modal').classList.remove('hidden');
            document.getElementById('qr-container').innerHTML = '';
            new QRCode(document.getElementById('qr-container'), vcard);
        };

        const exportCSV = () => {
            // Simple CSV
            const headers = ['Name', 'Title', 'Company', 'Phone', 'Email', 'Website', 'Address'];
            const rows = cards.value.map(c => [
                `"${c.full_name || ''}"`, `"${c.title || ''}"`, `"${c.company || ''}"`,
                `"${c.phone || ''}"`, `"${c.email || ''}"`, `"${c.website || ''}"`, `"${c.address || ''}"`
            ]);
            const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'business_cards_export.csv';
            a.click();
        };

        return {
            view, cards, searchQuery, filteredCards, currentCard,
            isProcessing, processingStatus, showScanner, videoRef, canvasRef,
            handleFileUpload, startCamera, stopCamera, captureImage,
            saveCurrentCard, deleteCard, editCard,
            generateVCard, generateQRCode, exportCSV
        };
    }
}).mount('#app');
