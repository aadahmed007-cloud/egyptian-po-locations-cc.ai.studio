/**
 * Helper to download files securely using an authenticated fetch request.
 * Receives the response as a Blob and triggers download using an ephemeral Blob URL.
 * Never leaks administrative keys into URL parameters, download links, or DOM.
 */
export async function downloadAuthenticatedFile(
  url: string,
  filename: string,
  token?: string | null
): Promise<void> {
  const headers: Record<string, string> = {};
  if (token) {
    headers['x-admin-key'] = token;
  }

  const response = await fetch(url, { headers });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('غير مصرح بالتحميل: يتطلب تصدير البيانات إدخال مفتاح الإدارة المعتمد');
    }
    throw new Error(`فشل تحميل الملف (${response.status})`);
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
