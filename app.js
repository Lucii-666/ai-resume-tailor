// ============================================
// AI Resume Tailor — App Logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    initForm();
});

// --- Background Particles ---
function initParticles() {
    const container = document.getElementById('particles');
    const colors = ['#6c5ce7', '#00cec9', '#a29bfe', '#fd79a8'];
    
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        const size = Math.random() * 4 + 2;
        const color = colors[Math.floor(Math.random() * colors.length)];
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.background = color;
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.animationDuration = `${Math.random() * 20 + 15}s`;
        particle.style.animationDelay = `${Math.random() * 10}s`;
        container.appendChild(particle);
    }
}

// --- Form Logic ---
function initForm() {
    const jdInput = document.getElementById('jd-input');
    const submitBtn = document.getElementById('submit-btn');
    const webhookInput = document.getElementById('webhook-url');
    const charCount = document.getElementById('char-count');
    const outputArea = document.getElementById('output-area');
    const outputPlaceholder = document.getElementById('output-placeholder');
    const outputCode = document.getElementById('output-code');
    const outputActions = document.getElementById('output-actions');
    const copyBtn = document.getElementById('copy-btn');
    const downloadBtn = document.getElementById('download-btn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');

    // Load saved webhook URL
    const savedUrl = localStorage.getItem('n8n-webhook-url');
    if (savedUrl) webhookInput.value = savedUrl;

    // Character count & button state
    jdInput.addEventListener('input', () => {
        const len = jdInput.value.length;
        charCount.textContent = `${len.toLocaleString()} chars`;
        updateSubmitState();
    });

    webhookInput.addEventListener('input', () => {
        localStorage.setItem('n8n-webhook-url', webhookInput.value.trim());
        updateSubmitState();
    });

    function updateSubmitState() {
        const hasJD = jdInput.value.trim().length > 20;
        const hasURL = webhookInput.value.trim().length > 5;
        submitBtn.disabled = !(hasJD && hasURL);
    }

    // Submit
    submitBtn.addEventListener('click', async () => {
        const webhookUrl = webhookInput.value.trim();
        const jobDescription = jdInput.value.trim();

        if (!webhookUrl || !jobDescription) return;

        // Set loading state
        btnText.hidden = true;
        btnLoader.hidden = false;
        submitBtn.disabled = true;
        jdInput.disabled = true;

        // Reset output
        outputPlaceholder.hidden = true;
        outputCode.hidden = false;
        outputCode.textContent = '⏳ Sending to n8n workflow...\n\nThis may take 30–60 seconds as multiple AI models process your resume sections in parallel.';
        outputActions.hidden = true;

        try {
            const response = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    'Job descriptions': jobDescription
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            // Extract the resume content from response
            let resumeContent = '';
            if (typeof data === 'string') {
                resumeContent = data;
            } else if (data.Jobs) {
                resumeContent = data.Jobs;
            } else if (data.output) {
                resumeContent = data.output;
            } else if (data.text) {
                resumeContent = data.text;
            } else {
                resumeContent = JSON.stringify(data, null, 2);
            }

            outputCode.textContent = resumeContent;
            outputActions.hidden = false;
            showToast('✅ Resume tailored successfully!');
        } catch (error) {
            outputCode.textContent = `❌ Error: ${error.message}\n\nPossible causes:\n• n8n webhook URL is incorrect\n• n8n instance is not running\n• CORS is not enabled on the webhook\n• The workflow has errors\n\nTip: Make sure your n8n webhook node has "Respond to Webhook" enabled.`;
            showToast('Failed to process. Check the error details.');
        } finally {
            btnText.hidden = false;
            btnLoader.hidden = true;
            submitBtn.disabled = false;
            jdInput.disabled = false;
            updateSubmitState();
        }
    });

    // Copy
    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(outputCode.textContent).then(() => {
            showToast('📋 Copied to clipboard!');
        });
    });

    // Download
    downloadBtn.addEventListener('click', () => {
        const content = outputCode.textContent;
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tailored_resume.tex';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('📥 Downloaded tailored_resume.tex');
    });
}

// --- Toast Notification ---
function showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.classList.add('toast');
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}
