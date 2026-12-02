(() => {
  const video = document.getElementById('scanner-video');
  if (!video) return;
  const cameraPanel = document.getElementById('camera-panel');
  const uploadPanel = document.getElementById('upload-panel');
  const cameraTab = document.getElementById('camera-tab');
  const uploadTab = document.getElementById('upload-tab');
  const startButton = document.getElementById('start-camera');
  const stopButton = document.getElementById('stop-camera');
  const cameraStatus = document.getElementById('camera-status');
  const placeholder = document.getElementById('camera-placeholder');
  const imageInput = document.getElementById('qr-image');
  const uploadStatus = document.getElementById('upload-status');
  const resultBox = document.getElementById('scan-result');
  const copyButton = document.getElementById('copy-result');
  const clearButton = document.getElementById('clear-result');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  let stream = null;
  let animationId = null;
  let decodedText = '';
  let scanning = false;

  function setResult(text) {
    decodedText = text;
    resultBox.replaceChildren();
    const content = document.createElement('pre');
    content.className = 'decoded-content';
    content.textContent = text;
    resultBox.appendChild(content);
    if (/^https?:\/\//i.test(text)) {
      try {
        const url = new URL(text);
        if (url.protocol === 'https:' || url.protocol === 'http:') {
          const link = document.createElement('a');
          link.className = 'decoded-link';
          link.href = url.href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = 'Open this link in a new tab ↗';
          resultBox.appendChild(link);
        }
      } catch (_) { /* Keep malformed links as plain text. */ }
    }
    copyButton.disabled = false;
    clearButton.disabled = false;
  }

  function clearResult() {
    decodedText = '';
    resultBox.replaceChildren();
    const icon = document.createElement('span');
    icon.className = 'result-icon';
    icon.textContent = '▦';
    const title = document.createElement('b');
    title.textContent = 'No QR code scanned yet';
    const note = document.createElement('small');
    note.textContent = 'Your decoded text or link will appear here.';
    resultBox.append(icon, title, note);
    copyButton.disabled = true;
    clearButton.disabled = true;
  }

  function stopCamera(message = 'Camera stopped.') {
    scanning = false;
    if (animationId) cancelAnimationFrame(animationId);
    animationId = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    placeholder.hidden = false;
    startButton.disabled = false;
    stopButton.disabled = true;
    cameraStatus.textContent = message;
  }

  function scanFrame() {
    if (!scanning || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (scanning) animationId = requestAnimationFrame(scanFrame);
      return;
    }
    if (typeof window.jsQR !== 'function') {
      stopCamera('The QR scanning library did not load. Check your connection and refresh this page.');
      return;
    }
    if (video.videoWidth && video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'attemptBoth' });
      if (code && code.data) {
        setResult(code.data);
        stopCamera('QR code detected. The camera has been stopped.');
        return;
      }
    }
    animationId = requestAnimationFrame(scanFrame);
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraStatus.textContent = 'Camera access is unavailable. Open this site over HTTPS in a supported browser, or use Upload image instead.';
      return;
    }
    if (typeof window.jsQR !== 'function') {
      cameraStatus.textContent = 'The QR scanning library is still loading or could not load. Check your internet connection and refresh.';
      return;
    }
    startButton.disabled = true;
    cameraStatus.textContent = 'Waiting for camera permission…';
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.srcObject = stream;
      await video.play();
      scanning = true;
      placeholder.hidden = true;
      stopButton.disabled = false;
      cameraStatus.textContent = 'Scanning… Hold a QR code steady inside the camera view.';
      animationId = requestAnimationFrame(scanFrame);
    } catch (error) {
      stopCamera(error && error.name === 'NotAllowedError'
        ? 'Camera permission was not granted. Allow camera access in your browser settings or upload an image instead.'
        : 'Could not start the camera. Check that it is available and not being used by another app.');
    }
  }

  function decodeImage(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      uploadStatus.textContent = 'Please choose a valid image file.';
      return;
    }
    if (typeof window.jsQR !== 'function') {
      uploadStatus.textContent = 'The QR scanning library could not load. Check your connection and refresh.';
      return;
    }
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = window.jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'attemptBoth' });
        if (code && code.data) {
          setResult(code.data);
          uploadStatus.textContent = 'QR code found in the selected image.';
        } else {
          uploadStatus.textContent = 'No QR code was found. Try a clearer, well-lit image with the full code visible.';
        }
      } catch (_) {
        uploadStatus.textContent = 'This image could not be read. Try another image.';
      } finally {
        URL.revokeObjectURL(imageUrl);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      uploadStatus.textContent = 'This image could not be opened. Try another file.';
    };
    image.src = imageUrl;
  }

  function showPanel(which) {
    const cameraActive = which === 'camera';
    cameraPanel.hidden = !cameraActive;
    uploadPanel.hidden = cameraActive;
    cameraTab.classList.toggle('button-primary', cameraActive);
    cameraTab.classList.toggle('button-outline', !cameraActive);
    uploadTab.classList.toggle('button-primary', !cameraActive);
    uploadTab.classList.toggle('button-outline', cameraActive);
    cameraTab.setAttribute('aria-pressed', String(cameraActive));
    uploadTab.setAttribute('aria-pressed', String(!cameraActive));
    if (!cameraActive && stream) stopCamera('Camera stopped. You can upload an image instead.');
  }

  cameraTab.addEventListener('click', () => showPanel('camera'));
  uploadTab.addEventListener('click', () => showPanel('upload'));
  startButton.addEventListener('click', startCamera);
  stopButton.addEventListener('click', () => stopCamera());
  imageInput.addEventListener('change', () => decodeImage(imageInput.files && imageInput.files[0]));
  copyButton.addEventListener('click', async () => {
    if (!decodedText) return;
    try {
      await navigator.clipboard.writeText(decodedText);
      copyButton.textContent = 'Copied!';
      window.setTimeout(() => { copyButton.textContent = 'Copy result'; }, 1600);
    } catch (_) {
      cameraStatus.textContent = 'Clipboard access is unavailable in this browser. Select and copy the decoded text manually.';
      uploadStatus.textContent = 'Clipboard access is unavailable in this browser. Select and copy the decoded text manually.';
    }
  });
  clearButton.addEventListener('click', () => {
    clearResult();
    uploadStatus.textContent = 'Choose an image to scan. The image is processed in your browser.';
    cameraStatus.textContent = 'Result cleared. Start the camera to scan another code.';
  });
  window.addEventListener('pagehide', () => stopCamera('Camera stopped.'));
})();
