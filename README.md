# CardVault - AI Business Card Organizer

CardVault is a modern, full-stack web application designed to digitize and organize business cards. It allows users to scan cards via camera or upload images/PDFs, automatically extracts contact details using AI (OCR), and enables easy export to mobile phones and spreadsheets.

![CardVault Dashboard Screenshot](https://via.placeholder.com/800x450.png?text=CardVault+Dashboard+Screenshot)

## ✨ Features

- **📸 Smart Scanning**: Capture business cards using your device's webcam or upload image files (JPG, PNG).
- **📄 PDF Support**: Upload multi-page PDFs (e.g., from a flatbed scanner), and the app automatically processes each page as a separate card.
- **🧠 AI-Powered Extraction**: Uses Tesseract.js (OCR) and Regex heuristics to automatically identify Name, Company, Email, Phone, and Website from the card.
- **✏️ Interactive Editor**: Verify and correct extracted information side-by-side with the original image.
- **📱 Instant Mobile Storage**: Generate a QR code for any card to instantly add the contact to your phone (iOS/Android).
- **💾 Export Options**: Download contacts as vCard (.vcf) files or export your entire database to CSV/Excel.
- **💎 Glassmorphism UI**: A beautiful, responsive "Cyberpunk Corporate" interface built with TailwindCSS.

## 🛠️ Tech Stack

- **Backend**: Python 3.13 + Flask (Lightweight API)
- **Database**: SQLite (Zero-configuration storage)
- **Frontend**: HTML5 + Vue.js 3 (Reactive UI)
- **Styling**: TailwindCSS (Utility-first CSS) + Custom CSS
- **OCR**: Tesseract.js (Client-side AI)
- **PDF Processing**: PDF.js (Client-side PDF rendering)

## 🚀 Installation & Setup

### Prerequisites
- Python 3.x installed

### Steps
1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/CardVault.git
   cd CardVault
   ```

2. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```
   *Note: The only backend dependency is `flask`.*

3. **Run the Application**
   ```bash
   python app.py
   ```

4. **Open in Browser**
   Visit `http://127.0.0.1:5000` in your web browser.

## 📖 Usage Guide

1. **Dashboard**: The main view shows all your saved cards. Use the search bar to find contacts quickly.
2. **Uploading**: 
   - Drag & drop images or PDFs into the "Upload" box.
   - Or click "Scan Card" in the sidebar to use your webcam.
3. **Editing**: After scanning, the "Edit" panel opens. Review the auto-filled data and click "Save Card".
4. **Exporting**:
   - Click the **Phone Icon** on a card to see a QR code.
   - Click **Download VCF** to get a file.
   - Click **Export Data** in the sidebar to get a CSV of all contacts.

## 🛡️ License

This project is open-source and available under the [MIT License](LICENSE).
