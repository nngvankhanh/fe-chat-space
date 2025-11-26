const BASE_URL = process.env.REACT_APP_CHAT_API_URL ?? 'https://jsonplaceholder.typicode.com';
const isMockEndpoint = BASE_URL === 'https://jsonplaceholder.typicode.com';

export async function fetchMessages() {
  if (isMockEndpoint) {
    const response = await fetch(`${BASE_URL}/comments?_limit=5`);
    if (!response.ok) {
      throw new Error('Không thể lấy dữ liệu mẫu.');
    }
    const results = await response.json();
    return results.map(item => ({
      id: `mock-${item.id}`,
      author: item.email,
      text: item.body,
      timestamp: Date.now(),
    }));
  }

  const response = await fetch(`${BASE_URL}/messages`);
  if (!response.ok) {
    throw new Error('Không thể tải lịch sử chat.');
  }
  const results = await response.json();
  return Array.isArray(results) ? results : [];
}

export async function postMessage({ author, text }) {
  if (isMockEndpoint) {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      id: `mock-local-${crypto.randomUUID?.() ?? Date.now()}`,
      author,
      text,
      timestamp: Date.now(),
    };
  }

  const response = await fetch(`${BASE_URL}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ author, text }),
  });

  if (!response.ok) {
    throw new Error('Gửi tin nhắn thất bại.');
  }

  return response.json();
}
