// Configuration file
// Bu dosya .env dosyasındaki değerleri kullanır
// Chrome extension'larda .env dosyası direkt kullanılamadığı için,
// bu dosyayı manuel olarak güncellemeniz gerekir

const CONFIG = {
    // Buraya .env dosyanızdaki WEBHOOK_URL'i kopyalayın
    // Deploy öncesi bu değeri environment variable'dan alacak şekilde build script'i ayarlayın
    WEBHOOK_URL: 'YOUR_WEBHOOK_URL_HERE'
};

// Export (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
