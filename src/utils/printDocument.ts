/**
 * Prints ONLY a specific DOM element as a clean standalone A4 document (PDF/Paper),
 * completely excluding the web page, navigation, modal frame, and action buttons.
 */
export function printDocument(elementId: string, documentTitle = 'Document SmartFlow') {
  const sourceEl = document.getElementById(elementId);
  if (!sourceEl) {
    window.print();
    return;
  }

  // Clone node and strip any .no-print elements inside it
  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.no-print').forEach((el) => el.remove());

  // Create a hidden iframe so popup blockers never interfere
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>${documentTitle}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm;
    }

    :root {
      --text-primary: #111827;
      --text-secondary: #374151;
      --text-muted: #6b7280;
      --on-surface: #111827;
      --on-surface-variant: #4b5563;
      --bg-primary: #ffffff;
      --bg-secondary: #f9fafb;
      --bg-card: #ffffff;
      --border: #e5e7eb;
      --border-light: #e5e7eb;
      --accent-primary: #111827;
      --color-primary: #111827;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #111827 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.55;
    }

    .print-wrapper {
      width: 100%;
      background: #ffffff;
      color: #111827;
    }

    h1, h2, h3 {
      color: #111827 !important;
      page-break-after: avoid;
      break-after: avoid;
    }

    table, .data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      font-size: 12px;
    }

    .data-table th, table th {
      background: #f3f4f6 !important;
      color: #374151 !important;
      font-weight: 600;
      padding: 8px 10px;
      border-bottom: 1.5px solid #d1d5db;
      text-transform: uppercase;
      font-size: 10.5px;
      letter-spacing: 0.04em;
    }

    .data-table td, table td {
      padding: 8px 10px;
      border-bottom: 1px solid #e5e7eb;
      color: #111827 !important;
      vertical-align: top;
    }

    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    blockquote {
      border-left: 3px solid #111827;
      background: #f9fafb;
      padding: 10px 14px;
      margin: 12px 0;
      color: #374151;
    }

    .no-print {
      display: none !important;
    }
  </style>
</head>
<body>
  <div class="print-wrapper">
    ${clone.innerHTML}
  </div>
</body>
</html>`);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }
  };

  // Wait briefly for images/styles to render inside iframe
  setTimeout(triggerPrint, 250);
}
