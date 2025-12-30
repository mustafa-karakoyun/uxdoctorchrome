// Popup.js - Ana kontrol paneli
document.addEventListener('DOMContentLoaded', () => {
    const analyzeBtn = document.getElementById('analyzeBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const saveSettings = document.getElementById('saveSettings');
    const settingsPanel = document.getElementById('settingsPanel');
    const webhookUrlInput = document.getElementById('webhookUrl');
    const statusElement = document.getElementById('status');
    const resultsElement = document.getElementById('results');
    const detailsBtn = document.getElementById('detailsBtn');

    // Ayarları yükle
    loadSettings();

    // Analiz butonu
    analyzeBtn.addEventListener('click', async () => {
        setStatus('loading', '🔄 Analiz yapılıyor...');
        analyzeBtn.disabled = true;

        try {
            // Aktif tab'ı al
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            // Content script'in yüklü olup olmadığını kontrol et ve gerekirse yükle
            try {
                await chrome.tabs.sendMessage(tab.id, { action: 'ping' });
            } catch (error) {
                // Content script yüklü değil, şimdi yükle
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ['content.js']
                });
                // Script'in yüklenmesi için kısa bir bekleme
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            // Content script'e mesaj gönder
            const response = await chrome.tabs.sendMessage(tab.id, { action: 'analyzePage' });

            if (response.success) {
                // Lokal analiz yap
                const analyzer = new UxAnalyzer();
                const localAnalysis = analyzer.analyze(response.data);

                // Webhook ile detaylı analiz
                try {
                    const webhookResult = await sendToWebhook(response.data);
                    displayResults(mergeAnalysis(localAnalysis, webhookResult));
                } catch (webhookError) {
                    console.log('Webhook hatası, lokal analiz gösteriliyor:', webhookError);
                    displayResults(localAnalysis);
                }

                setStatus('success', '✓ Analiz tamamlandı');
            }
        } catch (error) {
            console.error('Analiz hatası:', error);
            setStatus('error', '✗ Analiz başarısız: ' + error.message);
        } finally {
            analyzeBtn.disabled = false;
        }
    });

    // Ayarlar butonu
    settingsBtn.addEventListener('click', () => {
        settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
    });

    // Ayarları kaydet
    saveSettings.addEventListener('click', async () => {
        const webhookUrl = webhookUrlInput.value.trim();
        await chrome.storage.sync.set({ webhookUrl });
        alert('Ayarlar kaydedildi!');
        settingsPanel.style.display = 'none';
    });

    // Detaylı rapor butonu
    detailsBtn.addEventListener('click', () => {
        // Yeni tab'da detaylı rapor aç
        chrome.tabs.create({ url: chrome.runtime.getURL('report.html') });
    });

    async function loadSettings() {
        const settings = await chrome.storage.sync.get(['webhookUrl']);
        if (settings.webhookUrl) {
            webhookUrlInput.value = settings.webhookUrl;
        }
    }

    async function sendToWebhook(pageData) {
        const settings = await chrome.storage.sync.get(['webhookUrl']);
        const webhookUrl = settings.webhookUrl || 'https://demir1200.app.n8n.cloud/webhook/uxdoctor';

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: pageData.url,
                title: pageData.title,
                html: pageData.html,
                accessibility: pageData.accessibility,
                structure: pageData.structure,
                forms: pageData.forms,
                interactive: pageData.interactive,
                elementsCount: pageData.elementsCount,
                timestamp: new Date().toISOString()
            })
        });

        if (!response.ok) {
            throw new Error(`Webhook hatası: ${response.status}`);
        }

        return await response.json();
    }

    function mergeAnalysis(local, webhook) {
        // Webhook response'u parse et (eğer string ise)
        let parsedWebhook = webhook;
        if (webhook && typeof webhook.ux_report === 'string') {
            try {
                parsedWebhook = JSON.parse(webhook.ux_report);
            } catch (e) {
                console.error('Webhook parse hatası:', e);
                return local;
            }
        }

        if (!parsedWebhook || !parsedWebhook.meta) {
            return local;
        }

        // Google AI'dan gelen formatı işle ve Türkçeleştir
        const aiIssues = (parsedWebhook.issues || []).map(issue => ({
            principle: translatePrincipleFromAI(issue.principle),
            severity: issue.impactScore > 7 ? 'critical' : issue.impactScore > 5 ? 'warning' : 'info',
            description: issue.oneSentenceInsight,
            suggestion: issue.fixCode || 'Detaylı inceleme gerekli',
            impactScore: issue.impactScore * 10, // 0-10 skalasını 0-100'e çevir
            elementSelector: issue.elementSelector,
            id: issue.id
        }));

        return {
            score: Math.round(parsedWebhook.meta.overallScore) || local.score,
            issues: [...aiIssues, ...local.issues],
            principles: local.principles,
            aiSummary: parsedWebhook.meta.summary,
            heuristicScores: parsedWebhook.heuristicScores || {}
        };
    }

    function displayResults(analysis) {
        // Skoru göster
        const scoreElement = document.getElementById('score');
        scoreElement.textContent = analysis.score;
        scoreElement.style.color = getScoreColor(analysis.score);

        // AI özeti varsa göster
        if (analysis.aiSummary) {
            const summaryEl = document.getElementById('aiSummary');
            if (summaryEl) {
                summaryEl.textContent = analysis.aiSummary;
                summaryEl.style.display = 'block';
            }
        }

        // Prensipleri göster - webhook'tan gelen heuristicScores varsa onu kullan
        const principleScores = analysis.heuristicScores || calculatePrincipleScores(analysis.issues);
        updatePrincipleStatus('visibility', analysis.principles.visibility, principleScores.visibility || principleScores.Visibility);
        updatePrincipleStatus('feedback', analysis.principles.feedback, principleScores.feedback || principleScores.Feedback);
        updatePrincipleStatus('constraints', analysis.principles.constraints, principleScores.constraints || principleScores.Constraints);
        updatePrincipleStatus('consistency', analysis.principles.consistency, principleScores.consistency || principleScores.Consistency);
        updatePrincipleStatus('affordance', analysis.principles.affordance, principleScores.affordance || principleScores.Affordance);
        updatePrincipleStatus('mapping', analysis.principles.mapping, principleScores.mapping || principleScores.Mapping);

        // Sorunları göster (impactScore'a göre sıralı)
        const issuesElement = document.getElementById('issues');
        if (analysis.issues.length > 0) {
            const sortedIssues = [...analysis.issues].sort((a, b) => (b.impactScore || 0) - (a.impactScore || 0));
            issuesElement.innerHTML = '<h3>Tespit Edilen Sorunlar</h3>' + 
                sortedIssues.slice(0, 5).map(issue => `
                    <div class="issue ${issue.severity}">
                        <div class="issue-title">
                            ${issue.id ? `<span class="issue-id">${issue.id}</span>` : ''}
                            ${translatePrinciple(issue.principle)} - ${getSeverityText(issue.severity)}
                            ${issue.impactScore ? `<span class="impact-badge">${Math.round(issue.impactScore)}/100</span>` : ''}
                        </div>
                        <div class="issue-description">${issue.description}</div>
                        ${issue.elementSelector ? `<div class="issue-selector">🎯 Seçici: <code>${issue.elementSelector}</code></div>` : ''}
                        <div class="issue-suggestion">💡 ${issue.suggestion}</div>
                    </div>
                `).join('');
            
            if (analysis.issues.length > 5) {
                issuesElement.innerHTML += `<p style="text-align: center; color: #6c757d; font-size: 12px;">+${analysis.issues.length - 5} sorun daha...</p>`;
            }
        } else {
            issuesElement.innerHTML = '<p style="text-align: center; color: #28a745;">✓ Ciddi sorun bulunamadı!</p>';
        }

        // Sonuçları göster
        resultsElement.style.display = 'block';

        // Analiz verisini kaydet (detaylı rapor için)
        chrome.storage.local.set({ lastAnalysis: analysis });
    }

    function calculatePrincipleScores(issues) {
        const scores = {
            Visibility: 100,
            Feedback: 100,
            Affordance: 100,
            Mapping: 100,
            Constraints: 100,
            Consistency: 100
        };

        issues.forEach(issue => {
            if (issue.impactScore && scores[issue.principle] !== undefined) {
                scores[issue.principle] -= issue.impactScore / 2; // Her sorun max 50 puan düşürür
            }
        });

        Object.keys(scores).forEach(key => {
            scores[key] = Math.max(0, Math.round(scores[key]));
        });

        return scores;
    }

    function updatePrincipleStatus(principle, status, score) {
        const icon = document.getElementById(`icon-${principle}`);
        const nameEl = document.querySelector(`#icon-${principle} + .principle-name`);
        
        if (score !== undefined) {
            // Skor bazlı gösterim
            if (score >= 80) {
                icon.textContent = '✓';
                icon.style.color = '#28a745';
            } else if (score >= 60) {
                icon.textContent = '⚠';
                icon.style.color = '#ffc107';
            } else {
                icon.textContent = '✗';
                icon.style.color = '#dc3545';
            }
            if (nameEl) {
                nameEl.setAttribute('data-score', score);
                nameEl.title = `Skor: ${score}/100`;
            }
        } else {
            // Eski metin bazlı gösterim
            if (status.includes('Mükemmel') || status.includes('İyi')) {
                icon.textContent = '✓';
                icon.style.color = '#28a745';
            } else if (status.includes('İyileştirme')) {
                icon.textContent = '⚠';
                icon.style.color = '#ffc107';
            } else {
                icon.textContent = '✗';
                icon.style.color = '#dc3545';
            }
        }
    }

    function getScoreColor(score) {
        if (score >= 80) return '#28a745';
        if (score >= 60) return '#ffc107';
        return '#dc3545';
    }

    function getSeverityText(severity) {
        const texts = {
            critical: 'Kritik',
            warning: 'Uyarı',
            info: 'Bilgi'
        };
        return texts[severity] || severity;
    }

    function translatePrinciple(principle) {
        const translations = {
            'Visibility': 'Görünürlük',
            'Feedback': 'Geri Bildirim',
            'Constraints': 'Kısıtlamalar',
            'Consistency': 'Tutarlılık',
            'Affordance': 'Kullanılabilirlik',
            'Mapping': 'Eşleştirme'
        };
        return translations[principle] || principle;
    }

    function translatePrincipleFromAI(principle) {
        const translations = {
            'Visibility': 'Görünürlük',
            'Feedback': 'Geri Bildirim',
            'Constraints': 'Kısıtlamalar',
            'Consistency': 'Tutarlılık',
            'Affordance': 'Kullanılabilirlik',
            'Mapping': 'Eşleştirme',
            // İngilizce versiyonlar
            'visibility': 'Görünürlük',
            'feedback': 'Geri Bildirim',
            'constraints': 'Kısıtlamalar',
            'consistency': 'Tutarlılık',
            'affordance': 'Kullanılabilirlik',
            'mapping': 'Eşleştirme'
        };
        return translations[principle] || principle;
    }

    function setStatus(type, message) {
        const icon = type === 'loading' ? '🔄' : type === 'success' ? '✓' : type === 'error' ? '✗' : '⚡';
        statusElement.innerHTML = `<span class="status-icon">${icon}</span><span class="status-text">${message}</span>`;
    }
});
